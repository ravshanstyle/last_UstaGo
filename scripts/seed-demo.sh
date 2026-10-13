#!/usr/bin/env bash
#
# UstaGO — demo ma'lumotlarni yuklash.
#
# 10 foydalanuvchi (1 admin, 3 buyurtmachi, 6 ijrochi), 15 xizmat,
# 15 buyurtma, takliflar, chat va sharhlarni qo'shadi.
# Skriptni bir necha marta ishga tushirish xavfsiz — yozuvlar takrorlanmaydi.
#
# !!! PRODUCTION BAZASIDA ISHLATMANG !!!
#
# Foydalanish:
#   scripts/seed-demo.sh                 # lokal supabase (127.0.0.1:54322)
#   DB_URL="postgresql://..." scripts/seed-demo.sh
#   SEED_DEMO_YES=1 scripts/seed-demo.sh # tasdiqlashsiz
#
set -euo pipefail

cd "$(dirname "$0")/.."

# Lokal `supabase start` bazasi standart manzili
DB_URL="${DB_URL:-postgresql://postgres:postgres@127.0.0.1:54322/postgres}"

echo "UstaGO — demo ma'lumotlar"
echo "Baza: ${DB_URL%%\?*}"
echo

if [ "${SEED_DEMO_YES:-0}" != "1" ]; then
  echo "DIQQAT: bu skript bazaga demo foydalanuvchi va buyurtmalar yozadi."
  echo "Production bazasida ishlatmang."
  read -r -p "Davom etilsinmi? [y/N] " answer
  case "$answer" in
    [yY] | [yY][eE][sS]) ;;
    *) echo "Bekor qilindi."; exit 1 ;;
  esac
fi

psql "$DB_URL" -v ON_ERROR_STOP=1 -q -f supabase/seed-demo.sql

cat <<'MSG'

==> Demo ma'lumotlar yuklandi ✓

Barcha hisoblarning paroli: UstaGO2024!

  admin@ustago.uz     — Admin panel
  aziz@ustago.uz      — Buyurtmachi (buyurtmalari bor)
  malika@ustago.uz    — Buyurtmachi (interfeysi ruscha)
  timur@ustago.uz     — Buyurtmachi
  bobur@ustago.uz     — Ijrochi: santexnik (verified)
  dilnoza@ustago.uz   — Ijrochi: tozalash (verified)
  jasur@ustago.uz     — Ijrochi: elektrik (verified)
  kamola@ustago.uz    — Ijrochi: mebel yig'ish (Samarqand)
  sardor@ustago.uz    — Ijrochi: kompyuter (verified)
  nodira@ustago.uz    — Ijrochi: kuryer
MSG
