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
