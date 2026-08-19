#!/bin/bash
set -e

export TS_NODE_TRANSPILE_ONLY=true
export TS_NODE_COMPILER_OPTIONS='{"module":"commonjs","moduleResolution":"node"}'

# Extract host and port from DATABASE_URL or environment variables
DB_HOST=${DB_HOST:-db}
DB_PORT=${DB_PORT:-3306}

echo "Waiting for MySQL database at $DB_HOST:$DB_PORT..."

while ! nc -z "$DB_HOST" "$DB_PORT"; do
  sleep 1
done

echo "Database is ready!"

echo "Running Prisma migrations..."
npx prisma migrate deploy

echo "Seeding initial database data..."
npx prisma db seed || echo "Seed completed or skipped"

echo "Starting backend server..."
exec node dist/index.js
