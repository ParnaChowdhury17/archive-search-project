#!/usr/bin/env bash
# Deploys this app to Vercel and prints a public link.
# Reads the Supabase settings from .env.local and passes them to Vercel
# as environment variables (the .env.local file itself is never uploaded).
set -euo pipefail
cd "$(dirname "$0")"

if [ ! -f .env.local ]; then
  echo "Missing .env.local (needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY)" >&2
  exit 1
fi
set -a; source .env.local; set +a
: "${NEXT_PUBLIC_SUPABASE_URL:?NEXT_PUBLIC_SUPABASE_URL is not set in .env.local}"
: "${SUPABASE_SERVICE_ROLE_KEY:?SUPABASE_SERVICE_ROLE_KEY is not set in .env.local}"

# First run: Vercel opens your browser to log in, then asks a few setup
# questions -- press Enter to accept each default.
npx --yes vercel@latest deploy --prod \
  --build-env NEXT_PUBLIC_SUPABASE_URL="$NEXT_PUBLIC_SUPABASE_URL" \
  --env NEXT_PUBLIC_SUPABASE_URL="$NEXT_PUBLIC_SUPABASE_URL" \
  --env SUPABASE_SERVICE_ROLE_KEY="$SUPABASE_SERVICE_ROLE_KEY"
