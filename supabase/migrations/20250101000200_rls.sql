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
