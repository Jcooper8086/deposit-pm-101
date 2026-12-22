# Deposit Product Management 101

A seven-day, bank-agnostic course to fluency in deposit product management, with an offline app that tracks progress on the learner's own device.

- **Days:** 1 customer and business, 2 economics, 3 pricing, 4 product design and compliance, 5 customer journey and everyday experience, 6 business deposits and treasury, 7 running the function.
- **Each day:** lessons, questions a deposit leader must answer, a knowledge check with explanations, a branching simulation, numbered sources.
- **App:** no accounts, no tracking. Progress is saved in the browser (export/import a backup file). Works offline after the first visit, installs as an app, and offers a single-file download.
- **Questions:** every lesson has an "Ask any questions" box under its checkbox. Questions and answers show inline and collect in the Questions tab (filters, copy-all, synthesis prompt, course feedback). They sync, and a progress reset keeps them.
- **Claude connector (optional):** `src/mcp.mjs` is a remote MCP server at `/mcp/<sync code>`. Add it in Claude as a custom connector (no sign-in) and Claude, on the learner's own plan, can read lessons (`list_course`, `get_lesson`, `search_course`), list saved questions, and write answers back (`answer_question`, `save_question`). It never changes progress or scores.
- **Optional sync:** Settings, Create a sync code, then enter that code on other devices. Progress, scores and notes are stored in Cloudflare KV under a SHA-256 hash of the code and merged item by item (newest change wins, quiz best scores never drop, a reset clears every synced device). Changes made offline queue and upload on reconnect. Private practice modules are never synced. The Worker (`src/worker.js`) only answers `/api/sync/*`; merge rules are in `src/merge.mjs` and shared with the browser.

## Edit and rebuild
1. Edit `content/day*.md` (the source of truth).
2. `python3 -I tools/build_app.py . /tmp/build` (validates every question, simulation and citation; fails on errors).
3. Copy `/tmp/build/public/*` to `public/`, commit and push. Cloudflare redeploys from `main`.

## Deploy
Cloudflare Workers with static assets (`wrangler.jsonc` serves `./public` and runs `src/worker.js` for `/api/*`). Connect this repo in the Cloudflare dashboard under Workers & Pages, Create, Import a repository. No build command is needed. The `SYNC` KV namespace is created automatically on first deploy; if it is not, create a KV namespace and bind it to the Worker as `SYNC`.

Content as of December 22, 2026 (Curinos deposit research through the December 9, 2026 webinar added). Regulations and market data change; check the cited sources before relying on time-sensitive items.

## Your links (home page buttons)
Settings > Your links adds up to six buttons at the top of the home page (Name | https://link, one per line). They are stored in the learner's own progress and sync with the sync code; they are never part of the public build. A setup link of the form `#/links/<base64url JSON [{"t":"Name","u":"https://..."}]>` saves them in one tap and returns to the home page.
