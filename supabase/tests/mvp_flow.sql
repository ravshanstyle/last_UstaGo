-- =============================================================================
-- UstaGO — MVP siklining uchdan-uchgacha testi.
--
-- Tekshiriladi (TZ 18 "Definition of Done" va TZ 17 xavfsizlik talablari):
--   ro'yxatdan o'tish -> buyurtma -> taklif -> ijrochini tanlash -> chat ->
--   status oqimi -> komissiya -> sharh -> reyting -> admin,
--   hamda RLS va privilegiya oshirishga qarshi himoya.
--
-- Ishga tushirish: scripts/test-db.sh
-- =============================================================================

\set ON_ERROR_STOP on
\set QUIET on

\set customer '''11111111-1111-1111-1111-111111111111'''
\set tasker_u '''22222222-2222-2222-2222-222222222222'''
\set hacker   '''33333333-3333-3333-3333-333333333333'''
\set tasker2  '''44444444-4444-4444-4444-444444444444'''

create temporary table results (id text, description text, passed boolean);
-- Testlar `authenticated` roli ostida ham natija yozishi kerak.
do $$
declare v_schema text;
begin
  select nspname into v_schema from pg_namespace where oid = pg_my_temp_schema();
  execute format('grant usage on schema %I to authenticated', v_schema);
  execute format('grant all on %I.results to authenticated', v_schema);
end $$;

create or replace function pg_temp.check_fail(
  p_id text, p_description text, p_sql text, p_expect text default null
) returns void language plpgsql as $$
begin
  begin
    execute p_sql;
    insert into results values (p_id, p_description, false);
  exception when others then
    insert into results
      values (p_id, p_description, p_expect is null or sqlerrm like '%' || p_expect || '%');
  end;
end;
$$;

-- ===== 1. Ro'yxatdan o'tish (TZ 18.1) =======================================
insert into auth.users (id, email, raw_user_meta_data) values
  (:customer::uuid, 'customer@ustago.test',
   '{"name":"Aziz","surname":"Karimov","role":"customer","phone":"+998901112233"}'),
  (:tasker_u::uuid, 'tasker@ustago.test',
   '{"name":"Bobur","surname":"Toshev","role":"tasker","location":"Toshkent"}'),
  (:hacker::uuid,  'hacker@ustago.test',
   '{"name":"Eve","surname":"Attacker","role":"admin"}'),
  (:tasker2::uuid, 'tasker2@ustago.test',
   '{"name":"Davron","surname":"Aliyev","role":"tasker","location":"Toshkent"}');

insert into results
select 'T01', 'auth.users -> public.users profili yaratiladi', count(*) = 4 from public.users;

insert into results
select 'T02', 'tasker roli uchun taskers profili avtomatik yaratiladi', count(*) = 2 from public.taskers;

insert into results
select 'T03', 'TZ 17: metadata orqali o''zini ADMIN qilib bo''lmaydi',
       role = 'customer' from public.users where email = 'hacker@ustago.test';

-- ===== 2. Buyurtma yaratish (TZ 3.3, 18.3) ==================================
set role authenticated;
select set_config('request.jwt.claim.sub', :customer, false) as _uid \gset

insert into public.orders (customer_id, category_id, title, address, scheduled_date, budget, status)
select :customer::uuid, id, 'Kvartirani tozalash', 'Toshkent, Chilonzor 12',
       current_date + 2, 300000, 'searching'
  from public.categories where slug = 'tozalash';

insert into results select 'T04', 'Buyurtmachi buyurtma yaratadi', count(*) = 1 from public.orders;

reset role;
select id as order_id from public.orders \gset
set role authenticated;
select set_config('request.jwt.claim.sub', :customer, false) as _uid \gset

select pg_temp.check_fail('T05', 'RLS: begona nomidan buyurtma yaratib bo''lmaydi',
  format('insert into public.orders (customer_id, category_id, title, address, scheduled_date)
          select %L, id, ''Soxta'', ''X'', current_date + 1 from public.categories limit 1', :tasker_u));

-- ===== 3. Takliflar (TZ 3.4, 18.4-18.5) =====================================
select set_config('request.jwt.claim.sub', :tasker_u, false) as _uid \gset
insert into results
select 'T06', 'Ijrochi ochiq buyurtmani ko''radi', count(*) = 1 from public.orders;

insert into public.offers (order_id, tasker_id, price, message)
select :'order_id', t.id, 280000, 'Ikki soatda bajaraman'
  from public.taskers t where t.user_id = :tasker_u::uuid;

select set_config('request.jwt.claim.sub', :tasker2, false) as _uid \gset
insert into public.offers (order_id, tasker_id, price, message)
select :'order_id', t.id, 320000, 'Chuqur tozalash'
  from public.taskers t where t.user_id = :tasker2::uuid;

reset role;
insert into results
select 'T07', 'Birinchi taklifdan keyin status offers_received bo''ladi',
       status = 'offers_received' from public.orders;

set role authenticated;
select set_config('request.jwt.claim.sub', :tasker_u, false) as _uid \gset
insert into results
select 'T08', 'RLS: ijrochi faqat o''z taklifini ko''radi', count(*) = 1 from public.offers;

select set_config('request.jwt.claim.sub', :customer, false) as _uid \gset
insert into results
select 'T09', 'Buyurtmachi barcha takliflarni solishtira oladi', count(*) = 2 from public.offers;

-- ===== 4. Ijrochini tanlash (TZ 3.4, 18.6) ==================================
reset role;
select id as cheap_offer from public.offers order by price limit 1 \gset
select id as other_offer from public.offers order by price desc limit 1 \gset

set role authenticated;
select set_config('request.jwt.claim.sub', :hacker, false) as _uid \gset
select pg_temp.check_fail('T10', 'RLS: begona taklifni qabul qila olmaydi',
  format('select public.accept_offer(%L)', :'other_offer'));

select set_config('request.jwt.claim.sub', :customer, false) as _uid \gset
select public.accept_offer(:'cheap_offer') is not null as ignored \gset

reset role;
insert into results
select 'T11', 'Ijrochi tanlandi, narx qayd etildi',
       status = 'tasker_selected' and tasker_id is not null and final_price = 280000
  from public.orders;

insert into results
select 'T12', 'Qolgan takliflar rad etildi', count(*) = 1 from public.offers where status = 'rejected';

select tasker_id from public.orders \gset

-- ===== 5. Chat (TZ 3.6, 18.7) ===============================================
set role authenticated;
select set_config('request.jwt.claim.sub', :customer, false) as _uid \gset
insert into public.messages (order_id, sender_id, message)
values (:'order_id', :customer::uuid, 'Assalomu alaykum, ertaga kelasizmi?');

select set_config('request.jwt.claim.sub', :tasker_u, false) as _uid \gset
insert into public.messages (order_id, sender_id, message)
values (:'order_id', :tasker_u::uuid, 'Ha, ertaga soat 10:00 da');

insert into results select 'T13', 'Ikki tomon chatda yozisha oladi', count(*) = 2 from public.messages;

select set_config('request.jwt.claim.sub', :hacker, false) as _uid \gset
insert into results select 'T14', 'RLS: begona chatni o''qiy olmaydi', count(*) = 0 from public.messages;

select pg_temp.check_fail('T15', 'RLS: begona chatga yoza olmaydi',
  format('insert into public.messages (order_id, sender_id, message) values (%L, %L, ''spam'')',
         :'order_id', :hacker));

-- ===== 6. Status oqimi (TZ 3.5, 18.8) =======================================
select set_config('request.jwt.claim.sub', :tasker_u, false) as _uid \gset
select public.advance_order_status(:'order_id', 'confirmed')   is not null as i1 \gset
select public.advance_order_status(:'order_id', 'in_progress') is not null as i2 \gset
select public.advance_order_status(:'order_id', 'completed')   is not null as i3 \gset

reset role;
insert into results select 'T16', 'Buyurtma Completed holatiga o''tadi',
       status = 'completed' from public.orders;

set role authenticated;
select set_config('request.jwt.claim.sub', :tasker_u, false) as _uid \gset
select pg_temp.check_fail('T17', 'Noto''g''ri status o''tishi rad etiladi',
  format('select public.advance_order_status(%L, ''searching'')', :'order_id'), 'INVALID_TRANSITION');

-- ===== 7. Komissiya (TZ 16) =================================================
reset role;
insert into results
select 'T18', 'Komissiya 10% to''g''ri hisoblanadi',
       amount = 280000 and commission = 28000 and tasker_payout = 252000 from public.payments;

insert into results
select 'T19', 'completed_tasks avtomatik yangilanadi', t.completed_tasks = 1
  from public.taskers t where t.user_id = :tasker_u::uuid;

-- ===== 8. Sharh va reyting (TZ 3.7, 18.9) ===================================
set role authenticated;
select set_config('request.jwt.claim.sub', :customer, false) as _uid \gset
insert into public.reviews (order_id, customer_id, tasker_id, rating, comment)
values (:'order_id', :customer::uuid, :'tasker_id', 5, 'Ajoyib ish, tavsiya qilaman');

reset role;
insert into results
select 'T20', 'Reyting avtomatik hisoblanadi', t.rating = 5.00 and t.reviews_count = 1
  from public.taskers t where t.user_id = :tasker_u::uuid;

insert into results
select 'T21', 'Sharhdan keyin status Reviewed bo''ladi', status = 'reviewed' from public.orders;

set role authenticated;
select set_config('request.jwt.claim.sub', :customer, false) as _uid \gset
select pg_temp.check_fail('T22', 'TZ 17: takroriy sharh bloklanadi',
  format('insert into public.reviews (order_id, customer_id, tasker_id, rating)
          values (%L, %L, %L, 1)', :'order_id', :customer, :'tasker_id'));

select set_config('request.jwt.claim.sub', :hacker, false) as _uid \gset
select pg_temp.check_fail('T23', 'RLS: begona sharh qoldira olmaydi',
  format('insert into public.reviews (order_id, customer_id, tasker_id, rating)
          values (%L, %L, %L, 1)', :'order_id', :hacker, :'tasker_id'));

-- ===== 9. Privilegiya oshirish (TZ 17) ======================================
select set_config('request.jwt.claim.sub', :hacker, false) as _uid \gset
update public.users set role = 'admin', rating = 5, is_blocked = false where id = :hacker::uuid;
reset role;
insert into results
select 'T24', 'TZ 17: foydalanuvchi o''zini ADMIN qila olmaydi',
       role = 'customer' and rating = 0 from public.users where id = :hacker::uuid;

set role authenticated;
select set_config('request.jwt.claim.sub', :tasker_u, false) as _uid \gset
update public.taskers set verified = true, completed_tasks = 999, rating = 1
 where user_id = :tasker_u::uuid;
reset role;
insert into results
select 'T25', 'TZ 17: ijrochi o''zini Verified qila olmaydi',
       verified = false and completed_tasks = 1 and rating = 5.00
  from public.taskers where user_id = :tasker_u::uuid;

-- ===== 10. Admin panel (TZ 3.8, 18.10) ======================================
update public.users set role = 'admin' where email = 'customer@ustago.test';

set role authenticated;
select set_config('request.jwt.claim.sub', :customer, false) as _uid \gset
insert into results
select 'T26', 'Admin analitikani ko''radi',
       (public.admin_analytics() ->> 'orders_total')::int = 1
   and (public.admin_analytics() ->> 'commission')::numeric = 28000;

select set_config('request.jwt.claim.sub', :hacker, false) as _uid \gset
select pg_temp.check_fail('T27', 'TZ 17: admin endpointi himoyalangan',
  'select public.admin_analytics()', 'FORBIDDEN');

select set_config('request.jwt.claim.sub', :customer, false) as _uid \gset
update public.reviews set is_hidden = true;
reset role;
insert into results select 'T28', 'Admin sharhni moderatsiya qiladi', is_hidden from public.reviews;

insert into results
select 'T29', 'Yashirilgan sharh reytingdan chiqariladi',
       rating = 0 and reviews_count = 0 from public.taskers where user_id = :tasker_u::uuid;

-- ===== Natija ===============================================================
\set QUIET off
\pset border 2
select id as "#", description as "Tekshiruv",
       case when passed then 'PASS' else 'FAIL' end as "Natija"
  from results order by id;

select count(*) filter (where passed) || ' / ' || count(*) || ' test o''tdi' as "Yakun" from results;

do $$
declare v_failed int;
begin
  select count(*) into v_failed from results where not passed;
  if v_failed > 0 then
    raise exception '% ta test muvaffaqiyatsiz tugadi', v_failed;
  end if;
end $$;
