#!/usr/bin/env bash
# Applies the migrations to a scratch Postgres database and runs the SQL tests.
#   PGHOST=/tmp PGPORT=5499 PGUSER=postgres tests/sql/run.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
DB=rifq_test_$$
psql -q -c "create database $DB" >/dev/null
trap 'psql -q -c "drop database if exists $DB" >/dev/null' EXIT
run() { psql -q -v ON_ERROR_STOP=1 -d "$DB" -f "$1" >/dev/null; }
run tests/sql/supabase-stub.sql
for f in supabase/migrations/0001_init.sql supabase/migrations/0002_community_moderation.sql supabase/migrations/0003_garden.sql supabase/migrations/0004_hadith.sql supabase/migrations/0005_quiz.sql supabase/migrations/0006_noor.sql; do run "$f"; done
OUT=$(psql -q -v ON_ERROR_STOP=1 -d "$DB" -f tests/sql/garden.test.sql 2>&1) || { echo "$OUT" | grep -E "PASS|FAIL|ERROR"; exit 1; }
echo "$OUT" | grep -oE "(PASS|FAIL): .*"
for t in hadith quiz noor; do
  OUT=$(psql -q -v ON_ERROR_STOP=1 -d "$DB" -f tests/sql/$t.test.sql 2>&1) || { echo "$OUT" | grep -E "PASS|FAIL|ERROR"; exit 1; }
  echo "$OUT" | grep -oE "(PASS|FAIL): .*"
done
# Rollback must leave the earlier schema intact and re-apply cleanly.
run supabase/migrations/0006_noor.down.sql
run supabase/migrations/0006_noor.sql
run supabase/migrations/0006_noor.down.sql
run supabase/migrations/0005_quiz.down.sql
run supabase/migrations/0005_quiz.sql
run supabase/migrations/0005_quiz.down.sql
run supabase/migrations/0004_hadith.down.sql
run supabase/migrations/0004_hadith.sql
run supabase/migrations/0004_hadith.down.sql
run supabase/migrations/0003_garden.down.sql
run supabase/migrations/0003_garden.sql
run supabase/migrations/0004_hadith.sql
run supabase/migrations/0005_quiz.sql
run supabase/migrations/0006_noor.sql
echo "PASS: down migration and re-apply"
