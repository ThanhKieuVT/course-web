#!/usr/bin/env bash
# Chạy schema.sql + kiểm tra phân quyền trên một Postgres tạm (không cần tài khoản Supabase).
# Cần Postgres cài sẵn (brew install postgresql). Dữ liệu tạm bị xoá khi chạy xong.
set -euo pipefail
export LC_ALL=C   # macOS: postgres cần locale hợp lệ
HERE="$(cd "$(dirname "$0")" && pwd)"
TMP="$(mktemp -d /tmp/pgtest.XXXX)"   # đường dẫn ngắn: socket Unix giới hạn độ dài
PORT="${PGTEST_PORT:-54329}"
cleanup() { pg_ctl -D "$TMP/data" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$TMP"; }
trap cleanup EXIT
initdb -D "$TMP/data" -U postgres -A trust --no-locale -E UTF8 >/dev/null
pg_ctl -D "$TMP/data" -o "-p $PORT -k $TMP -c listen_addresses=''" -l "$TMP/log" -w start >/dev/null
PSQL=(psql -h "$TMP" -p "$PORT" -U postgres -d postgres -v ON_ERROR_STOP=1 -q)
"${PSQL[@]}" -f "$HERE/auth_stub.sql"
PGOPTIONS="-c client_min_messages=warning" "${PSQL[@]}" -f "$HERE/../schema.sql"
PGOPTIONS="-c client_min_messages=warning" "${PSQL[@]}" -f "$HERE/../schema.sql"   # chạy lại lần hai: phải không lỗi
for f in test_policies.sql test_exams.sql; do
  "${PSQL[@]}" -tA -f "$HERE/$f" 2>&1 | grep -E "ok:|FAIL|ERROR|ĐẠT" | sed 's/^psql:[^ ]* NOTICE:  /  /'
done
