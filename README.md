# UstaGO

**Maishiy xizmatlar marketplace'i** — buyurtmachi va ijrochini bitta platformada bog'lovchi
TaskRabbit analogi. Bu repozitoriyda texnik topshiriqning **1-bosqichi (MVP)** to'liq
amalga oshirilgan.

> Asosiy model: Buyurtmachi → Buyurtma → Ijrochilar → Taklif → Tanlash → Xizmat → To'lov → Baholash

| | |
|---|---|
| **Loyiha turi** | Web marketplace, mobilga moslashuvchan |
| **Asosiy bozor** | O‘zbekiston |
| **Interfeys tillari** | O‘zbekcha va Русский |
| **Rollar** | Customer / Tasker / Admin |
| **Stack** | Next.js 14 · React 18 · TypeScript · Tailwind CSS · Supabase (PostgreSQL, Auth, Storage, Realtime) |

---

## Mundarija

- [Tez boshlash](#tez-boshlash)
- [Demo ma'lumotlar](#demo-malumotlar)
- [MVP funksiyalari](#mvp-funksiyalari)
- [Loyiha tuzilmasi](#loyiha-tuzilmasi)
- [Ma'lumotlar bazasi](#malumotlar-bazasi)
- [Xavfsizlik](#xavfsizlik)
- [Ikki tilli interfeys](#ikki-tilli-interfeys)
- [Testlar](#testlar)
- [Deploy](#deploy)
- [Keyingi bosqichlar](#keyingi-bosqichlar)

---

## Tez boshlash

### 1. Talablar

- Node.js 20+
- [Supabase CLI](https://supabase.com/docs/guides/cli) (lokal ishlab chiqish uchun) yoki
  [supabase.com](https://supabase.com) da bepul loyiha

### 2. O'rnatish

```bash
npm install
cp .env.example .env.local
```

### 3a. Lokal Supabase (tavsiya etiladi)

```bash
supabase start          # Docker konteynerlarini ko'taradi
supabase db reset       # migratsiyalar + seed (kategoriyalar) ni qo'llaydi
```

`supabase start` chiqargan `API URL` va `anon key` ni `.env.local` ga yozing:

```env
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key>
SUPABASE_SERVICE_ROLE_KEY=<service_role key>
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

### 3b. Bulutdagi Supabase loyihasi

```bash
supabase link --project-ref <project-ref>
supabase db push                                   # migratsiyalar
psql "$DATABASE_URL" -f supabase/seed.sql          # kategoriyalar
```

Kalitlarni **Project Settings → API** dan oling va `.env.local` ga qo'ying.

### 4. Ishga tushirish

```bash
npm run dev     # http://localhost:3000
```

> Agar `.env.local` to'ldirilmagan bo'lsa, ilova qulab tushmaydi — yuqorida sozlash
> bo'yicha ogohlantirish ko'rsatiladi.

### 5. Demo ma'lumotlar (ixtiyoriy, lekin tavsiya etiladi)

```bash
npm run db:demo
```

Ilova bo'sh ko'rinmasligi uchun tayyor ijrochilar, xizmatlar va buyurtmalar
qo'shadi — batafsil [quyida](#demo-malumotlar).

### 6. Birinchi adminni yaratish

Xavfsizlik nuqtai nazaridan foydalanuvchi **o'zini admin qila olmaydi** — rol faqat
bazada beriladi. Demo ma'lumotlarda tayyor admin bor (`admin@ustago.uz`).
O'z hisobingizni admin qilish uchun odatdagidek ro'yxatdan o'ting, so'ng:

```sql
update public.users set role = 'admin' where email = 'siz@example.com';
```

Shundan keyin `/admin` bo'limi ochiladi.

---

## Demo ma'lumotlar

```bash
npm run db:demo                      # lokal supabase (127.0.0.1:54322)
DB_URL="postgresql://..." npm run db:demo
```

Skript `supabase/seed-demo.sql` ni qo'llaydi. Qayta ishga tushirish xavfsiz —
yozuvlar takrorlanmaydi.

> **Production bazasida ishlatmang.** Skript tasdiq so'raydi;
> `SEED_DEMO_YES=1` uni o'tkazib yuboradi.

Nima qo'shiladi:

| | |
|---|---|
| Foydalanuvchilar | 1 admin, 3 buyurtmachi, 6 ijrochi |
| Xizmatlar | 15 ta (santexnika, tozalash, elektrika, mebel, kompyuter, kuryer) |
| Buyurtmalar | 15 ta — MVP'ning **barcha statuslari** qamrab olingan |
| Takliflar | 9 ta (kutilayotgan, qabul qilingan va rad etilgan) |
| Chat | 11 xabar, UZ va RU tillarida |
| Sharhlar | 7 ta — ijrochilar reytingi shulardan hisoblanadi |
| To'lovlar | 8 ta, 10% komissiya bilan |

### Demo hisoblar

Barcha hisoblarning paroli: **`UstaGO2024!`**

| Email | Rol | Izoh |
|---|---|---|
| `admin@ustago.uz` | Admin | Admin panel, analitika, komissiya sozlamasi |
| `aziz@ustago.uz` | Buyurtmachi | Turli statusdagi buyurtmalar; bittasi sharh kutmoqda |
| `malika@ustago.uz` | Buyurtmachi | Interfeys **ruscha** ochiladi |
| `timur@ustago.uz` | Buyurtmachi | Ochiq buyurtma va bajarilayotgan ish |
| `bobur@ustago.uz` | Ijrochi | Santexnik, Verified, 5.0 ★ |
| `dilnoza@ustago.uz` | Ijrochi | Tozalash, Verified, 4.5 ★, 2 ta bajarilgan ish |
| `jasur@ustago.uz` | Ijrochi | Elektrik, Verified, 4.0 ★ |
| `kamola@ustago.uz` | Ijrochi | Mebel yig'ish, **Samarqand** — hudud filtri uchun |
| `sardor@ustago.uz` | Ijrochi | Kompyuter ustasi, Verified, 5.0 ★ |
| `nodira@ustago.uz` | Ijrochi | Kuryer, tasdiqlanmagan — admin panelda Verify qilib ko'ring |

### Nimani sinab ko'rish mumkin

- **Takliflarni solishtirish** — `malika@ustago.uz` bilan kiring: "Oshxona kranini
  almashtirish" buyurtmasiga uchta turli narxdagi taklif kelgan, birini tanlang.
- **Ijrochi tomoni** — `bobur@ustago.uz` bilan kiring: ochiq buyurtmalar oqimi,
  taklif yuborish, bajarilayotgan ish va daromad.
- **Sharh qoldirish** — `aziz@ustago.uz` da "Oshxonaga qo'shimcha rozetka tortish"
  buyurtmasi bajarilgan, lekin hali baholanmagan.
- **Chat** — ikkita brauzerda buyurtmachi va ijrochi sifatida kirib,
  xabarlar realtime kelishini ko'ring.
- **UZ / RU** — `malika@ustago.uz` hisobi ruscha; tilni istalgan vaqtda header'dan
  almashtiring.
- **Admin** — `admin@ustago.uz`: GMV va komissiya, ijrochini Verify qilish,
  sharhni yashirish, komissiya foizini o'zgartirish.

Demo ma'lumotlarni o'chirish uchun bazani tozalash yetarli:

```bash
supabase db reset     # migratsiyalar + kategoriyalar, demo'siz
```

---

## MVP funksiyalari

### Rollar bo'yicha

**Customer — buyurtmachi**
- Ro'yxatdan o'tish va login
- Xizmat qidirish, filtrlash va saralash
- Buyurtma yaratish (xizmat turi, tavsif, manzil, sana, vaqt, budjet, fotosurat)
- Ijrochilarni ko'rish va takliflarni solishtirish
- Ijrochini tanlash
- Chat orqali aloqa
- Buyurtmani kuzatish
- Baho va sharh qoldirish

**Tasker — ijrochi**
- Profil yaratish (kasb, tajriba, hudud, ish vaqti, bio)
- Xizmat kategoriyalarini tanlash, narx belgilash
- Ochiq buyurtmalar oqimini ko'rish
- Narx va izoh bilan taklif yuborish
- Mijoz bilan chat
- Buyurtmani bajarish
- Daromad va reytingni ko'rish

**Admin**
- Foydalanuvchilar (bloklash / blokdan chiqarish)
- Ijrochilar (Verified badge)
- Kategoriyalar (ikki tilli, CRUD)
- Buyurtmalarni nazorat qilish
- Sharhlarni moderatsiya qilish
- Asosiy analitika (GMV, komissiya, o'rtacha reyting)
- Komissiya foizi sozlamasi

### Buyurtma oqimi

```
Created → Searching → Offers Received → Tasker Selected
        → Confirmed → In Progress → Completed → Reviewed
```

Har bir o'tish serverdagi `advance_order_status()` funksiyasida rolga qarab tekshiriladi;
noto'g'ri o'tish `INVALID_TRANSITION` xatosi bilan rad etiladi. `Completed` bo'lganda
komissiya yozuvi avtomatik hisoblanadi.

### Sahifalar

| Yo'l | Tavsif |
|---|---|
| `/` | Katta search bilan bosh sahifa, kategoriyalar, top ijrochilar |
| `/categories` | Kategoriyalar katalogi (5 guruh, 15 yo'nalish) |
| `/search` | Xizmat qidiruvi: matn, kategoriya, hudud, narx oralig'i, reyting, saralash |
| `/taskers`, `/taskers/[id]` | Ijrochilar ro'yxati va to'liq profili |
| `/orders/new` | Buyurtma yaratish |
| `/orders/[id]` | Buyurtma tafsilotlari: status, takliflar, chat, sharh |
| `/dashboard/customer` | Buyurtmachi kabineti |
| `/dashboard/tasker` | Ijrochi kabineti: ochiq buyurtmalar, takliflar, xizmatlar |
| `/profile` | Profilni tahrirlash, avatar yuklash |
| `/admin/*` | Admin panel |

---

## Loyiha tuzilmasi

```
src/
├── app/
│   ├── api/              # Route Handler'lar — server tomonidagi validatsiya
│   │   ├── admin/        # Admin endpointlari (rol serverda tekshiriladi)
│   │   ├── orders/       # Buyurtma yaratish, status o'tishi
│   │   ├── offers/       # Taklif yuborish va qabul qilish
│   │   ├── messages/     # Chat
│   │   ├── reviews/      # Sharhlar
│   │   ├── services/     # Ijrochi xizmatlari
│   │   └── profile/
│   ├── admin/            # Admin panel sahifalari
│   ├── dashboard/        # Customer / Tasker kabinetlari
│   ├── orders/           # Buyurtma yaratish va tafsilotlari
│   ├── taskers/          # Ijrochi profillari
│   └── ...
├── components/
│   ├── ui/               # Button, Input, Card, Badge, Avatar, Stars
│   ├── layout/           # Header, Footer, til almashtirgich
│   ├── orders/           # Takliflar, chat, sharh, status oqimi
│   ├── dashboard/        # Kabinet komponentlari
│   └── admin/            # Admin jadvallar va amallar
├── lib/
│   ├── supabase/         # Browser / Server / Middleware klientlari
│   ├── i18n/             # UZ/RU lug'atlar va provider
│   ├── data.ts           # Server tomonidagi so'rovlar
│   ├── validation.ts     # Zod sxemalari (client + server uchun umumiy)
│   └── api.ts            # requireUser / requireAdmin / parseBody
└── types/database.ts

supabase/
├── migrations/           # Sxema, funksiyalar, RLS, storage
├── seed.sql              # Xizmat kategoriyalari (production uchun ham)
├── seed-demo.sql         # Demo foydalanuvchi, xizmat va buyurtmalar
└── tests/mvp_flow.sql    # Uchdan-uchgacha test

scripts/
├── seed-demo.sh          # npm run db:demo
└── test-db.sh            # npm run test:db
```

---

## Ma'lumotlar bazasi

`users`, `taskers`, `categories`, `services`, `orders`, `offers`, `messages`,
`reviews`, `payments`, `platform_settings`.

Sxemadagi muhim jihatlar:

- **Avtomatik profil.** `auth.users` ga yozuv qo'shilganda `handle_new_user()` trigger'i
  `public.users` (va `tasker` roli uchun `public.taskers`) yozuvini yaratadi.
- **Avtomatik reyting.** Sharh qo'shilganda/o'zgarganda `recalculate_tasker_rating()`
  ijrochining `rating` va `reviews_count` maydonlarini qayta hisoblaydi va buyurtmani
  `reviewed` holatiga o'tkazadi.
- **Atomik tanlov.** `accept_offer()` bitta tranzaksiyada tanlangan taklifni `accepted`,
  qolganlarini `rejected` qiladi va buyurtmaga ijrochini biriktiradi.
- **Komissiya.** `platform_settings.commission_percent` (boshlang'ich qiymat 10%)
  admin panelida o'zgartiriladi va `payments` yozuvida qo'llanadi.
- **Ikki tilli kontent.** `name_uz/name_ru`, `title_uz/title_ru`,
  `description_uz/description_ru`, `profession_uz/profession_ru`.

### Komissiya misoli (10%)

| | |
|---|---|
| Buyurtma | 300 000 so'm |
| Platforma | 30 000 so'm |
| Ijrochi | 270 000 so'm |

---

## Xavfsizlik

| Talab | Qanday bajarilgan |
|---|---|
| Role-based access control | `users.role` + `is_admin()` yordamchi funksiyasi |
| Admin endpointlarni himoyalash | `/api/admin/*` da `requireAdmin()`, `/admin` layout'ida server tekshiruvi |
| Server-side validation | Barcha yozuv amallari Zod sxemalari orqali Route Handler'larda tekshiriladi |
| RLS orqali kirishni cheklash | Barcha 10 jadvalda RLS yoqilgan, har bir rol uchun alohida siyosatlar |
| Takroriy review'ning oldini olish | `reviews.order_id` da UNIQUE + RLS siyosatida buyurtma egaligi tekshiruvi |
| Unauthorized access | Chat va to'lovlar faqat buyurtma ishtirokchilariga (`is_order_participant()`) |
| Foydalanuvchi o'zini ADMIN qila olmasligi | `handle_new_user()` metadata'dagi rolni `customer`/`tasker` bilan cheklaydi; `protect_user_privileges()` trigger'i `role`, `rating`, `is_blocked` o'zgarishini qaytaradi |
| Ijrochi o'zini Verified qila olmasligi | `protect_tasker_fields()` trigger'i `verified` va statistikani himoyalaydi |
| File upload limitlari | Storage buketlarida hajm (avatar 2 MB, buyurtma rasmi 5 MB) va MIME cheklovi; clientda ham tekshiriladi |
| Email verification | Supabase Auth `enable_confirmations` (productionda yoqiladi) |

Himoya ikki qatlamli: **Route Handler** (autentifikatsiya + validatsiya) va **RLS**
(bazadagi oxirgi to'siq). Har ikkalasi ham `supabase/tests/mvp_flow.sql` da sinaladi.

> `protect_user_privileges()` va `protect_tasker_fields()` ataylab `SECURITY INVOKER`
> qilib yozilgan: shunda `current_user` haqiqiy chaqiruvchini ko'rsatadi va cheklov
> faqat to'g'ridan-to'g'ri client so'roviga tegadi, tizim funksiyalariga (reyting
> hisobi, status o'tishi) to'sqinlik qilmaydi.

---

## Ikki tilli interfeys

- Tillar: **O‘zbekcha** (asosiy) va **Русский**.
- Almashtirish header'dagi `UZ | RU` tugmasi orqali, istalgan vaqtda.
- Tanlangan til `localStorage` da saqlanadi va cookie orqali serverga ham yetkaziladi —
  shuning uchun sahifa **to'g'ri tilda server-render** bo'ladi (`<html lang>` ham mos keladi).
- Tarjimalar: `src/lib/i18n/dictionaries.ts` (menyu, formalar, validation xabarlari,
  notifications, dashboardlar, admin panel).
- Kontent lokalizatsiyasi baza darajasida: `name_uz/name_ru`, `title_uz/title_ru`, ...

Yangi kalit qo'shish: `dictionaries.ts` dagi ikkala tilga ham qo'shing va
`t("bo'lim.kalit")` orqali ishlating — tip darajasida `uz` tuzilmasi etalon hisoblanadi.

---

## Testlar

```bash
npm run typecheck     # TypeScript
npm run lint          # ESLint
npm run build         # Production build
npm run test:db       # Baza: migratsiyalar + seed + MVP siklining to'liq testi
```

`npm run test:db` toza bazada 29 ta tekshiruvni bajaradi — ro'yxatdan o'tishdan
sharh qoldirishgacha bo'lgan butun sikl, RLS chegaralari va privilegiya oshirishga
qarshi himoya. Supabase kerak emas: oddiy PostgreSQL 15+ yetarli
(`supabase/tests/00_stub_supabase.sql` Supabase'ga xos obyektlarni taqlid qiladi).

```bash
# Masalan lokal PostgreSQL bilan:
PGHOST=/var/run/postgresql PGUSER=postgres npm run test:db
```

---

## Deploy

**Vercel:**

1. Repozitoriyni Vercel'ga ulang.
2. Environment Variables: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
   `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SITE_URL`.
3. Supabase → Authentication → URL Configuration da `Site URL` va
   `Redirect URLs` (`https://<domen>/auth/callback`) ni ko'rsating.
4. Productionda email tasdiqlashni yoqing (`supabase/config.toml` → `enable_confirmations = true`).

---

## Keyingi bosqichlar

MVP ataylab quyidagilarsiz qurilgan — ular keyingi bosqichlarga chiqarilgan:
real online to'lov integratsiyalari, jonli GPS tracking, push notifications,
advanced verification, AI matching/pricing, wallet, subscription, promo kodlar,
loyalty, Telegram bot, native ilovalar, murakkab dispute avtomatizatsiyasi.

| Bosqich | Maqsad | Asosiy funksiyalar | Prioritet |
|---|---|---|---|
| **1. MVP** ✅ | Marketplace siklini ishga tushirish | Auth, services, orders, offers, chat, reviews, admin, UZ/RU | KRITIK |
| 2. Marketplace+ | Ishonch va tranzaksiyani kuchaytirish | Click/Payme/Uzum, maps, notifications, verification, favorites | YUQORI |
| 3. Growth | O‘sish va kengayish | Promo, referral, wallet, loyalty, multi-city, B2B | O‘RTA |
| 4. AI | Aqlli tavsiya va pricing | Matching, pricing, recommendations | KEYINGI |
| 5. Mobile | Native mobile experience | Android, iOS, GPS, push, chat, payment | KEYINGI |
| 6. Scale | Katta ekotizim | API, corporate, partners, insurance, franchise | UZOQ MUDDATLI |

Sxema keyingi bosqichlarni hisobga olib tuzilgan: `orders` da `latitude`/`longitude`
(2-bosqich xaritalari uchun), `payments` da `payment_method` va `status`
(to'lov integratsiyalari uchun), `platform_settings` esa kengaytiriladigan
kalit-qiymat jadvali.

---

## Yakuniy mahsulot prinsipi

MVPning asosiy vazifasi — foydalanuvchini **“Menga yordam kerak”** nuqtasidan
**“Muammo hal qilindi”** nuqtasiga imkon qadar kam qadam bilan olib borish.
