-- =============================================================================
-- UstaGO — funksiyalar va triggerlar
-- =============================================================================

-- ----------------------------------------------------------------------------
-- Yordamchi: joriy foydalanuvchi admin'mi? (RLS rekursiyasini oldini olish uchun
-- security definer + search_path qat'iy belgilangan)
-- ----------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.users u
    where u.id = auth.uid() and u.role = 'admin'
  );
$$;

create or replace function public.current_tasker_id()
returns uuid
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select t.id from public.taskers t where t.user_id = auth.uid();
$$;

-- Buyurtma ishtirokchisi (customer yoki tanlangan tasker)?
create or replace function public.is_order_participant(p_order_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.orders o
    left join public.taskers t on t.id = o.tasker_id
    where o.id = p_order_id
      and (o.customer_id = auth.uid() or t.user_id = auth.uid())
  );
$$;

-- ----------------------------------------------------------------------------
-- Ro'yxatdan o'tganda public.users profilini yaratish.
-- TZ 17: foydalanuvchi o'zini ADMIN qila olmasligi kerak —
-- metadata'dan faqat 'customer' yoki 'tasker' qabul qilinadi.
-- ----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  requested_role text := coalesce(new.raw_user_meta_data ->> 'role', 'customer');
  safe_role public.user_role;
begin
  safe_role := case when requested_role = 'tasker' then 'tasker'::public.user_role
                    else 'customer'::public.user_role end;

  insert into public.users (id, name, surname, email, phone, role, language)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name', ''),
    coalesce(new.raw_user_meta_data ->> 'surname', ''),
    new.email,
    new.raw_user_meta_data ->> 'phone',
    safe_role,
    case when (new.raw_user_meta_data ->> 'language') = 'ru' then 'ru' else 'uz' end
  )
  on conflict (id) do nothing;

  if safe_role = 'tasker' then
    insert into public.taskers (user_id, location)
    values (new.id, coalesce(new.raw_user_meta_data ->> 'location', ''))
    on conflict (user_id) do nothing;
  end if;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- TZ 17: privilegiya oshirishning oldini olish.
-- Oddiy foydalanuvchi role / rating / is_blocked maydonlarini o'zgartira olmaydi.
-- ----------------------------------------------------------------------------
-- SECURITY INVOKER (ataylab): shunda `current_user` haqiqiy chaqiruvchini
-- ko'rsatadi. To'g'ridan-to'g'ri client so'rovida u `authenticated` bo'ladi,
-- SECURITY DEFINER funksiyalar ichida esa (reyting hisobi, status o'tishi)
-- funksiya egasi bo'ladi va cheklov ularga to'sqinlik qilmaydi.
create or replace function public.protect_user_privileges()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if current_user not in ('authenticated', 'anon') or public.is_admin() then
    return new;
  end if;

  new.role       := old.role;
  new.rating     := old.rating;
  new.is_blocked := old.is_blocked;
  new.id         := old.id;
  new.created_at := old.created_at;
  return new;
end;
$$;

create trigger users_protect_privileges
  before update on public.users
  for each row execute function public.protect_user_privileges();

-- Tasker o'zini "verified" qila olmaydi va statistikani qo'lda yoza olmaydi.
-- Bu yerda ham SECURITY INVOKER — yuqoridagi sabab bilan.
create or replace function public.protect_tasker_fields()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if current_user not in ('authenticated', 'anon') or public.is_admin() then
    return new;
  end if;

  new.verified        := old.verified;
  new.rating          := old.rating;
  new.reviews_count   := old.reviews_count;
  new.completed_tasks := old.completed_tasks;
  new.user_id         := old.user_id;
  return new;
end;
$$;

create trigger taskers_protect_fields
  before update on public.taskers
  for each row execute function public.protect_tasker_fields();

-- ----------------------------------------------------------------------------
-- orders.updated_at
-- ----------------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger orders_touch_updated_at
  before update on public.orders
  for each row execute function public.touch_updated_at();

-- ----------------------------------------------------------------------------
-- Birinchi taklif kelganda buyurtma statusini 'offers_received' ga o'tkazish
-- ----------------------------------------------------------------------------
create or replace function public.bump_order_on_offer()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  update public.orders
     set status = 'offers_received'
   where id = new.order_id
     and status in ('created', 'searching');
  return new;
end;
$$;

create trigger offers_bump_order_status
  after insert on public.offers
  for each row execute function public.bump_order_on_offer();

-- ----------------------------------------------------------------------------
-- TZ 3.4: taklifni qabul qilish — atomik amal.
-- Faqat buyurtma egasi chaqira oladi.
-- ----------------------------------------------------------------------------
create or replace function public.accept_offer(p_offer_id uuid)
returns public.orders
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_offer  public.offers;
  v_order  public.orders;
begin
  select * into v_offer from public.offers where id = p_offer_id;
  if not found then
    raise exception 'OFFER_NOT_FOUND';
  end if;

  select * into v_order from public.orders where id = v_offer.order_id for update;

  if v_order.customer_id <> auth.uid() then
    raise exception 'FORBIDDEN';
  end if;

  if v_order.status not in ('created', 'searching', 'offers_received') then
    raise exception 'ORDER_NOT_OPEN';
  end if;

  update public.offers set status = 'rejected'
   where order_id = v_offer.order_id and id <> p_offer_id and status = 'pending';

  update public.offers set status = 'accepted' where id = p_offer_id;

  update public.orders
     set tasker_id   = v_offer.tasker_id,
         final_price = v_offer.price,
         status      = 'tasker_selected'
   where id = v_offer.order_id
  returning * into v_order;

  return v_order;
end;
$$;

-- ----------------------------------------------------------------------------
-- Status o'tishlarini serverda tekshirish (TZ 3.5)
-- ----------------------------------------------------------------------------
create or replace function public.advance_order_status(
  p_order_id uuid,
  p_status   public.order_status
)
returns public.orders
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_order      public.orders;
  v_tasker_uid uuid;
  v_is_customer boolean;
  v_is_tasker   boolean;
  v_allowed     boolean := false;
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'ORDER_NOT_FOUND';
  end if;

  select u.id into v_tasker_uid
    from public.taskers t join public.users u on u.id = t.user_id
   where t.id = v_order.tasker_id;

  v_is_customer := v_order.customer_id = auth.uid();
  v_is_tasker   := v_tasker_uid is not null and v_tasker_uid = auth.uid();

  if not (v_is_customer or v_is_tasker or public.is_admin()) then
    raise exception 'FORBIDDEN';
  end if;

  -- Ruxsat etilgan o'tishlar
  v_allowed := case
    when v_order.status = 'created'         and p_status = 'searching'   and v_is_customer then true
    when v_order.status = 'tasker_selected' and p_status = 'confirmed'   and (v_is_tasker or v_is_customer) then true
    when v_order.status = 'confirmed'       and p_status = 'in_progress' and v_is_tasker then true
    when v_order.status = 'in_progress'     and p_status = 'completed'   and (v_is_tasker or v_is_customer) then true
    when p_status = 'cancelled' and v_order.status in
         ('created','searching','offers_received','tasker_selected','confirmed') and v_is_customer then true
    when public.is_admin() then true
    else false
  end;

  if not v_allowed then
    raise exception 'INVALID_TRANSITION';
  end if;

  update public.orders set status = p_status where id = p_order_id returning * into v_order;

  -- Bajarilgan buyurtma uchun komissiya yozuvi (TZ 16)
  if p_status = 'completed' and v_order.tasker_id is not null then
    declare
      v_amount  numeric(12,2) := coalesce(v_order.final_price, v_order.budget, 0);
      v_percent numeric := coalesce((select (value #>> '{}')::numeric
                                       from public.platform_settings
                                      where key = 'commission_percent'), 10);
      v_comm    numeric(12,2) := round(v_amount * v_percent / 100.0, 2);
    begin
      insert into public.payments (order_id, amount, commission, tasker_payout, status, payment_method)
      values (v_order.id, v_amount, v_comm, v_amount - v_comm, 'pending', 'cash')
      on conflict (order_id) do update
        set amount        = excluded.amount,
            commission    = excluded.commission,
            tasker_payout = excluded.tasker_payout;
    end;

    update public.taskers
       set completed_tasks = (
         select count(*) from public.orders o
          where o.tasker_id = v_order.tasker_id
            and o.status in ('completed', 'reviewed')
       )
     where id = v_order.tasker_id;
  end if;

  return v_order;
end;
$$;

-- ----------------------------------------------------------------------------
-- Reyting avtomatik hisoblanishi (TZ 3.7)
-- ----------------------------------------------------------------------------
create or replace function public.recalculate_tasker_rating()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_tasker_id uuid := coalesce(new.tasker_id, old.tasker_id);
  v_user_id   uuid;
  v_avg       numeric(3,2);
  v_count     integer;
begin
  select coalesce(round(avg(rating)::numeric, 2), 0), count(*)
    into v_avg, v_count
    from public.reviews
   where tasker_id = v_tasker_id and is_hidden = false;

  update public.taskers
     set rating = v_avg, reviews_count = v_count
   where id = v_tasker_id
  returning user_id into v_user_id;

  if v_user_id is not null then
    update public.users set rating = v_avg where id = v_user_id;
  end if;

  -- Sharh qoldirilgach buyurtma 'reviewed' bo'ladi
  if tg_op = 'INSERT' then
    update public.orders set status = 'reviewed'
     where id = new.order_id and status = 'completed';
  end if;

  return coalesce(new, old);
end;
$$;

create trigger reviews_recalculate_rating
  after insert or update or delete on public.reviews
  for each row execute function public.recalculate_tasker_rating();

-- ----------------------------------------------------------------------------
-- Admin uchun asosiy ko'rsatkichlar (TZ 3.8)
-- ----------------------------------------------------------------------------
create or replace function public.admin_analytics()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  result jsonb;
begin
  if not public.is_admin() then
    raise exception 'FORBIDDEN';
  end if;

  select jsonb_build_object(
    'users_total',      (select count(*) from public.users),
    'customers_total',  (select count(*) from public.users where role = 'customer'),
    'taskers_total',    (select count(*) from public.taskers),
    'taskers_verified', (select count(*) from public.taskers where verified),
    'orders_total',     (select count(*) from public.orders),
    'orders_open',      (select count(*) from public.orders
                          where status in ('created','searching','offers_received')),
    'orders_done',      (select count(*) from public.orders where status in ('completed','reviewed')),
    'offers_total',     (select count(*) from public.offers),
    'reviews_total',    (select count(*) from public.reviews),
    'avg_rating',       (select coalesce(round(avg(rating)::numeric, 2), 0) from public.reviews),
    'gmv',              (select coalesce(sum(amount), 0) from public.payments),
    'commission',       (select coalesce(sum(commission), 0) from public.payments)
  ) into result;

  return result;
end;
$$;
