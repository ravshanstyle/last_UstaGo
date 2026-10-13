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
