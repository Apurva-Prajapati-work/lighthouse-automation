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

## Audit a single URL

Run a Lighthouse audit against one URL (requires network access):

```bash
npm run audit:url -- https://example.com
```

Or set a default test URL in `.env`:

```env
AUDIT_TEST_URL=https://example.com
```

Reports are written to `reports/manual-<timestamp>/` as paired `.html` and `.json` files.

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
| `CDP_PORT` | `9222` | Chrome DevTools Protocol port for Lighthouse |
| `AUDIT_TEST_URL` | — | Default URL for `npm run audit:url` when no CLI argument is passed |

Copy `.env.example` to `.env` and adjust as needed.

If Lighthouse fails to connect over CDP, re-run `npx playwright install chromium` to align the Playwright Chromium build with your environment.

## Architecture

Class-based services wired through `ServiceFactory` (composition root). Scripts and routes delegate to the factory — no business logic in entrypoints.

```text
scripts/verify-browser.ts  ──┐
scripts/audit-url.ts       ──┼──> ServiceFactory
server.ts                  ──┘         │
                                       ├── BrowserManager      (Singleton)
                                       ├── LighthouseAuditor   (DI)
                                       └── ReportWriter        (SRP)
```

| Pattern | Used in |
|---------|---------|
| **Singleton** | One `BrowserManager` per `ServiceFactory` instance |
| **Dependency Injection** | `LighthouseAuditor` receives `IBrowserManager` via constructor |
| **Factory** | `ServiceFactory` wires all services |
| **SRP** | `ReportWriter`, `LighthouseResultMapper` — single responsibility each |

**Convention (Phases 4+):** All new services must be classes. Extend `ServiceFactory` — do not add free-function service modules.

## Project structure

```text
src/
  app.ts              Express application
  server.ts           Server entry point
  config/             Environment configuration
  core/interfaces/    Service contracts (IBrowserManager, IReportWriter)
  factories/          ServiceFactory — composition root
  routes/             HTTP route handlers
  services/           Class-based domain services
  scripts/            Thin CLI entrypoints
  types/              TypeScript types
  utils/              Pure utility functions
reports/              Generated audit reports (gitignored)
```

## Current status

**Phase 3.5** — Class refactor and design patterns (ServiceFactory, BrowserManager, LighthouseAuditor)
