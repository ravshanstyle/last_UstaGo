

-- =============================================================================
-- FILE: 20250101000000_init_schema.sql
-- =============================================================================

-- =============================================================================
-- UstaGO — MVP sxemasi
-- Maishiy xizmatlar marketplace: Customer -> Order -> Offers -> Tasker -> Review
-- =============================================================================

create extension if not exists "pgcrypto";
create extension if not exists "unaccent";

-- ----------------------------------------------------------------------------
-- Enumlar
-- ----------------------------------------------------------------------------
create type public.user_role as enum ('customer', 'tasker', 'admin');

-- TZ 3.5: Created -> Searching -> Offers Received -> Tasker Selected ->
--         Confirmed -> In Progress -> Completed -> Reviewed
create type public.order_status as enum (
  'created',
  'searching',
  'offers_received',
  'tasker_selected',
  'confirmed',
  'in_progress',
  'completed',
  'reviewed',
  'cancelled'
);

create type public.offer_status as enum ('pending', 'accepted', 'rejected', 'withdrawn');
create type public.price_type as enum ('fixed', 'hourly');
create type public.payment_status as enum ('pending', 'held', 'released', 'refunded', 'failed');

-- ----------------------------------------------------------------------------
-- users — auth.users bilan 1:1
-- ----------------------------------------------------------------------------
create table public.users (
  id          uuid primary key references auth.users (id) on delete cascade,
  name        text not null default '',
  surname     text not null default '',
  email       text not null,
  phone       text,
  avatar      text,
  role        public.user_role not null default 'customer',
  rating      numeric(3, 2) not null default 0 check (rating >= 0 and rating <= 5),
  language    text not null default 'uz' check (language in ('uz', 'ru')),
  is_blocked  boolean not null default false,
  created_at  timestamptz not null default now()
);

create index users_role_idx on public.users (role);
create index users_email_idx on public.users (lower(email));

-- ----------------------------------------------------------------------------
-- taskers — ijrochi profili (TZ 11)
-- ----------------------------------------------------------------------------
create table public.taskers (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null unique references public.users (id) on delete cascade,
  profession_uz   text not null default '',
  profession_ru   text not null default '',
  bio             text not null default '',
  experience      integer not null default 0 check (experience >= 0 and experience <= 70),
  location        text not null default '',
  work_hours      text not null default '',
  verified        boolean not null default false,
  rating          numeric(3, 2) not null default 0 check (rating >= 0 and rating <= 5),
  reviews_count   integer not null default 0 check (reviews_count >= 0),
  completed_tasks integer not null default 0 check (completed_tasks >= 0),
  is_active       boolean not null default true,
  created_at      timestamptz not null default now()
);

create index taskers_rating_idx on public.taskers (rating desc);
create index taskers_location_idx on public.taskers (lower(location));

-- ----------------------------------------------------------------------------
-- categories — ikki tilli, ixtiyoriy ota-kategoriya (TZ 10)
-- ----------------------------------------------------------------------------
create table public.categories (
  id         uuid primary key default gen_random_uuid(),
  parent_id  uuid references public.categories (id) on delete cascade,
  slug       text not null unique,
  name_uz    text not null,
  name_ru    text not null,
  icon       text not null default 'wrench',
  sort_order integer not null default 0,
  is_active  boolean not null default true,
  created_at timestamptz not null default now()
);

create index categories_parent_idx on public.categories (parent_id);

-- ----------------------------------------------------------------------------
-- services — ijrochining xizmati va narxi
-- ----------------------------------------------------------------------------
create table public.services (
  id             uuid primary key default gen_random_uuid(),
  tasker_id      uuid not null references public.taskers (id) on delete cascade,
  category_id    uuid not null references public.categories (id) on delete restrict,
  title_uz       text not null,
  title_ru       text not null,
  description_uz text not null default '',
  description_ru text not null default '',
  price          numeric(12, 2) not null check (price >= 0),
  price_type     public.price_type not null default 'fixed',
  is_active      boolean not null default true,
  created_at     timestamptz not null default now()
);

create index services_tasker_idx on public.services (tasker_id);
create index services_category_idx on public.services (category_id);
create index services_price_idx on public.services (price);

-- ----------------------------------------------------------------------------
-- orders — buyurtma (TZ 3.3)
-- ----------------------------------------------------------------------------
create table public.orders (
  id             uuid primary key default gen_random_uuid(),
  customer_id    uuid not null references public.users (id) on delete cascade,
  tasker_id      uuid references public.taskers (id) on delete set null,
  service_id     uuid references public.services (id) on delete set null,
  category_id    uuid not null references public.categories (id) on delete restrict,
  title          text not null,
  description    text not null default '',
  address        text not null,
  latitude       double precision,
  longitude      double precision,
  scheduled_date date not null,
  scheduled_time time,
  budget         numeric(12, 2) check (budget >= 0),
  photo_url      text,
  status         public.order_status not null default 'created',
  final_price    numeric(12, 2) check (final_price >= 0),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index orders_customer_idx on public.orders (customer_id);
create index orders_tasker_idx on public.orders (tasker_id);
create index orders_status_idx on public.orders (status);
create index orders_category_idx on public.orders (category_id);
create index orders_created_idx on public.orders (created_at desc);

-- ----------------------------------------------------------------------------
-- offers — ijrochi taklifi (TZ 3.4)
-- ----------------------------------------------------------------------------
create table public.offers (
  id         uuid primary key default gen_random_uuid(),
  order_id   uuid not null references public.orders (id) on delete cascade,
  tasker_id  uuid not null references public.taskers (id) on delete cascade,
  price      numeric(12, 2) not null check (price >= 0),
  message    text not null default '',
  status     public.offer_status not null default 'pending',
  created_at timestamptz not null default now(),
  unique (order_id, tasker_id)
);

create index offers_order_idx on public.offers (order_id);
create index offers_tasker_idx on public.offers (tasker_id);

-- ----------------------------------------------------------------------------
-- messages — buyurtma kontekstidagi chat (TZ 3.6)
-- ----------------------------------------------------------------------------
create table public.messages (
  id         uuid primary key default gen_random_uuid(),
  order_id   uuid not null references public.orders (id) on delete cascade,
  sender_id  uuid not null references public.users (id) on delete cascade,
  message    text not null check (char_length(message) between 1 and 2000),
  created_at timestamptz not null default now()
);

create index messages_order_idx on public.messages (order_id, created_at);

-- ----------------------------------------------------------------------------
-- reviews — har bir buyurtmaga bitta sharh (TZ 3.7, 17)
-- ----------------------------------------------------------------------------
create table public.reviews (
  id          uuid primary key default gen_random_uuid(),
  order_id    uuid not null unique references public.orders (id) on delete cascade,
  customer_id uuid not null references public.users (id) on delete cascade,
  tasker_id   uuid not null references public.taskers (id) on delete cascade,
  rating      smallint not null check (rating between 1 and 5),
  comment     text not null default '',
  is_hidden   boolean not null default false,
  created_at  timestamptz not null default now()
);

create index reviews_tasker_idx on public.reviews (tasker_id, created_at desc);

-- ----------------------------------------------------------------------------
-- payments — MVPda real integratsiyasiz, komissiya hisobi uchun (TZ 16)
-- ----------------------------------------------------------------------------
create table public.payments (
  id             uuid primary key default gen_random_uuid(),
  order_id       uuid not null unique references public.orders (id) on delete cascade,
  amount         numeric(12, 2) not null check (amount >= 0),
  commission     numeric(12, 2) not null default 0 check (commission >= 0),
  tasker_payout  numeric(12, 2) not null default 0 check (tasker_payout >= 0),
  status         public.payment_status not null default 'pending',
  payment_method text not null default 'cash',
  created_at     timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- platform_settings — komissiya foizi admin sozlamasi (TZ 16)
-- ----------------------------------------------------------------------------
create table public.platform_settings (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now()
);

insert into public.platform_settings (key, value) values
  ('commission_percent', '10'::jsonb),
  ('currency', '"UZS"'::jsonb);


-- =============================================================================
-- FILE: 20250101000100_functions.sql
-- =============================================================================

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


-- =============================================================================
-- FILE: 20250101000200_rls.sql
-- =============================================================================

-- =============================================================================
-- UstaGO — Row Level Security (TZ 17)
-- =============================================================================

alter table public.users             enable row level security;
alter table public.taskers           enable row level security;
alter table public.categories        enable row level security;
alter table public.services          enable row level security;
alter table public.orders            enable row level security;
alter table public.offers            enable row level security;
alter table public.messages          enable row level security;
alter table public.reviews           enable row level security;
alter table public.payments          enable row level security;
alter table public.platform_settings enable row level security;

-- ----------------------------------------------------------------------------
-- users
-- ----------------------------------------------------------------------------
create policy "users_select_public" on public.users
  for select using (true);

create policy "users_update_self" on public.users
  for update using (id = auth.uid()) with check (id = auth.uid());

create policy "users_admin_all" on public.users
  for all using (public.is_admin()) with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- taskers — profillar ochiq, tahrir faqat egasiga
-- ----------------------------------------------------------------------------
create policy "taskers_select_public" on public.taskers
  for select using (true);

create policy "taskers_insert_self" on public.taskers
  for insert with check (user_id = auth.uid());

create policy "taskers_update_self" on public.taskers
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "taskers_admin_all" on public.taskers
  for all using (public.is_admin()) with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- categories — hamma o'qiydi, faqat admin o'zgartiradi
-- ----------------------------------------------------------------------------
create policy "categories_select_public" on public.categories
  for select using (true);

create policy "categories_admin_write" on public.categories
  for all using (public.is_admin()) with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- services
-- ----------------------------------------------------------------------------
create policy "services_select_public" on public.services
  for select using (is_active or tasker_id = public.current_tasker_id() or public.is_admin());

create policy "services_write_own" on public.services
  for all
  using (tasker_id = public.current_tasker_id())
  with check (tasker_id = public.current_tasker_id());

create policy "services_admin_all" on public.services
  for all using (public.is_admin()) with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- orders
--  * customer — o'z buyurtmalari
--  * tasker   — ochiq buyurtmalar (taklif yuborish uchun) va o'ziga biriktirilgani
-- ----------------------------------------------------------------------------
create policy "orders_select_customer" on public.orders
  for select using (customer_id = auth.uid());

create policy "orders_select_assigned_tasker" on public.orders
  for select using (tasker_id is not null and tasker_id = public.current_tasker_id());

create policy "orders_select_open_for_taskers" on public.orders
  for select using (
    public.current_tasker_id() is not null
    and status in ('created', 'searching', 'offers_received')
  );

create policy "orders_insert_customer" on public.orders
  for insert with check (
    customer_id = auth.uid()
    and exists (select 1 from public.users u where u.id = auth.uid() and u.is_blocked = false)
  );

create policy "orders_update_customer" on public.orders
  for update using (customer_id = auth.uid()) with check (customer_id = auth.uid());

create policy "orders_admin_all" on public.orders
  for all using (public.is_admin()) with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- offers — buyurtma egasi barchasini ko'radi, tasker faqat o'zinikini
-- ----------------------------------------------------------------------------
create policy "offers_select_order_owner" on public.offers
  for select using (
    exists (select 1 from public.orders o where o.id = order_id and o.customer_id = auth.uid())
  );

create policy "offers_select_own_tasker" on public.offers
  for select using (tasker_id = public.current_tasker_id());

create policy "offers_insert_tasker" on public.offers
  for insert with check (
    tasker_id = public.current_tasker_id()
    and exists (
      select 1 from public.orders o
       where o.id = order_id
         and o.status in ('created', 'searching', 'offers_received')
         and o.customer_id <> auth.uid()
    )
  );

create policy "offers_update_own_tasker" on public.offers
  for update
  using (tasker_id = public.current_tasker_id() and status = 'pending')
  with check (tasker_id = public.current_tasker_id());

create policy "offers_admin_all" on public.offers
  for all using (public.is_admin()) with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- messages — faqat buyurtma ishtirokchilari (TZ 3.6)
-- ----------------------------------------------------------------------------
create policy "messages_select_participant" on public.messages
  for select using (public.is_order_participant(order_id));

create policy "messages_insert_participant" on public.messages
  for insert with check (
    sender_id = auth.uid() and public.is_order_participant(order_id)
  );

create policy "messages_admin_all" on public.messages
  for all using (public.is_admin()) with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- reviews
--  * o'qish — ochiq (yashirilmaganlari)
--  * yozish — faqat bajarilgan buyurtma egasi, buyurtmaga bir marta (unique index)
-- ----------------------------------------------------------------------------
create policy "reviews_select_public" on public.reviews
  for select using (is_hidden = false or customer_id = auth.uid() or public.is_admin());

create policy "reviews_insert_customer" on public.reviews
  for insert with check (
    customer_id = auth.uid()
    and exists (
      select 1 from public.orders o
       where o.id = order_id
         and o.customer_id = auth.uid()
         and o.tasker_id = reviews.tasker_id
         and o.status in ('completed', 'reviewed')
    )
  );

create policy "reviews_admin_all" on public.reviews
  for all using (public.is_admin()) with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- payments — faqat ishtirokchilar o'qiydi, yozish server tomonida
-- ----------------------------------------------------------------------------
create policy "payments_select_participant" on public.payments
  for select using (public.is_order_participant(order_id));

create policy "payments_admin_all" on public.payments
  for all using (public.is_admin()) with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- platform_settings — o'qish ochiq (komissiya foizi), yozish faqat admin
-- ----------------------------------------------------------------------------
create policy "settings_select_public" on public.platform_settings
  for select using (true);

create policy "settings_admin_write" on public.platform_settings
  for all using (public.is_admin()) with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- Realtime (TZ 3.6 chat)
-- ----------------------------------------------------------------------------
alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.offers;
alter publication supabase_realtime add table public.orders;

-- ----------------------------------------------------------------------------
-- Jadval huquqlari.
-- Supabase'da default privileges buni odatda o'zi beradi; sxema mustaqil
-- bo'lishi uchun aniq yozib qo'yamiz.
-- ----------------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    execute 'grant select, insert, update, delete on all tables in schema public to authenticated';
    execute 'grant usage, select on all sequences in schema public to authenticated';
    execute 'grant execute on all functions in schema public to authenticated';
  end if;

  if exists (select 1 from pg_roles where rolname = 'anon') then
    -- Mehmon foydalanuvchi faqat ochiq katalogni ko'radi (RLS qo'shimcha cheklaydi).
    execute 'grant select on public.categories, public.services, public.taskers, public.users, public.reviews, public.platform_settings to anon';
  end if;
end $$;


-- =============================================================================
-- FILE: 20250101000300_storage.sql
-- =============================================================================

-- =============================================================================
-- UstaGO — Storage buketlari va yuklash limitlari (TZ 17: file upload limitlari)
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars',      'avatars',      true, 2 * 1024 * 1024, array['image/jpeg','image/png','image/webp']),
  ('order-photos', 'order-photos', true, 5 * 1024 * 1024, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update
  set public             = excluded.public,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Ommaviy o'qish
create policy "public_read_avatars" on storage.objects
  for select using (bucket_id = 'avatars');

create policy "public_read_order_photos" on storage.objects
  for select using (bucket_id = 'order-photos');

-- Foydalanuvchi faqat o'z papkasiga yozadi: <uid>/fayl.jpg
create policy "own_folder_write_avatars" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "own_folder_update_avatars" on storage.objects
  for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "own_folder_delete_avatars" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "own_folder_write_order_photos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'order-photos' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "own_folder_delete_order_photos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'order-photos' and (storage.foldername(name))[1] = auth.uid()::text);


-- =============================================================================
-- FILE: seed.sql
-- =============================================================================

-- =============================================================================
-- UstaGO — boshlang'ich ma'lumotlar: xizmat kategoriyalari (TZ 10)
-- =============================================================================

with parents as (
  insert into public.categories (slug, name_uz, name_ru, icon, sort_order) values
    ('uy',        'Uy',                 'Дом',                 'house',      1),
    ('transport', 'Transport',          'Транспорт',           'truck',      2),
    ('texnika',   'Texnika',            'Техника',             'cpu',        3),
    ('qurilish',  'Qurilish',           'Строительство',       'hard-hat',   4),
    ('kundalik',  'Kundalik xizmatlar', 'Повседневные услуги', 'shopping-bag', 5)
  on conflict (slug) do update set name_uz = excluded.name_uz
  returning id, slug
)
insert into public.categories (parent_id, slug, name_uz, name_ru, icon, sort_order)
select p.id, c.slug, c.name_uz, c.name_ru, c.icon, c.sort_order
from (values
  ('uy',        'tozalash',        'Tozalash',          'Уборка',              'sparkles',      1),
  ('uy',        'mebel-yigish',    'Mebel yig''ish',    'Сборка мебели',       'armchair',      2),
  ('uy',        'tamirlash',       'Ta''mirlash',       'Ремонт',              'hammer',        3),
  ('transport', 'yuk-tashish',     'Yuk tashish',       'Грузоперевозки',      'truck',         1),
  ('transport', 'kochirish',       'Ko''chirish',       'Переезд',             'package',       2),
  ('transport', 'yetkazib-berish', 'Yetkazib berish',   'Доставка',            'bike',          3),
  ('texnika',   'kompyuter',       'Kompyuter',         'Компьютеры',          'laptop',        1),
  ('texnika',   'telefon',         'Telefon',           'Телефоны',            'smartphone',    2),
  ('texnika',   'maishiy-texnika', 'Maishiy texnika',   'Бытовая техника',     'washing-machine', 3),
  ('qurilish',  'elektrik',        'Elektrik',          'Электрик',            'zap',           1),
  ('qurilish',  'santexnik',       'Santexnik',         'Сантехник',           'droplets',      2),
  ('qurilish',  'boyoq-ishlari',   'Bo''yoq ishlari',   'Малярные работы',     'paint-roller',  3),
  ('kundalik',  'xarid',           'Xarid',             'Покупки',             'shopping-cart', 1),
  ('kundalik',  'kuryer',          'Kuryer',            'Курьер',              'send',          2),
  ('kundalik',  'hayvon-parvarishi', 'Hayvon parvarishi', 'Уход за животными', 'paw-print',     3)
) as c(parent_slug, slug, name_uz, name_ru, icon, sort_order)
join parents p on p.slug = c.parent_slug
on conflict (slug) do update
  set name_uz = excluded.name_uz,
      name_ru = excluded.name_ru,
      icon    = excluded.icon;


-- =============================================================================
-- FILE: seed-demo.sql
-- =============================================================================

-- =============================================================================
-- UstaGO — DEMO ma'lumotlar
--
-- Ishlab chiqish va prezentatsiya uchun: 10 foydalanuvchi (1 admin,
-- 3 buyurtmachi, 6 ijrochi), 15 xizmat, 15 buyurtma — MVP'ning barcha
-- statuslarini qamrab oladi, takliflar, chat yozishmalari va sharhlar bilan.
--
-- !!! PRODUCTION BAZASIDA ISHLATMANG !!!
--
-- Ishga tushirish:  scripts/seed-demo.sh
-- Skript qayta ishga tushirilsa ma'lumot takrorlanmaydi (idempotent).
--
-- Barcha demo hisoblarning paroli: UstaGO2024!
-- =============================================================================

-- \set ON_ERROR_STOP on

-- Kategoriyalar bo'lmasa demo ma'lumotni bog'lab bo'lmaydi.
do $$
begin
  if not exists (select 1 from public.categories) then
    raise exception 'Avval supabase/seed.sql (kategoriyalar) ni qo''llang';
  end if;
end $$;

-- ----------------------------------------------------------------------------
-- Yordamchi: Supabase Auth foydalanuvchisini yaratish.
-- public.users va public.taskers yozuvlarini `handle_new_user()` trigger'i
-- o'zi yaratadi — demo ham xuddi haqiqiy ro'yxatdan o'tish kabi ishlaydi.
-- ----------------------------------------------------------------------------
create or replace function pg_temp.demo_user(
  p_id       uuid,
  p_email    text,
  p_password text,
  p_meta     jsonb
) returns uuid
language plpgsql
as $$
declare
  v_crypt_schema text;
  v_hash         text;
  v_identity     jsonb;
begin
  -- pgcrypto Supabase'da `extensions` sxemasida, oddiy PostgreSQL'da `public`da.
  select n.nspname into v_crypt_schema
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where p.proname = 'crypt'
   order by (n.nspname = 'extensions') desc
   limit 1;

  if v_crypt_schema is null then
    raise exception 'pgcrypto topilmadi: crypt() mavjud emas';
  end if;

  execute format('select %I.crypt($1, %I.gen_salt(''bf''))', v_crypt_schema, v_crypt_schema)
     into v_hash using p_password;

  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at
  ) values (
    '00000000-0000-0000-0000-000000000000', p_id, 'authenticated', 'authenticated',
    p_email, v_hash, now(),
    '{"provider":"email","providers":["email"]}'::jsonb, p_meta, now(), now()
  )
  on conflict (id) do nothing;

  -- auth.identities ustunlari GoTrue versiyasiga qarab farq qiladi.
  v_identity := jsonb_build_object(
    'sub', p_id::text, 'email', p_email, 'email_verified', true, 'phone_verified', false
  );

  if exists (
    select 1 from information_schema.columns
     where table_schema = 'auth' and table_name = 'identities' and column_name = 'provider_id'
  ) then
    execute
      'insert into auth.identities
         (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
       values ($1, $2, $3, ''email'', now(), now(), now())
       on conflict do nothing'
      using p_id::text, p_id, v_identity;
  elsif exists (
    select 1 from information_schema.tables
     where table_schema = 'auth' and table_name = 'identities'
  ) then
    execute
      'insert into auth.identities
         (id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
       values ($1, $2, $3, ''email'', now(), now(), now())
       on conflict do nothing'
      using p_id::text, p_id, v_identity;
  end if;

  return p_id;
end;
$$;

-- ----------------------------------------------------------------------------
-- 1. Foydalanuvchilar
-- ----------------------------------------------------------------------------
do $$
begin
  perform pg_temp.demo_user('a0000000-0000-4000-8000-000000000001',
  'admin@ustago.uz', 'UstaGO2024!',
  '{"name":"Nigora","surname":"Abdullayeva","role":"customer","phone":"+998901000001"}');
  perform pg_temp.demo_user('c0000000-0000-4000-8000-000000000001',
  'aziz@ustago.uz', 'UstaGO2024!',
  '{"name":"Aziz","surname":"Karimov","role":"customer","phone":"+998901110001"}');
  perform pg_temp.demo_user('c0000000-0000-4000-8000-000000000002',
  'malika@ustago.uz', 'UstaGO2024!',
  '{"name":"Malika","surname":"Sobirova","role":"customer","phone":"+998901110002"}');
  perform pg_temp.demo_user('c0000000-0000-4000-8000-000000000003',
  'timur@ustago.uz', 'UstaGO2024!',
  '{"name":"Timur","surname":"Yo''ldoshev","role":"customer","phone":"+998901110003"}');
  perform pg_temp.demo_user('d0000000-0000-4000-8000-000000000001',
  'bobur@ustago.uz', 'UstaGO2024!',
  '{"name":"Bobur","surname":"Toshev","role":"tasker","phone":"+998902220001","location":"Toshkent"}');
  perform pg_temp.demo_user('d0000000-0000-4000-8000-000000000002',
  'dilnoza@ustago.uz', 'UstaGO2024!',
  '{"name":"Dilnoza","surname":"Rahimova","role":"tasker","phone":"+998902220002","location":"Toshkent"}');
  perform pg_temp.demo_user('d0000000-0000-4000-8000-000000000003',
  'jasur@ustago.uz', 'UstaGO2024!',
  '{"name":"Jasur","surname":"Umarov","role":"tasker","phone":"+998902220003","location":"Toshkent"}');
  perform pg_temp.demo_user('d0000000-0000-4000-8000-000000000004',
  'kamola@ustago.uz', 'UstaGO2024!',
  '{"name":"Kamola","surname":"Yusupova","role":"tasker","phone":"+998902220004","location":"Samarqand"}');
  perform pg_temp.demo_user('d0000000-0000-4000-8000-000000000005',
  'sardor@ustago.uz', 'UstaGO2024!',
  '{"name":"Sardor","surname":"Nazarov","role":"tasker","phone":"+998902220005","location":"Toshkent"}');
  perform pg_temp.demo_user('d0000000-0000-4000-8000-000000000006',
  'nodira@ustago.uz', 'UstaGO2024!',
  '{"name":"Nodira","surname":"Ergasheva","role":"tasker","phone":"+998902220006","location":"Toshkent"}');
end $$;

-- Admin roli faqat bazada beriladi (TZ 17).
update public.users set role = 'admin' where id = 'a0000000-0000-4000-8000-000000000001';

-- Ruscha interfeys ham sinab ko'rilsin.
update public.users set language = 'ru' where id = 'c0000000-0000-4000-8000-000000000002';

-- ----------------------------------------------------------------------------
-- 2. Ijrochi profillari (TZ 11)
-- ----------------------------------------------------------------------------
update public.taskers t set
  profession_uz = v.prof_uz, profession_ru = v.prof_ru, bio = v.bio,
  experience = v.experience, location = v.location, work_hours = v.work_hours,
  verified = v.verified
from (values
  ('d0000000-0000-4000-8000-000000000001'::uuid, 'Santexnik', 'Сантехник',
   'Sanitariya-texnika ishlari bo''yicha 8 yillik tajriba. Kran, quvur, vanna va dush kabinalarini o''rnataman hamda ta''mirlayman. Ishimga kafolat beraman.',
   8, 'Toshkent', '08:00 - 20:00', true),
  ('d0000000-0000-4000-8000-000000000002'::uuid, 'Tozalash mutaxassisi', 'Специалист по уборке',
   'Kvartira va ofislarni professional tozalash. O''z jihozlarim va ekologik toza vositalar bilan ishlayman.',
   5, 'Toshkent', '09:00 - 19:00', true),
  ('d0000000-0000-4000-8000-000000000003'::uuid, 'Elektrik', 'Электрик',
   'Elektr montaj ishlari: simlarni almashtirish, rozetka va yoritgichlarni o''rnatish, shchit yig''ish. Xavfsizlik talablariga qat''iy amal qilaman.',
   12, 'Toshkent', '09:00 - 18:00', true),
  ('d0000000-0000-4000-8000-000000000004'::uuid, 'Mebel yig''uvchi', 'Сборщик мебели',
   'Har qanday murakkablikdagi mebelni yig''aman: shkaf, oshxona garnituri, stol-stullar. O''z asboblarim bor.',
   3, 'Samarqand', '10:00 - 19:00', false),
  ('d0000000-0000-4000-8000-000000000005'::uuid, 'Kompyuter ustasi', 'Компьютерный мастер',
   'Kompyuter va noutbuklarni ta''mirlash, tozalash, operatsion tizim o''rnatish, ma''lumotlarni tiklash.',
   6, 'Toshkent', '10:00 - 20:00', true),
  ('d0000000-0000-4000-8000-000000000006'::uuid, 'Kuryer', 'Курьер',
   'Shahar bo''ylab tez va ishonchli yetkazib berish. Hujjat, kichik yuk va xaridlar.',
   2, 'Toshkent', '08:00 - 22:00', false)
) as v(user_id, prof_uz, prof_ru, bio, experience, location, work_hours, verified)
where t.user_id = v.user_id;

-- ----------------------------------------------------------------------------
-- 3. Xizmatlar va narxlar
-- ----------------------------------------------------------------------------
insert into public.services (id, tasker_id, category_id, title_uz, title_ru,
                             description_uz, description_ru, price, price_type)
select v.id,
       (select id from public.taskers where user_id = v.user_id),
       (select id from public.categories where slug = v.slug),
       v.title_uz, v.title_ru, v.desc_uz, v.desc_ru, v.price, v.price_type::public.price_type
from (values
  ('0b000000-0000-4000-8000-000000000001'::uuid, 'd0000000-0000-4000-8000-000000000001'::uuid, 'santexnik',
   'Kran o''rnatish va almashtirish', 'Установка и замена крана',
   'Oshxona yoki hammom kranini o''rnataman, eski kranni almashtiraman. Materiallar alohida.',
   'Установлю кран на кухне или в ванной, заменю старый. Материалы отдельно.', 150000, 'fixed'),
  ('0b000000-0000-4000-8000-000000000002'::uuid, 'd0000000-0000-4000-8000-000000000001'::uuid, 'santexnik',
   'Quvur ta''miri va almashtirish', 'Ремонт и замена труб',
   'Oqayotgan quvurlarni ta''mirlash, eskilarini yangisiga almashtirish.',
   'Ремонт протекающих труб, замена старых на новые.', 200000, 'fixed'),
  ('0b000000-0000-4000-8000-000000000003'::uuid, 'd0000000-0000-4000-8000-000000000001'::uuid, 'santexnik',
   'Vanna va dush kabina o''rnatish', 'Установка ванны и душевой кабины',
   'Vanna, dush kabina va rakovinani to''liq o''rnatish, ulash.',
   'Полная установка и подключение ванны, душевой кабины и раковины.', 500000, 'fixed'),

  ('0b000000-0000-4000-8000-000000000004'::uuid, 'd0000000-0000-4000-8000-000000000002'::uuid, 'tozalash',
   'Kvartirani general tozalash', 'Генеральная уборка квартиры',
   'Barcha xonalar, oshxona, hammom va derazalarni chuqur tozalash.',
   'Глубокая уборка всех комнат, кухни, санузла и окон.', 350000, 'fixed'),
  ('0b000000-0000-4000-8000-000000000005'::uuid, 'd0000000-0000-4000-8000-000000000002'::uuid, 'tozalash',
   'Ofis tozalash', 'Уборка офиса',
   'Ish kunidan keyin yoki dam olish kunlari ofisni tozalash.',
   'Уборка офиса после рабочего дня или в выходные.', 40000, 'hourly'),

  ('0b000000-0000-4000-8000-000000000006'::uuid, 'd0000000-0000-4000-8000-000000000003'::uuid, 'elektrik',
   'Rozetka va vyklyuchatel o''rnatish', 'Установка розеток и выключателей',
   'Yangi rozetka o''rnatish yoki eskisini almashtirish, joyini ko''chirish.',
   'Установка новых розеток, замена старых, перенос точек.', 80000, 'fixed'),
  ('0b000000-0000-4000-8000-000000000007'::uuid, 'd0000000-0000-4000-8000-000000000003'::uuid, 'elektrik',
   'Elektr simlarini almashtirish', 'Замена электропроводки',
   'Kvartira yoki xonadagi eski simlarni to''liq almashtirish.',
   'Полная замена старой проводки в квартире или комнате.', 60000, 'hourly'),
  ('0b000000-0000-4000-8000-000000000008'::uuid, 'd0000000-0000-4000-8000-000000000003'::uuid, 'elektrik',
   'Lyustra va yoritgich o''rnatish', 'Установка люстры и светильников',
   'Lyustra, bra va nuqtali yoritgichlarni o''rnatish va ulash.',
   'Установка и подключение люстр, бра и точечных светильников.', 120000, 'fixed'),

  ('0b000000-0000-4000-8000-000000000009'::uuid, 'd0000000-0000-4000-8000-000000000004'::uuid, 'mebel-yigish',
   'Shkaf va komod yig''ish', 'Сборка шкафа и комода',
   'Yangi mebelni ko''rsatma bo''yicha yig''aman va joyiga o''rnataman.',
   'Соберу новую мебель по инструкции и установлю на место.', 250000, 'fixed'),
  ('0b000000-0000-4000-8000-00000000000a'::uuid, 'd0000000-0000-4000-8000-000000000004'::uuid, 'mebel-yigish',
   'Oshxona garniturini yig''ish', 'Сборка кухонного гарнитура',
   'Oshxona mebelini yig''ish, osib qo''yish va sozlash.',
   'Сборка, навеска и регулировка кухонной мебели.', 400000, 'fixed'),

  ('0b000000-0000-4000-8000-00000000000b'::uuid, 'd0000000-0000-4000-8000-000000000005'::uuid, 'kompyuter',
   'Kompyuter tozalash va profilaktika', 'Чистка и профилактика компьютера',
   'Changdan tozalash, termopastani almashtirish, tizimni optimallashtirish.',
   'Чистка от пыли, замена термопасты, оптимизация системы.', 120000, 'fixed'),
  ('0b000000-0000-4000-8000-00000000000c'::uuid, 'd0000000-0000-4000-8000-000000000005'::uuid, 'kompyuter',
   'Windows qayta o''rnatish', 'Переустановка Windows',
   'Operatsion tizimni o''rnatish, drayverlar va asosiy dasturlar bilan.',
   'Установка ОС с драйверами и базовыми программами.', 150000, 'fixed'),
  ('0b000000-0000-4000-8000-00000000000d'::uuid, 'd0000000-0000-4000-8000-000000000005'::uuid, 'kompyuter',
   'Noutbuk diagnostikasi', 'Диагностика ноутбука',
   'Nosozlikni aniqlash va ta''mirlash bo''yicha xulosa berish.',
   'Выявление неисправности и заключение по ремонту.', 50000, 'fixed'),

  ('0b000000-0000-4000-8000-00000000000e'::uuid, 'd0000000-0000-4000-8000-000000000006'::uuid, 'kuryer',
   'Hujjat yetkazish (shahar ichida)', 'Доставка документов (по городу)',
   'Hujjat va kichik jo''natmalarni shahar ichida yetkazib beraman.',
   'Доставка документов и небольших посылок по городу.', 30000, 'fixed'),
  ('0b000000-0000-4000-8000-00000000000f'::uuid, 'd0000000-0000-4000-8000-000000000006'::uuid, 'xarid',
   'Xarid qilib berish', 'Покупки под заказ',
   'Do''kon yoki bozordan ro''yxat bo''yicha xarid qilib yetkazaman.',
   'Куплю по списку в магазине или на рынке и привезу.', 25000, 'hourly')
) as v(id, user_id, slug, title_uz, title_ru, desc_uz, desc_ru, price, price_type)
on conflict (id) do nothing;

-- ----------------------------------------------------------------------------
-- 4. Buyurtmalar — barcha statuslar qamrab olingan (TZ 3.5)
-- ----------------------------------------------------------------------------
insert into public.orders (id, customer_id, tasker_id, category_id, title, description,
                           address, scheduled_date, scheduled_time, budget, status,
                           final_price, created_at)
select v.id, v.customer_id,
       case when v.tasker_user is null then null
            else (select id from public.taskers where user_id = v.tasker_user) end,
       (select id from public.categories where slug = v.slug),
       v.title, v.description, v.address,
       current_date + v.day_offset, v.at_time::time, v.budget,
       v.status::public.order_status, v.final_price, now() - (v.age_days || ' days')::interval
from (values
  -- Ochiq: hali takliflar yo'q
  ('0a000000-0000-4000-8000-000000000001'::uuid, 'c0000000-0000-4000-8000-000000000001'::uuid, null::uuid,
   'tozalash', 'Ikki xonali kvartirani tozalash',
   'Ko''chib kelgandan keyingi tozalash kerak. Deraza va oshxona alohida e''tibor talab qiladi.',
   'Toshkent, Chilonzor tumani, 19-kvartal', 3, '10:00', 400000, 'searching', null, 0),

  -- Takliflar kelgan
  ('0a000000-0000-4000-8000-000000000002'::uuid, 'c0000000-0000-4000-8000-000000000002'::uuid, null,
   'santexnik', 'Oshxona kranini almashtirish',
   'Eski kran oqmoqda. Yangi kran sotib olingan, o''rnatish kerak.',
   'Toshkent, Yunusobod tumani, 4-kvartal', 2, '14:00', 200000, 'searching', null, 1),
  ('0a000000-0000-4000-8000-000000000003'::uuid, 'c0000000-0000-4000-8000-000000000003'::uuid, null,
   'elektrik', 'Yotoqxonada rozetkalarni ko''chirish',
   'Uchta rozetkani boshqa devorga ko''chirish kerak. Ta''mir jarayonida.',
   'Toshkent, Mirzo Ulug''bek tumani', 4, '11:00', 300000, 'searching', null, 2),

  -- Ijrochi tanlangan
  ('0a000000-0000-4000-8000-000000000004'::uuid, 'c0000000-0000-4000-8000-000000000001'::uuid,
   'd0000000-0000-4000-8000-000000000004'::uuid,
   'mebel-yigish', 'Kiyim shkafini yig''ish',
   'IKEA shkafi, qutida. Yig''ib, devorga mahkamlash kerak.',
   'Samarqand, Registon ko''chasi 15', 1, '12:00', 300000, 'tasker_selected', 250000, 3),

  -- Tasdiqlangan
  ('0a000000-0000-4000-8000-000000000005'::uuid, 'c0000000-0000-4000-8000-000000000002'::uuid,
   'd0000000-0000-4000-8000-000000000005'::uuid,
   'kompyuter', 'Noutbukni changdan tozalash',
   'Noutbuk qizib ketmoqda va shovqin qilyapti. Tozalash va termopasta almashtirish kerak.',
   'Toshkent, Shayxontohur tumani', 1, '16:00', 150000, 'confirmed', 120000, 4),

  -- Bajarilmoqda
  ('0a000000-0000-4000-8000-000000000006'::uuid, 'c0000000-0000-4000-8000-000000000003'::uuid,
   'd0000000-0000-4000-8000-000000000001'::uuid,
   'santexnik', 'Hammomga dush kabina o''rnatish',
   'Yangi dush kabina olib kelingan, o''rnatish va ulash kerak.',
   'Toshkent, Sergeli tumani, 7-mavze', 0, '09:00', 600000, 'in_progress', 550000, 5),

  -- Bajarilgan (sharh 4-bo'limda qo'shiladi -> reviewed bo'ladi)
  ('0a000000-0000-4000-8000-000000000007'::uuid, 'c0000000-0000-4000-8000-000000000001'::uuid,
   'd0000000-0000-4000-8000-000000000002'::uuid,
   'tozalash', 'Ofisni general tozalash',
   '80 kvadrat metr ofis, 6 ta ish joyi. Dam olish kunida tozalash kerak edi.',
   'Toshkent, Amir Temur shoh ko''chasi 108', -5, '10:00', 500000, 'completed', 480000, 12),
  ('0a000000-0000-4000-8000-000000000008'::uuid, 'c0000000-0000-4000-8000-000000000002'::uuid,
   'd0000000-0000-4000-8000-000000000003'::uuid,
   'elektrik', 'Zalga lyustra o''rnatish',
   'Besh shoxli og''ir lyustra, shift beton.',
   'Toshkent, Yakkasaroy tumani', -8, '15:00', 150000, 'completed', 120000, 15),
  ('0a000000-0000-4000-8000-000000000009'::uuid, 'c0000000-0000-4000-8000-000000000003'::uuid,
   'd0000000-0000-4000-8000-000000000006'::uuid,
   'kuryer', 'Shartnomani ofisga yetkazish',
   'Imzolangan hujjatlarni markaziy ofisga yetkazib berish.',
   'Toshkent, Mustaqillik maydoni', -3, '13:00', 40000, 'completed', 30000, 6),
  ('0a000000-0000-4000-8000-00000000000a'::uuid, 'c0000000-0000-4000-8000-000000000002'::uuid,
   'd0000000-0000-4000-8000-000000000001'::uuid,
   'santexnik', 'Oshxonada quvur ta''miri',
   'Rakovina tagidagi quvur oqayotgan edi.',
   'Toshkent, Yunusobod tumani, 4-kvartal', -10, '11:00', 250000, 'completed', 200000, 18),
  ('0a000000-0000-4000-8000-00000000000b'::uuid, 'c0000000-0000-4000-8000-000000000003'::uuid,
   'd0000000-0000-4000-8000-000000000002'::uuid,
   'tozalash', 'Ko''chishdan keyin kvartirani tozalash',
   'Uch xonali kvartira, ta''mirdan keyingi chang.',
   'Toshkent, Mirobod tumani', -14, '09:00', 450000, 'completed', 420000, 22),
  ('0a000000-0000-4000-8000-00000000000c'::uuid, 'c0000000-0000-4000-8000-000000000001'::uuid,
   'd0000000-0000-4000-8000-000000000005'::uuid,
   'kompyuter', 'Windows qayta o''rnatish',
   'Tizim sekin ishlayapti, qayta o''rnatish va drayverlarni yangilash kerak edi.',
   'Toshkent, Chilonzor tumani, 19-kvartal', -6, '18:00', 200000, 'completed', 150000, 9),
  ('0a000000-0000-4000-8000-00000000000d'::uuid, 'c0000000-0000-4000-8000-000000000002'::uuid,
   'd0000000-0000-4000-8000-000000000004'::uuid,
   'mebel-yigish', 'Yozuv stolini yig''ish',
   'Ikkita yozuv stoli va bitta tumbochka.',
   'Toshkent, Shayxontohur tumani', -11, '14:00', 200000, 'completed', 180000, 19),

  -- Bajarilgan, lekin hali baholanmagan — kabinetda "sharh qoldirish" ko'rinadi
  ('0a000000-0000-4000-8000-00000000000f'::uuid, 'c0000000-0000-4000-8000-000000000001'::uuid,
   'd0000000-0000-4000-8000-000000000003'::uuid,
   'elektrik', 'Oshxonaga qo''shimcha rozetka tortish',
   'Muzlatgich uchun alohida rozetka kerak edi.',
   'Toshkent, Chilonzor tumani, 19-kvartal', -1, '17:00', 150000, 'completed', 130000, 4),

  -- Bekor qilingan
  ('0a000000-0000-4000-8000-00000000000e'::uuid, 'c0000000-0000-4000-8000-000000000001'::uuid, null,
   'yuk-tashish', 'Kichik ko''chish uchun yuk mashinasi',
   'Rejalar o''zgardi, buyurtma bekor qilindi.',
   'Toshkent, Olmazor tumani', -2, '08:00', 700000, 'cancelled', null, 7)
) as v(id, customer_id, tasker_user, slug, title, description, address,
       day_offset, at_time, budget, status, final_price, age_days)
on conflict (id) do nothing;

-- ----------------------------------------------------------------------------
-- 5. Takliflar (TZ 3.4)
-- ----------------------------------------------------------------------------
insert into public.offers (id, order_id, tasker_id, price, message, status, created_at)
select v.id, v.order_id,
       (select id from public.taskers where user_id = v.tasker_user),
       v.price, v.message, v.status::public.offer_status, now() - (v.age_hours || ' hours')::interval
from (values
  -- 0002: kran almashtirish — uchta taklif, tanlov qilinmagan
  ('0c000000-0000-4000-8000-000000000001'::uuid, '0a000000-0000-4000-8000-000000000002'::uuid,
   'd0000000-0000-4000-8000-000000000001'::uuid, 150000,
   'Bugun kechqurun yoki ertaga ertalab kela olaman. Ish 40 daqiqa oladi, kafolat beraman.', 'pending', 20),
  ('0c000000-0000-4000-8000-000000000002'::uuid, '0a000000-0000-4000-8000-000000000002'::uuid,
   'd0000000-0000-4000-8000-000000000003'::uuid, 180000,
   'Santexnika ishlarini ham bajaraman. Ertaga soat 14:00 da bo''shman.', 'pending', 14),
  ('0c000000-0000-4000-8000-000000000003'::uuid, '0a000000-0000-4000-8000-000000000002'::uuid,
   'd0000000-0000-4000-8000-000000000006'::uuid, 120000,
   'Arzonroq narxda qilib beraman, lekin faqat dam olish kuni.', 'pending', 6),

  -- 0003: rozetkalar — ikkita taklif
  ('0c000000-0000-4000-8000-000000000004'::uuid, '0a000000-0000-4000-8000-000000000003'::uuid,
   'd0000000-0000-4000-8000-000000000003'::uuid, 280000,
   'Uchta nuqtani ko''chirish, shtroblash va sim tortish bilan. Materiallar sizdan.', 'pending', 30),
  ('0c000000-0000-4000-8000-000000000005'::uuid, '0a000000-0000-4000-8000-000000000003'::uuid,
   'd0000000-0000-4000-8000-000000000001'::uuid, 320000,
   'Ta''mir jarayonida bo''lsa, birga santexnika nuqtalarini ham ko''rib chiqamiz.', 'pending', 22),

  -- 0004: shkaf — tanlangan + rad etilgan
  ('0c000000-0000-4000-8000-000000000006'::uuid, '0a000000-0000-4000-8000-000000000004'::uuid,
   'd0000000-0000-4000-8000-000000000004'::uuid, 250000,
   'IKEA mebelini ko''p yig''ganman. Devorga mahkamlash ham narxga kiradi.', 'accepted', 60),
  ('0c000000-0000-4000-8000-000000000007'::uuid, '0a000000-0000-4000-8000-000000000004'::uuid,
   'd0000000-0000-4000-8000-000000000005'::uuid, 300000,
   'Yig''ib bera olaman, lekin faqat kechqurun.', 'rejected', 58),

  -- Tanlangan ijrochilarning takliflari
  ('0c000000-0000-4000-8000-000000000008'::uuid, '0a000000-0000-4000-8000-000000000005'::uuid,
   'd0000000-0000-4000-8000-000000000005'::uuid, 120000,
   'Tozalash va termopasta almashtirish — 1 soat. Ustaxonaga olib kelishingiz mumkin.', 'accepted', 80),
  ('0c000000-0000-4000-8000-000000000009'::uuid, '0a000000-0000-4000-8000-000000000006'::uuid,
   'd0000000-0000-4000-8000-000000000001'::uuid, 550000,
   'Dush kabinani o''rnatish va suvga ulash. Bir kunda tugataman.', 'accepted', 100)
) as v(id, order_id, tasker_user, price, message, status, age_hours)
on conflict (id) do nothing;

-- ----------------------------------------------------------------------------
-- 6. Chat yozishmalari (TZ 3.6)
-- ----------------------------------------------------------------------------
insert into public.messages (id, order_id, sender_id, message, created_at)
select v.id, v.order_id, v.sender_id, v.message, now() - (v.age_minutes || ' minutes')::interval
from (values
  ('0e000000-0000-4000-8000-000000000001'::uuid, '0a000000-0000-4000-8000-000000000004'::uuid,
   'c0000000-0000-4000-8000-000000000001'::uuid,
   'Assalomu alaykum! Ertaga soat 12 da qulaymi?', 2880),
  ('0e000000-0000-4000-8000-000000000002'::uuid, '0a000000-0000-4000-8000-000000000004'::uuid,
   'd0000000-0000-4000-8000-000000000004'::uuid,
   'Va alaykum assalom. Ha, qulay. Shkaf qaysi model ekanini ayta olasizmi?', 2870),
  ('0e000000-0000-4000-8000-000000000003'::uuid, '0a000000-0000-4000-8000-000000000004'::uuid,
   'c0000000-0000-4000-8000-000000000001'::uuid,
   'PAX, ikki eshikli. Qutilar hali ochilmagan.', 2860),
  ('0e000000-0000-4000-8000-000000000004'::uuid, '0a000000-0000-4000-8000-000000000004'::uuid,
   'd0000000-0000-4000-8000-000000000004'::uuid,
   'Tushunarli, asboblarim bilan kelaman. Ertaga ko''rishguncha!', 2850),

  ('0e000000-0000-4000-8000-000000000005'::uuid, '0a000000-0000-4000-8000-000000000005'::uuid,
   'c0000000-0000-4000-8000-000000000002'::uuid,
   'Здравствуйте! Ноутбук сильно шумит, можно сегодня посмотреть?', 1440),
  ('0e000000-0000-4000-8000-000000000006'::uuid, '0a000000-0000-4000-8000-000000000005'::uuid,
   'd0000000-0000-4000-8000-000000000005'::uuid,
   'Здравствуйте! Сегодня после 16:00 свободен. Какая модель?', 1430),
  ('0e000000-0000-4000-8000-000000000007'::uuid, '0a000000-0000-4000-8000-000000000005'::uuid,
   'c0000000-0000-4000-8000-000000000002'::uuid,
   'Lenovo ThinkPad, три года. Раньше не чистили.', 1420),

  ('0e000000-0000-4000-8000-000000000008'::uuid, '0a000000-0000-4000-8000-000000000006'::uuid,
   'd0000000-0000-4000-8000-000000000001'::uuid,
   'Ishni boshladim. Eski kabinani demontaj qildim, kechqurun yangisini o''rnataman.', 300),
  ('0e000000-0000-4000-8000-000000000009'::uuid, '0a000000-0000-4000-8000-000000000006'::uuid,
   'c0000000-0000-4000-8000-000000000003'::uuid,
   'Rahmat, xabar berib turing.', 290),

  ('0e000000-0000-4000-8000-00000000000a'::uuid, '0a000000-0000-4000-8000-000000000007'::uuid,
   'c0000000-0000-4000-8000-000000000001'::uuid,
   'Ish uchun rahmat, ofis toza bo''ldi!', 7000),
  ('0e000000-0000-4000-8000-00000000000b'::uuid, '0a000000-0000-4000-8000-000000000007'::uuid,
   'd0000000-0000-4000-8000-000000000002'::uuid,
   'Sizga ham rahmat! Yana kerak bo''lsa murojaat qiling.', 6990)
) as v(id, order_id, sender_id, message, age_minutes)
on conflict (id) do nothing;

-- ----------------------------------------------------------------------------
-- 7. Sharhlar (TZ 3.7)
-- Trigger reytingni qayta hisoblaydi va buyurtmani `reviewed` holatiga o'tkazadi.
-- ----------------------------------------------------------------------------
insert into public.reviews (id, order_id, customer_id, tasker_id, rating, comment, created_at)
select v.id, v.order_id, o.customer_id, o.tasker_id, v.rating, v.comment,
       now() - (v.age_days || ' days')::interval
from (values
  ('0d000000-0000-4000-8000-000000000001'::uuid, '0a000000-0000-4000-8000-000000000007'::uuid, 5,
   'Ofisni juda toza qilib berdi, kelishilgan vaqtda keldi. Albatta yana murojaat qilamiz.', 4),
  ('0d000000-0000-4000-8000-000000000002'::uuid, '0a000000-0000-4000-8000-000000000008'::uuid, 4,
   'Lyustrani chiroyli o''rnatdi. Biroz kechikib keldi, lekin ish sifatli.', 7),
  ('0d000000-0000-4000-8000-000000000003'::uuid, '0a000000-0000-4000-8000-000000000009'::uuid, 5,
   'Juda tez yetkazdi, doim aloqada bo''ldi. Tavsiya qilaman.', 2),
  ('0d000000-0000-4000-8000-000000000004'::uuid, '0a000000-0000-4000-8000-00000000000a'::uuid, 5,
   'Quvurni tez ta''mirladi va ortidan tozalab ketdi. Professional usta.', 9),
  ('0d000000-0000-4000-8000-000000000005'::uuid, '0a000000-0000-4000-8000-00000000000b'::uuid, 4,
   'Ta''mirdan keyingi changni yaxshi tozaladi. Deraza ramlariga biroz e''tibor yetmadi.', 13),
  ('0d000000-0000-4000-8000-000000000006'::uuid, '0a000000-0000-4000-8000-00000000000c'::uuid, 5,
   'Windows o''rnatdi, hamma drayver joyida. Kompyuter yangidek ishlayapti.', 5),
  ('0d000000-0000-4000-8000-000000000007'::uuid, '0a000000-0000-4000-8000-00000000000d'::uuid, 4,
   'Stollarni tez yig''di. Narx kelishilganidan biroz oshdi.', 10)
) as v(id, order_id, rating, comment, age_days)
join public.orders o on o.id = v.order_id
where o.tasker_id is not null
on conflict (id) do nothing;

-- ----------------------------------------------------------------------------
-- 8. To'lovlar va komissiya (TZ 16)
-- ----------------------------------------------------------------------------
insert into public.payments (order_id, amount, commission, tasker_payout, status, payment_method)
select o.id,
       coalesce(o.final_price, o.budget, 0),
       round(coalesce(o.final_price, o.budget, 0) * c.percent / 100.0, 2),
       coalesce(o.final_price, o.budget, 0)
         - round(coalesce(o.final_price, o.budget, 0) * c.percent / 100.0, 2),
       'released'::public.payment_status,
       'cash'
from public.orders o
cross join (
  select coalesce((select (value #>> '{}')::numeric from public.platform_settings
                    where key = 'commission_percent'), 10) as percent
) c
where o.status in ('completed', 'reviewed')
on conflict (order_id) do nothing;

-- ----------------------------------------------------------------------------
-- 9. Ijrochi statistikasini haqiqiy buyurtmalar bo'yicha qayta hisoblash
-- ----------------------------------------------------------------------------
update public.taskers t
   set completed_tasks = coalesce(s.done, 0)
from (
  select tasker_id, count(*) as done
    from public.orders
   where tasker_id is not null and status in ('completed', 'reviewed')
   group by tasker_id
) s
where t.id = s.tasker_id;

-- ----------------------------------------------------------------------------
-- Xulosa
-- ----------------------------------------------------------------------------
select 'users' as jadval, count(*) from public.users
union all select 'taskers',  count(*) from public.taskers
union all select 'services', count(*) from public.services
union all select 'orders',   count(*) from public.orders
union all select 'offers',   count(*) from public.offers
union all select 'messages', count(*) from public.messages
union all select 'reviews',  count(*) from public.reviews
union all select 'payments', count(*) from public.payments
order by 1;
