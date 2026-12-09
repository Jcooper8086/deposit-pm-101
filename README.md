# Deposit Product Management 101

A seven-day, bank-agnostic course to fluency in deposit product management, with an offline app that tracks progress on the learner's own device.

- **Days:** 1 customer and business, 2 economics, 3 pricing, 4 product design and compliance, 5 customer journey and everyday experience, 6 business deposits and treasury, 7 running the function.
- **Each day:** lessons, questions a deposit leader must answer, a knowledge check with explanations, a branching simulation, numbered sources.
- **App:** no accounts, no tracking, no server. Progress stays in the browser (export/import a backup file). Works offline after the first visit, installs as an app, and offers a single-file download.

## Edit and rebuild
1. Edit `content/day*.md` (the source of truth).
2. `python3 -I tools/build_app.py . /tmp/build` (validates every question, simulation and citation; fails on errors).
3. Copy `/tmp/build/public/*` to `public/`, commit and push. Cloudflare redeploys from `main`.

## Deploy
Cloudflare Workers static assets (`wrangler.jsonc` serves `./public`). Connect this repo in the Cloudflare dashboard under Workers & Pages, Create, Import a repository. No build command is needed.

Content as of December 9, 2026. Regulations and market data change; check the cited sources before relying on time-sensitive items.
