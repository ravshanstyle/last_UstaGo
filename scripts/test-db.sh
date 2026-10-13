#!/usr/bin/env bash
#
# UstaGO — ma'lumotlar bazasi testlari.
#
# Migratsiyalar + seed + MVP siklining uchdan-uchgacha testini toza bazada
# ishga tushiradi. Supabase kerak emas: oddiy PostgreSQL 15+ yetarli
# (Supabase'ga xos auth/storage obyektlari supabase/tests/00_stub_supabase.sql
# ichida taqlid qilinadi).
#
# Foydalanish:
#   scripts/test-db.sh                       # lokal socket, ustago_test bazasi
#   PGHOST=... PGUSER=... scripts/test-db.sh
#   TEST_DB=my_db scripts/test-db.sh
#
set -euo pipefail

cd "$(dirname "$0")/.."

TEST_DB="${TEST_DB:-ustago_test}"

echo "==> '$TEST_DB' bazasi qayta yaratilmoqda"
dropdb --if-exists "$TEST_DB"
createdb "$TEST_DB"

psql -q -d "$TEST_DB" -v ON_ERROR_STOP=1 \
  -c "create extension if not exists pgcrypto; create extension if not exists unaccent;"

echo "==> Supabase muhiti taqlidi"
psql -q -d "$TEST_DB" -v ON_ERROR_STOP=1 -f supabase/tests/00_stub_supabase.sql

echo "==> Migratsiyalar"
for migration in supabase/migrations/*.sql; do
  echo "    $(basename "$migration")"
  psql -q -d "$TEST_DB" -v ON_ERROR_STOP=1 -f "$migration"
done

echo "==> Seed (kategoriyalar)"
psql -q -d "$TEST_DB" -v ON_ERROR_STOP=1 -f supabase/seed.sql

echo "==> MVP sikli testlari"
psql -q -d "$TEST_DB" -v ON_ERROR_STOP=1 -f supabase/tests/mvp_flow.sql

echo
echo "==> Barcha testlar o'tdi ✓"
