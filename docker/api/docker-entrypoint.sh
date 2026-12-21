#!/bin/sh
set -eu

PRISMA="/app/node_modules/.bin/prisma"
SCHEMA="prisma/schema.prisma"
attempt=1

until "$PRISMA" migrate deploy --schema "$SCHEMA"; do
  if [ "$attempt" -ge 30 ]; then
    echo "Database migration failed after 30 attempts." >&2
    exit 1
  fi
  echo "Database is not ready; retrying migration in 2 seconds ($attempt/30)..."
  attempt=$((attempt + 1))
  sleep 2
done

if [ "${RUN_DB_SEED:-false}" = "true" ]; then
  echo "RUN_DB_SEED=true: applying idempotent demo seed..."
  "$PRISMA" db seed --schema "$SCHEMA"
fi

exec "$@"
