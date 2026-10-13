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

\set ON_ERROR_STOP on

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
