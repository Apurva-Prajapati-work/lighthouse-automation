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

## Parse a sitemap

Discover page URLs from a sitemap XML (including nested indexes):

```bash
npm run parse:sitemap -- https://example.com/sitemap.xml
```

Or set a default sitemap URL in `.env`:

```env
SITEMAP_URL=https://example.com/sitemap.xml
```

Optional flags:

```bash
npm run parse:sitemap -- https://example.com/sitemap.xml --max-pages=5
npm run parse:sitemap -- https://example.com/sitemap.xml --include=/blog/*
npm run parse:sitemap -- https://example.com/sitemap.xml --exclude=*.pdf
```

The CLI prints the URL count and the first 10 URLs. `MAX_PAGES` (default `100`) caps total URLs and logs a warning when truncated.

## Run a multi-URL audit

Audit pages from a sitemap (sequential, one page at a time):

```bash
npm run audit -- --sitemap=https://example.com/sitemap.xml
```

Or pass an explicit URL list:

```bash
npm run audit -- --urls=https://example.com,https://example.com/about
```

Optional flags (sitemap mode):

```bash
npm run audit -- --sitemap=https://example.com/sitemap.xml --max-pages=5
npm run audit -- --sitemap=https://example.com/sitemap.xml --include=/blog/*
npm run audit -- --sitemap=https://example.com/sitemap.xml --exclude=*.pdf
```

If `--sitemap` is omitted, `SITEMAP_URL` from `.env` is used when `--urls` is also omitted.

Each run writes to `reports/run-<YYYYMMDD-HHmmss>/`:

- `meta.json` — written at start (`status: running`)
- paired `.html` / `.json` reports per successful page
- `summary.json` — aggregate scores, pages, and failures

Failed page audits are recorded and the run continues. Use `MAX_PAGES` / `--max-pages` to keep test runs short.

## Tests

```bash
npm test
```

Fixture-based tests cover urlset parsing, nested sitemap indexes, deduplication, and filtering.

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
| `SITEMAP_URL` | — | Default sitemap URL for `npm run parse:sitemap` / `npm run audit` when no CLI argument / `--sitemap` is passed |
| `SITEMAP_FETCH_TIMEOUT_MS` | `30000` | HTTP timeout when fetching sitemap XML |
| `MAX_PAGES` | `100` | Maximum page URLs to return from sitemap discovery |

Copy `.env.example` to `.env` and adjust as needed.

If Lighthouse fails to connect over CDP, re-run `npx playwright install chromium` to align the Playwright Chromium build with your environment.

## Architecture

Class-based services wired through `ServiceFactory` (composition root). Scripts and routes delegate to the factory — no business logic in entrypoints.

```text
scripts/verify-browser.ts  ──┐
scripts/audit-url.ts       ──┤
scripts/parse-sitemap.ts   ──┤
scripts/run-audit.ts       ──┼──> ServiceFactory
server.ts                  ──┘         │
                                       ├── BrowserManager              (Singleton)
                                       ├── LighthouseAuditor           (DI)
                                       ├── ReportWriter                (SRP)
                                       ├── SitemapService              (Facade)
                                       │     ├── SitemapFetcher
                                       │     ├── SitemapParser
                                       │     └── UrlFilterStrategy     (Strategy)
                                       └── AuditOrchestrator           (Facade)
                                             ├── SummaryBuilder
                                             └── FileSystemAuditRunRepository (Repository)
```

| Pattern | Used in |
|---------|---------|
| **Singleton** | One `BrowserManager` per `ServiceFactory` instance |
| **Dependency Injection** | `LighthouseAuditor` receives `IBrowserManager` via constructor |
| **Factory** | `ServiceFactory` wires all services |
| **SRP** | `ReportWriter`, `LighthouseResultMapper`, `SitemapFetcher`, `SitemapParser`, `SummaryBuilder` |
| **Facade** | `SitemapService` coordinates fetch/parse/filter; `AuditOrchestrator` coordinates multi-URL audits |
| **Strategy** | `GlobUrlFilter`, `MaxPagesFilter` implement `UrlFilterStrategy` |
| **Repository** | `FileSystemAuditRunRepository` persists `meta.json` / `summary.json` |

**Convention (Phases 4+):** All new services must be classes. Extend `ServiceFactory` — do not add free-function service modules.

## Project structure

```text
src/
  app.ts              Express application
  server.ts           Server entry point
  config/             Environment configuration
  core/interfaces/    Service contracts (IBrowserManager, IReportWriter, ISitemapFetcher, IAuditRunRepository)
  factories/          ServiceFactory — composition root
  repositories/       Persistence adapters (FileSystemAuditRunRepository)
  routes/             HTTP route handlers
  services/           Class-based domain services
  scripts/            Thin CLI entrypoints
  types/              TypeScript types
  utils/              Pure utility functions
reports/              Generated audit reports (gitignored)
tests/                Fixture-based tests
```

## Current status

**Phase 5** — Audit pipeline and report storage (`AuditOrchestrator`, `npm run audit`)
