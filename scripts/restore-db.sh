#!/bin/sh
set -eu

: "${RESTORE_FILE:?Set RESTORE_FILE to an explicit .sql.gz backup path}"
: "${RESTORE_DATABASE:?Set RESTORE_DATABASE to a new empty verification database}"
: "${RESTORE_CONFIRM:?Set RESTORE_CONFIRM=RESTORE-INTO-NEW-DATABASE}"
: "${DB_HOST:?Set DB_HOST}"
: "${DB_PORT:=3306}"
: "${DB_USER:?Set DB_USER}"
: "${DB_PASSWORD:?Set DB_PASSWORD}"

[ "$RESTORE_CONFIRM" = "RESTORE-INTO-NEW-DATABASE" ] || { echo "Confirmation mismatch" >&2; exit 1; }
[ -f "$RESTORE_FILE" ] || { echo "Backup not found: $RESTORE_FILE" >&2; exit 1; }
case "$RESTORE_DATABASE" in
  karma_restore_*) ;;
  *) echo "RESTORE_DATABASE must use the dedicated karma_restore_ prefix" >&2; exit 1 ;;
esac
case "$RESTORE_DATABASE" in
  *[!A-Za-z0-9_]*) echo "RESTORE_DATABASE may contain only letters, digits and underscore" >&2; exit 1 ;;
esac
[ "${#RESTORE_DATABASE}" -le 64 ] || { echo "RESTORE_DATABASE is too long" >&2; exit 1; }
[ "$RESTORE_DATABASE" != "${DB_NAME:-}" ] || { echo "Refusing the source database as restore target" >&2; exit 1; }

checksum_file="$RESTORE_FILE.sha256"
[ -f "$checksum_file" ] || { echo "Missing checksum: $checksum_file" >&2; exit 1; }
restore_name=$(basename -- "$RESTORE_FILE")
# Bind the checksum to this exact archive, not another path named by a sidecar.
IFS=' ' read -r expected_hash checksum_name < "$checksum_file"
case "$expected_hash" in *[!a-f0-9]*|'') echo "Invalid backup checksum" >&2; exit 1 ;; esac
[ "${#expected_hash}" -eq 64 ] && [ "$checksum_name" = "$restore_name" ] || { echo "Checksum does not name this backup" >&2; exit 1; }
if command -v sha256sum >/dev/null 2>&1; then
  actual_line=$(sha256sum "$RESTORE_FILE")
else
  actual_line=$(shasum -a 256 "$RESTORE_FILE")
fi
actual_hash=${actual_line%% *}
[ "$actual_hash" = "$expected_hash" ] || { echo "Backup checksum mismatch" >&2; exit 1; }

umask 077
restore_work=$(mktemp -d "${TMPDIR:-/tmp}/karma-restore.XXXXXX")
trap 'rm -rf "$restore_work"' 0
trap 'exit 130' INT
trap 'exit 143' TERM HUP
# Fully validate and decompress BEFORE creating a database. No producer pipeline
# can be masked by a successful mysql process reading partial input.
gzip -t "$RESTORE_FILE"
gzip -d -c "$RESTORE_FILE" > "$restore_work/restore.sql"
[ -s "$restore_work/restore.sql" ] || { echo "Decompressed backup is empty" >&2; exit 1; }

# CREATE (without IF NOT EXISTS) is the race-safe no-overwrite gate. Even an
# existing empty database is refused. Never automatically drop a failed restore.
MYSQL_PWD="$DB_PASSWORD" mysql --host="$DB_HOST" --port="$DB_PORT" --user="$DB_USER" \
  --execute="CREATE DATABASE \`$RESTORE_DATABASE\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
if ! MYSQL_PWD="$DB_PASSWORD" mysql \
  --host="$DB_HOST" --port="$DB_PORT" --user="$DB_USER" "$RESTORE_DATABASE" < "$restore_work/restore.sql"; then
  echo "Restore failed; the newly created verification database is retained for inspection" >&2
  exit 1
fi

echo "Restored into NEW verification database: $RESTORE_DATABASE"
