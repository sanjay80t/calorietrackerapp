# Deploying to Vercel

Nothing has been deployed. These steps need your accounts, so they are yours to run.
Command names change; if one fails, check `turso --help` or `vercel --help`.

## Before you start

- Accounts at vercel.com and turso.tech
- The Vercel CLI (`npm i -g vercel`) and the Turso CLI. On Windows the Turso CLI needs WSL.
- A long, unique `APP_PASSWORD`. It is the only thing between the internet and your log.
- A Gemini key with a spending limit. The paid tier keeps your data out of model training.

## 1. Create the database

To start empty:

    turso db create caloried

To bring your current log, stop the app, then make a WAL-mode copy (the original is left alone):

    node -e "const {DatabaseSync}=require('node:sqlite'); require('node:fs').copyFileSync('data/calories.db','data/upload.db'); new DatabaseSync('data/upload.db').exec('PRAGMA journal_mode=WAL; PRAGMA wal_checkpoint(TRUNCATE)')"
    turso db create caloried --from-file data/upload.db

Then get the address and a token:

    turso db show caloried --url
    turso db tokens create caloried

## 2. Deploy

    vercel link
    vercel env add APP_PASSWORD production
    vercel env add TURSO_DATABASE_URL production
    vercel env add TURSO_AUTH_TOKEN production
    vercel env add GEMINI_API_KEY production
    vercel --prod

Choose Node.js 24.x in the project settings. `.vercelignore` keeps `.env` and `data/` off Vercel.

## 3. Check it

1. The address opens the sign-in page. A 503 means `APP_PASSWORD` is missing.
2. Sign in, add a food, reload. It should still be there.
3. Try Describe and Photo, and on your phone try the camera and a barcode.

## Limits to know

- Photos are capped at 4 MB after the browser shrinks them (Vercel refuses over 4.5 MB).
  An iPhone HEIC photo that the browser cannot shrink may be too large.
- One password, one shared log. This is not multi-user.
- Changing `APP_PASSWORD` signs everyone out.
- The hosted database connection has not been tested: no account was available.
