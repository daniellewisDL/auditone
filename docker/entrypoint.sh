#!/bin/sh
set -e

echo "Applying database migrations..."
npx drizzle-kit migrate

echo "Starting auditOne..."
exec node server.js
