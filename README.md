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

By default the audit uses the **mobile** Lighthouse profile. Pass `--devices` to also run desktop and/or tablet:

```bash
npm run audit:url -- https://example.com --devices=mobile,desktop,tablet
npm run audit:url -- https://example.com --device=desktop
```

Reports are written to `reports/manual-<timestamp>/` as paired `.html` and `.json` files named `{slug}-{device}` (for example `homepage-mobile.html`).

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

Audit pages from a sitemap (sequential, one page and device at a time):

```bash
npm run audit -- --sitemap=https://example.com/sitemap.xml
```

The default device is `mobile`. To audit every page on more than one profile:

```bash
npm run audit -- --sitemap=https://example.com/sitemap.xml --devices=mobile,desktop,tablet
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
npm run audit -- --sitemap=https://example.com/sitemap.xml --devices=desktop,tablet
```

If `--sitemap` is omitted, `SITEMAP_URL` from `.env` is used when `--urls` is also omitted.

Each run writes to `reports/run-<YYYYMMDD-HHmmss>/`:

- `meta.json` — written at start (`status: running`)
- paired `.html` / `.json` reports per successful page and device (`homepage-mobile.html`, `homepage-desktop.html`)
- `summary.json` — aggregate scores, per-device averages, pages, and failures

Failed page or device audits are recorded and the run continues. Use `MAX_PAGES` / `--max-pages` to keep test runs short. A three-device run takes about three times as long as a mobile-only run.

## Start an audit via API

With the server running (`npm run dev` or `npm start`):

```bash
curl -X POST http://localhost:3000/audit \
  -H "Content-Type: application/json" \
  -d '{"sitemap":"https://example.com/sitemap.xml","maxPages":5,"devices":["mobile","desktop","tablet"]}'
```

Returns immediately with a run id while the audit continues in the background:

```json
{
  "status": "running",
  "runId": "run-20260717-211900",
  "reportLocation": "/reports/run-20260717-211900"
}
```

Optional body fields: `maxPages`, `devices`, `filters.include`, `filters.exclude`. `devices` is an array of `mobile`, `desktop`, and/or `tablet`. If omitted, `AUDIT_DEVICES` is used (default `mobile`). Invalid or missing `sitemap`, or an unknown device name, returns `400`.

`meta.json` under `reports/<runId>/` starts as `running` and is updated to `completed`, `completed_with_errors`, or `failed` when the background job finishes.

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
| `AUDIT_DEVICES` | `mobile` | Comma-separated Lighthouse profiles: `mobile`, `desktop`, `tablet` |

Copy `.env.example` to `.env` and adjust as needed.

If Lighthouse fails to connect over CDP, re-run `npx playwright install chromium` to align the Playwright Chromium build with your environment.

## Architecture

Class-based services wired through `ServiceFactory` (composition root). Scripts and routes delegate to the factory — no business logic in entrypoints.

```text
scripts/verify-browser.ts  ──┐
scripts/audit-url.ts       ──┤
scripts/parse-sitemap.ts   ──┤
scripts/run-audit.ts       ──┤
server.ts / routes         ──┼──> ServiceFactory
                             │         │
                             │         ├── BrowserManager              (Singleton)
                             │         ├── LighthouseAuditor           (DI)
                             │         ├── ReportWriter                (SRP)
                             │         ├── SitemapService              (Facade)
                             │         ├── AuditOrchestrator           (Facade)
                             │         │     ├── SummaryBuilder
                             │         │     └── FileSystemAuditRunRepository
                             │         ├── RunRegistry
                             │         └── StartAuditCommand           (Command)
                             └── AuditController                       (thin HTTP)
```

| Pattern | Used in |
|---------|---------|
| **Singleton** | One `BrowserManager` per `ServiceFactory` instance |
| **Dependency Injection** | `LighthouseAuditor` receives `IBrowserManager` via constructor |
| **Factory** | `ServiceFactory` wires all services |
| **SRP** | `ReportWriter`, `LighthouseResultMapper`, `SitemapFetcher`, `SitemapParser`, `SummaryBuilder` |
| **Facade** | `SitemapService` coordinates fetch/parse/filter; `AuditOrchestrator` coordinates multi-URL audits |
| **Strategy** | `GlobUrlFilter`, `MaxPagesFilter` implement `UrlFilterStrategy`; `MobileProfile`, `DesktopProfile`, `TabletProfile` implement `IDeviceProfile` |
| **Repository** | `FileSystemAuditRunRepository` persists `meta.json` / `summary.json` |
| **Command** | `StartAuditCommand` starts async audit jobs from the API |

**Convention (Phases 4+):** All new services must be classes. Extend `ServiceFactory` — do not add free-function service modules.

## Project structure

```text
src/
  app.ts              Express application
  server.ts           Server entry point
  config/             Environment configuration
  core/interfaces/    Service contracts (IBrowserManager, IReportWriter, ISitemapFetcher, IAuditRunRepository)
  factories/          ServiceFactory — composition root
  controllers/        Thin Express handlers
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

**Phase 6 (in progress)** — Express API (`POST /audit` async start; Issues #12/#13 pending). Device profiles for mobile, desktop, and tablet are available via `--devices` / `AUDIT_DEVICES`.
