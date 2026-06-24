# Lighthouse Automation

Automated Lighthouse auditing platform that discovers pages from a sitemap, runs audits with Playwright-managed Chromium, and generates HTML/JSON reports with aggregate summaries.

See [PHASES.md](./PHASES.md) for the incremental delivery plan.

## Prerequisites

- Node.js 18 or later
- npm

## Install

```bash
npm install
cp .env.example .env
npx playwright install chromium
```

The `playwright install` step downloads Playwright's Chromium build (one-time). This is separate from a system Chrome install.

## Verify Playwright

```bash
npm run verify:browser
```

Expected output includes a successful Chromium launch message and exits with code `0`.

## Development

Start the dev server with hot reload:

```bash
npm run dev
```

The server listens on `PORT` from your environment (default `3000`).

## Build

Compile TypeScript to `dist/`:

```bash
npm run build
```

## Production

```bash
npm run build
npm start
```

## Health check

With the server running:

```bash
curl http://localhost:3000/health
```

Expected response:

```json
{ "status": "ok" }
```

## Lint

```bash
npm run lint
```

## Environment variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3000` | HTTP server port |
| `REPORTS_DIR` | `./reports` | Directory for Lighthouse reports (created at startup if missing) |
| `LOG_LEVEL` | `info` | Log level: `debug`, `info`, `warn`, `error` |
| `HEADLESS` | `true` | Run Chromium headless (`false` for headed debugging) |

Copy `.env.example` to `.env` and adjust as needed.

## Project structure

```text
src/
  app.ts              Express application
  server.ts           Server entry point
  config/             Environment configuration
  routes/             HTTP route handlers
  services/           Business logic (browser, lighthouse, audit)
  types/              TypeScript types
  utils/              Shared utilities
reports/              Generated audit reports (gitignored)
```

## Current status

**Phase 2** — Playwright browser manager and verify CLI
