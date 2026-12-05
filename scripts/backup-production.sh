#!/bin/sh
set -eu

: "${BACKUP_DIR:?Set BACKUP_DIR to a dedicated absolute backup directory}"
: "${DB_HOST:?Set DB_HOST}"
: "${DB_PORT:=3306}"
: "${DB_NAME:?Set DB_NAME}"
: "${DB_USER:?Set DB_USER}"
: "${DB_PASSWORD:?Set DB_PASSWORD}"

case "$BACKUP_DIR" in
  /*) ;;
  *) echo "BACKUP_DIR must be absolute" >&2; exit 1 ;;
esac
case "$BACKUP_DIR" in
  /|/Users|/home|/root) echo "Refusing broad BACKUP_DIR" >&2; exit 1 ;;
esac

umask 077
mkdir -p "$BACKUP_DIR"
# Every producer must finish successfully before its output can be published.
# POSIX sh reports only the last pipeline command, so do not pipe mysqldump.
backup_work=$(mktemp -d "$BACKUP_DIR/.vedic-backup.XXXXXX")
trap 'rm -rf "$backup_work"' 0
trap 'exit 130' INT
trap 'exit 143' TERM HUP
stamp=$(date -u +%Y%m%dT%H%M%SZ)
target="$BACKUP_DIR/vedic-mysql-$stamp-${backup_work##*.}.sql.gz"
MYSQL_PWD="$DB_PASSWORD" mysqldump \
  --host="$DB_HOST" --port="$DB_PORT" --user="$DB_USER" \
  --single-transaction --quick --routines --triggers --set-gtid-purged=OFF \
  "$DB_NAME" > "$backup_work/dump.sql"
[ -s "$backup_work/dump.sql" ] || { echo "Database dump is empty; backup not published" >&2; exit 1; }
gzip -9 -c "$backup_work/dump.sql" > "$backup_work/archive.sql.gz"
gzip -t "$backup_work/archive.sql.gz"
# Same-directory hard link publishes without replacing any existing backup.
ln "$backup_work/archive.sql.gz" "$target"
if command -v sha256sum >/dev/null 2>&1; then
  (cd "$BACKUP_DIR" && sha256sum "$(basename "$target")" > "$backup_work/checksum")
else
  (cd "$BACKUP_DIR" && shasum -a 256 "$(basename "$target")" > "$backup_work/checksum")
fi
ln "$backup_work/checksum" "$target.sha256"

if [ -n "${BACKUP_S3_URI:-}" ]; then
  command -v aws >/dev/null 2>&1 || { echo "aws CLI is required for BACKUP_S3_URI" >&2; exit 1; }
  aws s3 cp "$target" "$BACKUP_S3_URI/"
  aws s3 cp "$target.sha256" "$BACKUP_S3_URI/"
fi

find "$BACKUP_DIR" -type f -name 'vedic-mysql-*.sql.gz*' -mtime "+${BACKUP_RETENTION_DAYS:-30}" -delete
echo "Backup created: $target"
