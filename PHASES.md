# Lighthouse Automation — Delivery Phases

Incremental build plan for the Lighthouse auditing platform. Each phase maps to one focused PR and one or more GitHub issues. Complete phases in order; do not start Phase N+1 until Phase N is merged.

---

## Table of Contents

- [Architecture](#architecture)
- [Conventions](#conventions)
- [Issue Map](#issue-map)
- [Definition of Done](#definition-of-done)
- [Workflow](#workflow)
- [Phase 1 — Project Setup](#phase-1--project-setup)
- [Phase 2 — Playwright Setup](#phase-2--playwright-setup)
- [Phase 3 — Lighthouse Setup](#phase-3--lighthouse-setup)
- [Phase 3.5 — Class Refactor and Design Patterns](#phase-35--class-refactor-and-design-patterns)
- [Phase 4 — Sitemap Fetch and Parse](#phase-4--sitemap-fetch-and-parse)
- [Phase 5 — Audit Pipeline and Report Storage](#phase-5--audit-pipeline-and-report-storage)
- [Phase 6 — Express API](#phase-6--express-api)
- [Phase 7 — Resilience and Performance](#phase-7--resilience-and-performance)
- [Phase 8 — CI/CD Integration](#phase-8--cicd-integration)
- [Future Phases (9+)](#future-phases-9)

---

## Architecture

```mermaid
flowchart LR
  P1[Phase1_ProjectSetup] --> P2[Phase2_Playwright]
  P2 --> P3[Phase3_Lighthouse]
  P3 --> P35[Phase3_5_ClassRefactor]
  P35 --> P4[Phase4_Sitemap]
  P4 --> P5[Phase5_Pipeline]
  P5 --> P6[Phase6_ExpressAPI]
  P6 --> P7[Phase7_Resilience]
  P7 --> P8[Phase8_CICD]
```

### End-state data flow (after Phase 8)

```mermaid
flowchart TD
  client[Client_or_CI] -->|POST_audit| express[Express_API]
  express --> sitemap[Sitemap_Service]
  sitemap --> urls[URL_List]
  urls --> orchestrator[Audit_Orchestrator]
  orchestrator --> browser[Playwright_Browser]
  browser --> lighthouse[Lighthouse_Runner]
  lighthouse --> reports[reports_runId]
  orchestrator --> summary[summary.json]
  client -->|GET_audit_runId| express
  express --> summary
```

### Tech stack

| Layer | Technology |
|-------|------------|
| Runtime | Node.js |
| Language | TypeScript (strict) |
| HTTP | Express.js |
| Browser | Playwright (Chromium) |
| Auditing | Lighthouse + chrome-launcher (CDP via Playwright) |
| XML | xml2js |
| Storage | Filesystem (`reports/<runId>/`) |

### Assumptions

- Public pages only until Phase 9+ (no auth in Phases 1–8)
- Async `POST /audit` introduced in Phase 6 (pipeline must exist first)
- Lighthouse device profiles: mobile by default; desktop and tablet via `--devices` / `AUDIT_DEVICES`
- Reports stored on local filesystem; no database until Phase 9+
- **Phases 1–3** were implemented with functional modules (acceptable for bootstrap)
- **From Phase 3.5 onward**, all new and refactored code uses **classes and design patterns** (see [Design patterns convention](#design-patterns-convention))

---

## Conventions

### Design patterns convention

**Phases 4–8 and all future work must use class-based services and established design patterns.** No new free-function service modules.

| Pattern | Use for | Example class |
|---------|---------|----------------|
| **Singleton** | One shared browser per process (until Phase 7 per-worker instances) | `BrowserManager` |
| **Dependency Injection** | Pass dependencies via constructor; avoid direct singleton imports in services | `LighthouseAuditor(browserManager)` |
| **Single Responsibility** | One class, one reason to change | `ReportWriter`, `SitemapParser` |
| **Facade** | Coordinate multiple services behind one API | `SitemapService`, `AuditOrchestrator` |
| **Strategy** | Swappable algorithms (filters, retry, device profiles) | `UrlFilterStrategy`, `RetryPolicy` |
| **Repository** | Abstract report/run persistence | `FileSystemAuditRunRepository` |
| **Factory** | Wire dependencies in one place | `ServiceFactory` |
| **Template Method** | Shared audit lifecycle with overridable steps | `AuditTaskRunner` (Phase 7) |
| **Command** | Represent async audit jobs | `StartAuditCommand` (Phase 6) |

**Folder rules (Phase 3.5+):**

```text
src/
  config/           EnvConfig (class or typed config loader)
  core/
    interfaces/     IAuditRunRepository, UrlFilterStrategy, ...
  services/         Class per domain service
  factories/        ServiceFactory — composition root
  controllers/      Thin Express handlers (Phase 6+)
  scripts/          Thin entrypoints only — no business logic
```

**Scripts and routes** parse input and delegate to classes. Business logic lives in `services/`, not in `scripts/` or `routes/`.

Phase 3.5 refactors Phases 1–3 into this model before Phase 4 starts.

### Branch naming

```
phase-<N>-<short-name>
```

Examples: `phase-1-project-setup`, `phase-3-lighthouse-setup`, `phase-3-5-class-refactor`

### PR naming

```
[Phase N] <short description>
```

Example: `[Phase 3] Integrate Lighthouse with Playwright CDP`

### PR rules

1. **One phase per PR** — never mix scopes from two phases in a single PR
2. **Link issues** — PR body must include `Closes #N` for every issue in the phase
3. **Check evaluation** — all items in the phase evaluation checklist must be checked before merge
4. **Sequential merge** — Phase N must be merged before branching Phase N+1
5. **Update status** — mark phase status in this file from `planned` → `in-progress` → `done`

### Phase sizing

| Phase | Size vs previous | Rationale |
|-------|------------------|-----------|
| 1 | Foundation | Greenfield bootstrap |
| 2 | Small | Single isolated module |
| 3 | Medium | Lighthouse + CDP integration |
| 3.5 | Medium | Refactor Phases 1–3 to classes and patterns |
| 4 | Medium | Sitemap parsing (class-based `SitemapService`) |
| 5 | **Large** | First full pipeline integration |
| 6 | Medium | HTTP layer over existing pipeline |
| 7 | Medium | Concurrency and retry layer |
| 8 | Medium | CI workflow and quality gates |

---

## Issue Map

| Issue | Phase | Title |
|-------|-------|-------|
| #1 | 1 | `chore: initialize TypeScript Express project` |
| #2 | 1 | `chore: add folder structure, env config, and health endpoint` |
| #3 | 2 | `feat: add Playwright browser manager` |
| #4 | 2 | `feat: add CLI script to verify browser launch` |
| #5 | 3 | `feat: integrate Lighthouse with Playwright CDP` |
| #6 | 3 | `feat: generate HTML and JSON reports for single URL` |
| #23 | 3.5 | `refactor: BrowserManager class with Singleton pattern` |
| #24 | 3.5 | `refactor: LighthouseAuditor and ReportWriter classes` |
| #25 | 3.5 | `refactor: ServiceFactory and thin CLI scripts` |
| #7 | 4 | `feat: fetch and parse sitemap.xml` |
| #8 | 4 | `feat: support nested sitemap indexes and URL filtering` |
| #9 | 5 | `feat: audit orchestrator for multi-URL runs` |
| #10 | 5 | `feat: run storage layout and summary.json generation` |
| #11 | 6 | `feat: POST /audit — start async audit run` |
| #12 | 6 | `feat: GET /audit/:runId — status and summary` |
| #13 | 6 | `feat: GET /reports/:runId/* — static report serving` |
| #14 | 7 | `feat: configurable concurrency (default 3)` |
| #15 | 7 | `feat: retry failed pages with exponential backoff` |
| #16 | 7 | `feat: per-page and per-run timeouts` |
| #17 | 8 | `ci: GitHub Action to run Lighthouse audit` |
| #18 | 8 | `ci: quality gate thresholds and artifact upload` |
| #19 | 8 | `docs: CI integration guide in README` |

---

## Definition of Done

Every phase PR must satisfy all of the following before merge:

- [ ] Scope matches phase boundary (nothing from future phases included)
- [ ] All phase issues are linked and closed on merge
- [ ] TypeScript builds with zero errors (`npm run build`)
- [ ] Lint passes (`npm run lint`) if configured in that phase
- [ ] All evaluation checklist items verified locally
- [ ] README updated if the phase adds new commands or env vars
- [ ] No secrets committed; `.env` remains gitignored
- [ ] Phase status updated in this file to `done`
- [ ] **Phases 4+:** new services implemented as classes with DI via `ServiceFactory` (no new free-function service modules)
- [ ] **Phases 4+:** scripts and routes remain thin delegates

---

## Workflow

```mermaid
flowchart TD
  issue[Create_issue_from_PHASES.md] --> branch[Branch_phase-N-name]
  branch --> impl[Implement_scope_only]
  impl --> eval[Run_phase_evaluation_checklist]
  eval --> pr[Open_PR_links_issue]
  pr --> review[Review_merge]
  review --> update[Mark_phase_done_in_PHASES.md]
```

---

## Phase 1 — Project Setup

| Field | Value |
|-------|-------|
| **Status** | `planned` |
| **Size** | Foundation |
| **Depends on** | — |
| **Branch** | `phase-1-project-setup` |
| **PR** | `[Phase 1] Project setup — Express skeleton and tooling` |

### Objective

Bootstrap the Node service with TypeScript, Express, folder conventions, and a health endpoint. Every later phase builds on this skeleton.

### In scope

- `package.json` scripts: `dev`, `build`, `start`, `lint`
- TypeScript strict config, minimal ESLint/Prettier
- Express app with `GET /health` → `{ "status": "ok" }`
- Folder layout (see below)
- `.env.example`, `.gitignore`, `README.md`

### Out of scope

Playwright, Lighthouse, sitemap parsing, audit logic, CI workflows

### Target folder layout

```text
src/
  app.ts
  server.ts
  config/
  routes/
  services/
  types/
  utils/
reports/            # gitignored
.github/            # placeholder for Phase 8
```

### Key files

- `package.json`
- `tsconfig.json`
- `src/app.ts`, `src/server.ts`
- `src/config/env.ts`
- `src/routes/health.ts`
- `.env.example`
- `README.md`

---

### Issue #1 — `chore: initialize TypeScript Express project`

**Labels:** `phase-1`, `chore`

```markdown
## Summary

Initialize the lighthouse-automation repository with TypeScript, Express, and core tooling.

## Acceptance Criteria

- [ ] `package.json` exists with scripts: `dev`, `build`, `start`, `lint`
- [ ] TypeScript configured with `strict: true`
- [ ] Express is installed and a minimal `src/app.ts` exports the app
- [ ] `src/server.ts` starts the server on `PORT` from environment (default 3000)
- [ ] `.gitignore` excludes `node_modules/`, `dist/`, `.env`, `reports/`
- [ ] `npm install` succeeds
- [ ] `npm run build` compiles without errors
- [ ] `npm run dev` starts the server

## Notes

- Use TypeScript throughout
- No audit logic in this issue — health endpoint is Issue #2
```

---

### Issue #2 — `chore: add folder structure, env config, and health endpoint`

**Labels:** `phase-1`, `chore`

```markdown
## Summary

Add project folder structure, environment configuration, and a health check endpoint.

## Acceptance Criteria

- [ ] Folder structure matches PHASES.md: `src/config/`, `src/routes/`, `src/services/`, `src/types/`, `src/utils/`
- [ ] `.env.example` documents: `PORT`, `REPORTS_DIR`, `LOG_LEVEL`
- [ ] `src/config/env.ts` loads and validates env vars with sensible defaults
- [ ] `GET /health` returns `200` with body `{ "status": "ok" }`
- [ ] `reports/` directory is created at runtime if missing (or documented in README)
- [ ] `README.md` includes: prerequisites, install, dev, build, health check curl example

## Notes

- Depends on #1
- `REPORTS_DIR` default: `./reports`
```

---

### Evaluation checklist (PR merge gate)

- [ ] `npm install && npm run dev` starts server on configured port
- [ ] `curl http://localhost:PORT/health` returns `200` and `{ "status": "ok" }`
- [ ] `npm run build` succeeds with zero TypeScript errors
- [ ] `.env.example` is present; `.env` is gitignored
- [ ] README documents local setup

### Risk notes

None — lowest risk phase.

---

## Phase 2 — Playwright Setup

| Field | Value |
|-------|-------|
| **Status** | `planned` |
| **Size** | Small |
| **Depends on** | Phase 1 |
| **Branch** | `phase-2-playwright-setup` |
| **PR** | `[Phase 2] Playwright browser manager and verify CLI` |

### Objective

Isolated browser lifecycle management via Playwright, reusable by Lighthouse in Phase 3.

### In scope

- `src/services/browser/playwright-manager.ts`
- `src/scripts/verify-browser.ts`
- Graceful shutdown hooks in `server.ts`

### Out of scope

Lighthouse, navigation to real URLs, auth/storageState

### Key files

- `src/services/browser/playwright-manager.ts`
- `src/scripts/verify-browser.ts`
- `src/server.ts` (shutdown hooks)

---

### Issue #3 — `feat: add Playwright browser manager`

**Labels:** `phase-2`, `feat`

```markdown
## Summary

Add a Playwright browser manager module that launches, manages, and closes Chromium.

## Acceptance Criteria

- [ ] Playwright is installed (`@playwright/test` or `playwright` package)
- [ ] `launchBrowser()` launches Chromium (headless by default)
- [ ] `createContext(options?)` creates a browser context with optional viewport
- [ ] `closeBrowser()` closes browser and all contexts cleanly
- [ ] `getBrowser()` or equivalent exposes the active browser instance for CDP use
- [ ] Headless mode configurable via env var `HEADLESS` (default `true`)
- [ ] Module is exported from `src/services/browser/index.ts`

## Notes

- Depends on Phase 1
- Do not integrate Lighthouse yet — Phase 3
```

---

### Issue #4 — `feat: add CLI script to verify browser launch`

**Labels:** `phase-2`, `feat`

```markdown
## Summary

Add a CLI script to verify Playwright can launch Chromium successfully.

## Acceptance Criteria

- [ ] `src/scripts/verify-browser.ts` launches browser, opens `about:blank`, logs success, exits `0`
- [ ] Script is runnable via `npm run verify:browser` (or `npx ts-node src/scripts/verify-browser.ts`)
- [ ] Browser process is fully closed on script exit (no zombies)
- [ ] `server.ts` registers SIGINT/SIGTERM handlers that call `closeBrowser()`
- [ ] Phase 1 health check still passes after server changes

## Notes

- Depends on #3
```

---

### Evaluation checklist (PR merge gate)

- [ ] `npm run verify:browser` (or equivalent) exits with code `0`
- [ ] Repeated runs do not leave zombie Chromium processes
- [ ] `curl http://localhost:PORT/health` still returns `200`
- [ ] Playwright browsers installed (`npx playwright install chromium` documented in README if needed)

### Risk notes

Playwright browser download size — document `npx playwright install chromium` in README.

---

## Phase 3 — Lighthouse Setup

| Field | Value |
|-------|-------|
| **Status** | `planned` |
| **Size** | Medium |
| **Depends on** | Phase 2 |
| **Branch** | `phase-3-lighthouse-setup` |
| **PR** | `[Phase 3] Lighthouse integration with Playwright CDP` |

### Objective

Run Lighthouse against a single URL using Playwright-managed Chromium via CDP connection.

### In scope

- Lighthouse runner connected to Playwright CDP port
- HTML and JSON report generation for one URL
- CLI: `npm run audit:url -- <url>`
- Types: `LighthouseResult`, `CategoryScores`, `WebVitals`

### Out of scope

Sitemap, batch runs, Express routes

### Key files

- `src/services/lighthouse/lighthouse-runner.ts`
- `src/services/lighthouse/report-writer.ts`
- `src/types/lighthouse.ts`
- `src/scripts/audit-url.ts`

---

### Issue #5 — `feat: integrate Lighthouse with Playwright CDP`

**Labels:** `phase-3`, `feat`

```markdown
## Summary

Integrate Lighthouse with Playwright by connecting Lighthouse to the browser's CDP endpoint.

## Acceptance Criteria

- [ ] `lighthouse` and `chrome-launcher` packages installed
- [ ] `lighthouse-runner.ts` accepts `url` and browser CDP endpoint (port or WS URL)
- [ ] Lighthouse runs all four categories: performance, accessibility, seo, best-practices
- [ ] Runner extracts category scores (0–100) from Lighthouse result
- [ ] Runner extracts Core Web Vitals from lab data: LCP, CLS, TBT (or INP if available)
- [ ] Returns typed `LighthouseResult` object
- [ ] Handles Lighthouse run errors with clear error messages

## Notes

- Pattern: launch Playwright browser → get CDP port → pass to Lighthouse
- Depends on Phase 2
```

---

### Issue #6 — `feat: generate HTML and JSON reports for single URL`

**Labels:** `phase-3`, `feat`

```markdown
## Summary

Write Lighthouse HTML and JSON reports to disk for a single audited URL.

## Acceptance Criteria

- [ ] `report-writer.ts` writes `.html` and `.json` files to a given output directory
- [ ] JSON report includes: url, timestamp, category scores, web vitals, full Lighthouse LHR object (or trimmed summary)
- [ ] HTML report is the standard Lighthouse HTML report (viewable in browser)
- [ ] `src/scripts/audit-url.ts` CLI: `npm run audit:url -- https://example.com`
- [ ] Output directory: `reports/manual-<timestamp>/` (or slug-based filename)
- [ ] CLI logs output paths on success

## Notes

- Depends on #5
- Test URL: `https://example.com` or configurable via env `AUDIT_TEST_URL`
```

---

### Evaluation checklist (PR merge gate)

- [ ] `npm run audit:url -- https://example.com` completes successfully
- [ ] Output files exist under `reports/manual-<timestamp>/`
- [ ] JSON contains numeric scores 0–100 for performance, accessibility, seo, best-practices
- [ ] JSON contains LCP, CLS, and TBT (or equivalent vitals fields)
- [ ] HTML report opens in browser and displays Lighthouse UI
- [ ] No orphan browser processes after CLI exits

### Risk notes

Lighthouse and Playwright Chromium version compatibility — pin versions in `package.json` and document if mismatches occur.

---

## Phase 3.5 — Class Refactor and Design Patterns

| Field | Value |
|-------|-------|
| **Status** | `done` |
| **Size** | Medium |
| **Depends on** | Phase 3 |
| **Branch** | `phase-3-5-class-refactor` |
| **PR** | `[Phase 3.5] Refactor to classes and design patterns` |

### Objective

Refactor all Phase 1–3 code from functional modules into **class-based services** with **dependency injection** and a **ServiceFactory** composition root. Establish the architecture contract for Phases 4–8: **design patterns only, no new free-function service modules**.

This phase is **refactor-only** — no new features. External behavior (health check, `verify:browser`, `audit:url`) must remain identical.

### In scope

- Replace module-singleton `playwright-manager.ts` with `BrowserManager` class (**Singleton**)
- Replace `lighthouse-runner.ts` / `report-writer.ts` with `LighthouseAuditor` and `ReportWriter` classes (**SRP**, **DI**)
- Add `LighthouseResultMapper` for LHR → `LighthouseResult` parsing (optional helper class or private methods)
- Add `ServiceFactory` to wire `EnvConfig`, `BrowserManager`, `LighthouseAuditor`, `ReportWriter` (**Factory**)
- Thin `src/scripts/verify-browser.ts` and `src/scripts/audit-url.ts` — delegate to factory only
- Add `src/core/interfaces/` for contracts used in later phases (e.g. `IReportWriter`)
- Update `src/server.ts` to use `ServiceFactory` / `BrowserManager` for shutdown
- Document class architecture in README

### Out of scope

- Sitemap, batch audits, Express audit routes
- Strategy/Repository patterns beyond interfaces stubbed for Phase 4+
- Changing audit output format or Lighthouse options

### Refactor map

| Current (functional) | Target (class) | Pattern |
|----------------------|------------------|---------|
| `playwright-manager.ts` exports | `BrowserManager` | Singleton |
| `lighthouse-runner.ts` | `LighthouseAuditor` | SRP + DI |
| `report-writer.ts` | `ReportWriter` | SRP |
| `loadEnvConfig()` | `EnvConfig` loader (class or typed module) | Config |
| Script inline logic | `ServiceFactory` | Factory |
| — | `src/core/interfaces/IReportWriter.ts` | Interface segregation |

### Target folder layout (after Phase 3.5)

```text
src/
  config/
    env.ts                    # loadEnvConfig() → EnvConfig (unchanged API ok)
  core/
    interfaces/
      IReportWriter.ts
      IBrowserManager.ts      # optional — aids testing
  factories/
    ServiceFactory.ts
  services/
    browser/
      BrowserManager.ts
      index.ts
    lighthouse/
      LighthouseAuditor.ts
      LighthouseResultMapper.ts
      ReportWriter.ts
      index.ts
  scripts/
    verify-browser.ts         # thin
    audit-url.ts              # thin
```

Remove deprecated functional files (`playwright-manager.ts`, `lighthouse-runner.ts`, `report-writer.ts`) after class equivalents exist.

### Architecture (Phase 3.5)

```mermaid
flowchart TD
  scripts[CLI_scripts] --> factory[ServiceFactory]
  server[server.ts] --> factory
  factory --> browser[BrowserManager]
  factory --> auditor[LighthouseAuditor]
  factory --> writer[ReportWriter]
  auditor --> browser
  writer --> disk[reports_directory]
```

---

### Issue #23 — `refactor: BrowserManager class with Singleton pattern`

**Labels:** `phase-3.5`, `refactor`

```markdown
## Summary

Replace functional `playwright-manager.ts` with a `BrowserManager` class encapsulating browser lifecycle and CDP port.

## Acceptance Criteria

- [ ] `BrowserManager` class in `src/services/browser/BrowserManager.ts`
- [ ] Methods: `launch()`, `getBrowser()`, `getCdpPort()`, `createContext(options?)`, `close()`
- [ ] Constructor accepts `EnvConfig` (headless, cdpPort) — no direct `loadEnvConfig()` inside methods
- [ ] `ServiceFactory` exposes a single shared `BrowserManager` instance (Singleton per process)
- [ ] `src/server.ts` shutdown calls `browserManager.close()`
- [ ] `npm run verify:browser` still passes
- [ ] Old `playwright-manager.ts` removed; `index.ts` exports class and factory getter

## Notes

- Depends on Phase 3 merged
- Do not add concurrency/multi-browser yet — Phase 7
```

---

### Issue #24 — `refactor: LighthouseAuditor and ReportWriter classes`

**Labels:** `phase-3.5`, `refactor`

```markdown
## Summary

Replace `lighthouse-runner.ts` and `report-writer.ts` with class-based `LighthouseAuditor` and `ReportWriter`.

## Acceptance Criteria

- [ ] `LighthouseAuditor` constructor receives `BrowserManager` via DI
- [ ] `LighthouseAuditor.audit(url: string): Promise<LighthouseResult>` — same behavior as `runLighthouseAudit()`
- [ ] `ReportWriter.writeReports(outputDir, result): Promise<WrittenAuditReports>` — same HTML/JSON output
- [ ] Score and vitals extraction moved to `LighthouseResultMapper` (class or dedicated module)
- [ ] `src/core/interfaces/IReportWriter.ts` defines write contract
- [ ] `npm run audit:url -- https://example.com` produces identical report structure
- [ ] Old runner/writer files removed

## Notes

- Depends on #23
```

---

### Issue #25 — `refactor: ServiceFactory and thin CLI scripts`

**Labels:** `phase-3.5`, `refactor`

```markdown
## Summary

Add `ServiceFactory` as composition root and reduce CLI scripts to thin entrypoints.

## Acceptance Criteria

- [ ] `src/factories/ServiceFactory.ts` wires `EnvConfig`, `BrowserManager`, `LighthouseAuditor`, `ReportWriter`
- [ ] `verify-browser.ts` only: create factory → launch → verify → close
- [ ] `audit-url.ts` only: parse URL → factory → audit → write reports → close
- [ ] No business logic in scripts (no score extraction, no Lighthouse calls in scripts)
- [ ] README documents class architecture and design pattern conventions
- [ ] `npm run build`, `npm run lint`, `npm run verify:browser`, `npm run audit:url` all pass

## Notes

- Depends on #24
- Phases 4+ must use `ServiceFactory` or extend it — no standalone functional services
```

---

### Evaluation checklist (PR merge gate)

- [ ] `npm run build` — zero TypeScript errors
- [ ] `npm run lint` — passes
- [ ] `npm run verify:browser` — exits `0`
- [ ] `npm run audit:url -- https://example.com` — same report output as pre-refactor
- [ ] No functional service modules remain for browser/lighthouse (classes only)
- [ ] `ServiceFactory` exists and is used by all scripts
- [ ] `src/core/interfaces/` contains at least `IReportWriter`
- [ ] README documents design pattern rules for Phases 4+

### Risk notes

Refactor-only PR — keep commits focused; run full regression after each issue. Avoid mixing Phase 4 sitemap work into this PR.

---

## Phase 4 — Sitemap Fetch and Parse

| Field | Value |
|-------|-------|
| **Status** | `done` |
| **Size** | Medium |
| **Depends on** | Phase 3.5 |
| **Branch** | `phase-4-sitemap-parser` |
| **PR** | `[Phase 4] Sitemap fetch, parse, and URL filtering` |

### Objective

Discover page URLs from sitemap XML, including nested sitemap indexes, with optional filtering and page caps.

**Architecture requirement:** Implement as classes only — `SitemapFetcher`, `SitemapParser`, `SitemapService` (Facade), `UrlFilterStrategy` (Strategy). Wire via `ServiceFactory`. No free-function service modules.

### In scope

- `SitemapFetcher` class — HTTP fetch with timeout
- `SitemapParser` class — xml2js parsing
- `UrlFilterStrategy` interface + `GlobUrlFilter`, `MaxPagesFilter` implementations
- `SitemapService` class (Facade) — orchestrates fetch, parse, filter, dedupe
- CLI: `npm run parse:sitemap -- <url>` — thin script delegating to `ServiceFactory`

### Out of scope

Running Lighthouse on discovered URLs

### Key files

- `src/services/sitemap/SitemapFetcher.ts`
- `src/services/sitemap/SitemapParser.ts`
- `src/services/sitemap/SitemapService.ts`
- `src/services/sitemap/strategies/UrlFilterStrategy.ts`
- `src/scripts/parse-sitemap.ts`
- `tests/fixtures/sitemap-index.xml`, `tests/fixtures/sitemap-urlset.xml`

---

### Issue #7 — `feat: fetch and parse sitemap.xml`

**Labels:** `phase-4`, `feat`

```markdown
## Summary

Fetch a sitemap XML URL and parse it into a list of page URLs.

## Acceptance Criteria

- [ ] `xml2js` installed
- [ ] `SitemapFetcher` class downloads sitemap XML via HTTP with configurable timeout (default 30s)
- [ ] `SitemapParser` class parses standard `<urlset>` sitemaps and extracts `<loc>` values
- [ ] Returns `string[]` of absolute URLs
- [ ] Handles fetch errors (404, timeout, invalid XML) with clear errors
- [ ] `src/scripts/parse-sitemap.ts` CLI prints URL count and first 10 URLs (thin — delegates to `ServiceFactory`)
- [ ] Fixture test: `tests/fixtures/sitemap-urlset.xml` parses to expected URLs

## Notes

- Depends on Phase 3.5
- Does not handle sitemap indexes yet — Issue #8
- Must be class-based; wire through `ServiceFactory`
```

---

### Issue #8 — `feat: support nested sitemap indexes and URL filtering`

**Labels:** `phase-4`, `feat`

```markdown
## Summary

Support nested sitemap indexes, URL filtering, deduplication, and page caps.

## Acceptance Criteria

- [ ] Parser detects `<sitemapindex>` and recursively fetches child sitemaps
- [ ] Circular references are guarded against (visited set)
- [ ] Duplicate URLs are deduplicated
- [ ] `UrlFilterStrategy` interface with `GlobUrlFilter` and `MaxPagesFilter` implementations
- [ ] `SitemapService` class (Facade) orchestrates fetch, parse, filter, dedupe
- [ ] `MAX_PAGES` env var caps total URLs (default 100); logs warning when truncated
- [ ] Fixture test: `tests/fixtures/sitemap-index.xml` resolves nested sitemaps
- [ ] CLI accepts `--max-pages`, `--include`, `--exclude` flags

## Notes

- Depends on #7
```

---

### Evaluation checklist (PR merge gate)

- [ ] CLI against a known public sitemap returns expected URL count
- [ ] Nested sitemap index fixture resolves correctly
- [ ] `MAX_PAGES=5` truncates list and logs warning
- [ ] Duplicate URLs appear only once in output
- [ ] Invalid sitemap URL returns a clear error (non-zero exit)

### Risk notes

Large sitemap indexes can be slow — `MAX_PAGES` default of 100 protects local dev.

---

## Phase 5 — Audit Pipeline and Report Storage

| Field | Value |
|-------|-------|
| **Status** | `done` |
| **Size** | **Large** |
| **Depends on** | Phases 3.5 + 4 |
| **Branch** | `phase-5-audit-pipeline` |
| **PR** | `[Phase 5] Multi-URL audit orchestrator and summary generation` |

### Objective

Connect sitemap URL discovery to sequential Lighthouse audits, structured run folders, and aggregate `summary.json`. Largest integration phase.

**Architecture requirement:** `AuditOrchestrator` (Facade), `SummaryBuilder`, `FileSystemAuditRunRepository` (Repository). Injected via `ServiceFactory`. CLI script is thin.

### In scope

- `AuditOrchestrator` class — sitemap or explicit URL list input
- `SummaryBuilder` class — aggregate averages
- `FileSystemAuditRunRepository` class — `meta.json`, `summary.json`, report paths
- Run ID generation, per-page slug filenames, success/failure tracking
- CLI: `npm run audit -- --sitemap=<url>` — thin script

### Out of scope

HTTP API, concurrency, retries

### Key files

- `src/services/audit/AuditOrchestrator.ts`
- `src/services/audit/SummaryBuilder.ts`
- `src/repositories/FileSystemAuditRunRepository.ts`
- `src/core/interfaces/IAuditRunRepository.ts`
- `src/utils/url-slug.ts`
- `src/scripts/run-audit.ts`
- `src/types/audit.ts`

### Summary schema

```json
{
  "runId": "run-20250623-143000",
  "status": "completed",
  "startedAt": "2025-06-23T14:30:00.000Z",
  "completedAt": "2025-06-23T14:45:00.000Z",
  "sitemap": "https://example.com/sitemap.xml",
  "pagesTested": 50,
  "pagesFailed": 2,
  "averagePerformance": 91,
  "averageAccessibility": 96,
  "averageSEO": 98,
  "averageBestPractices": 94,
  "pages": [
    {
      "url": "https://example.com/",
      "slug": "homepage",
      "status": "success",
      "scores": {
        "performance": 92,
        "accessibility": 96,
        "seo": 98,
        "bestPractices": 95
      },
      "webVitals": {
        "lcp": 1200,
        "cls": 0.05,
        "tbt": 150
      },
      "reportPaths": {
        "html": "homepage.html",
        "json": "homepage.json"
      }
    }
  ],
  "failures": [
    {
      "url": "https://example.com/broken",
      "slug": "broken",
      "error": "Navigation timeout"
    }
  ]
}
```

---

### Issue #9 — `feat: audit orchestrator for multi-URL runs`

**Labels:** `phase-5`, `feat`

```markdown
## Summary

Build an audit orchestrator that runs Lighthouse sequentially across a list of URLs from a sitemap.

## Acceptance Criteria

- [ ] `audit-orchestrator.ts` accepts sitemap URL or explicit `string[]` of URLs
- [ ] Generates `runId` (format: `run-YYYYMMDD-HHmmss` or UUID)
- [ ] Creates `reports/<runId>/` directory
- [ ] For each URL: runs Lighthouse (Phase 3 runner), writes `.html` and `.json` via slug filename
- [ ] `url-slug.ts` converts URL path to safe filename (`/` → `homepage`, `/about` → `about`)
- [ ] Handles slug collisions (e.g. append hash suffix)
- [ ] Failed page audit does not crash run; error recorded and run continues
- [ ] `src/scripts/run-audit.ts` CLI: `npm run audit -- --sitemap=https://example.com/sitemap.xml`
- [ ] CLI supports `--urls` comma-separated list as alternative to sitemap

## Notes

- Depends on Phases 3 and 4
- Sequential only — concurrency is Phase 7
```

---

### Issue #10 — `feat: run storage layout and summary.json generation`

**Labels:** `phase-5`, `feat`

```markdown
## Summary

Generate aggregate summary.json after a multi-URL audit run completes.

## Acceptance Criteria

- [ ] `summary-builder.ts` computes average scores across successful pages
- [ ] Averages rounded to nearest integer
- [ ] `summary.json` written to `reports/<runId>/summary.json` on run completion
- [ ] Summary includes: runId, status, timestamps, pagesTested, pagesFailed, averages, pages array, failures array
- [ ] Run status: `completed` if all succeed, `completed_with_errors` if any fail, `failed` if zero pages succeed
- [ ] `meta.json` written at run start with status `running` (prep for Phase 6 API)
- [ ] CLI prints summary path and key metrics on completion

## Notes

- Depends on #9
```

---

### Evaluation checklist (PR merge gate)

- [ ] `npm run audit -- --sitemap=https://example.com/sitemap.xml` completes (or test sitemap with few pages)
- [ ] `reports/<runId>/` contains paired `.html` and `.json` per successful page
- [ ] `summary.json` exists with correct structure
- [ ] Summary averages match manual spot-check of per-page JSON scores
- [ ] Injecting a bad URL does not crash run; failure appears in `failures` array
- [ ] Run completes with sequential execution (one page at a time)

### Risk notes

Long runtimes on large sitemaps — use `MAX_PAGES` for testing. Full concurrency deferred to Phase 7.

---

## Phase 6 — Express API

| Field | Value |
|-------|-------|
| **Status** | `in-progress` |
| **Size** | Medium |
| **Depends on** | Phase 5 |
| **Branch** | `phase-6-express-api` |
| **PR** | `[Phase 6] Express audit API and static report serving` |

### Objective

Expose the audit pipeline over HTTP with async job execution and report browsing.

**Architecture requirement:** `AuditController` (thin HTTP layer), `RunRegistry` class, `StartAuditCommand` (Command). Controllers delegate to `AuditOrchestrator` via `ServiceFactory` — no business logic in routes.

### In scope

- `AuditController` class — `POST /audit`, `GET /audit/:runId`
- `RunRegistry` class — in-memory run tracking + `meta.json` persistence
- `GET /reports/:runId/*` — static HTML/JSON serving
- Request validation

### Out of scope

Concurrency tuning, retries, CI

### Key files

- `src/controllers/AuditController.ts`
- `src/routes/audit.ts` (wires controller to Express)
- `src/services/audit/RunRegistry.ts`
- `src/app.ts` (route registration, static middleware)

---

### Issue #11 — `feat: POST /audit — start async audit run`

**Labels:** `phase-6`, `feat`

```markdown
## Summary

Add POST /audit endpoint to start an asynchronous Lighthouse audit run.

## Acceptance Criteria

- [ ] `POST /audit` accepts JSON body: `{ "sitemap": "https://...", "maxPages?": 50, "filters?": { "include?": [], "exclude?": [] } }`
- [ ] Validates sitemap URL is present and well-formed (400 if missing/invalid)
- [ ] Returns immediately (< 2s) with: `{ "status": "running", "runId": "...", "reportLocation": "/reports/<runId>" }`
- [ ] Audit runs in background (non-blocking); does not await completion in request handler
- [ ] `run-registry.ts` tracks active runs in memory
- [ ] Writes `reports/<runId>/meta.json` with status `running` at start
- [ ] Updates `meta.json` to `completed` or `failed` when run finishes

## Notes

- Depends on Phase 5 orchestrator
```

---

### Issue #12 — `feat: GET /audit/:runId — status and summary`

**Labels:** `phase-6`, `feat`

```markdown
## Summary

Add GET /audit/:runId endpoint to poll audit run status and retrieve summary.

## Acceptance Criteria

- [ ] `GET /audit/:runId` returns 404 if runId not found
- [ ] While running: `{ "status": "running", "runId": "...", "reportLocation": "..." }`
- [ ] When completed: `{ "status": "completed", "runId": "...", "pagesTested": N, "reportLocation": "...", "summary": { ... } }`
- [ ] Summary embeds key fields from `summary.json` (averages, pagesTested, pagesFailed)
- [ ] When failed: `{ "status": "failed", "runId": "...", "error": "..." }`
- [ ] Reads from `meta.json` and `summary.json` on disk (survives server restart for completed runs)

## Notes

- Depends on #11
```

---

### Issue #13 — `feat: GET /reports/:runId/* — static report serving`

**Labels:** `phase-6`, `feat`

```markdown
## Summary

Serve Lighthouse HTML and JSON reports via Express static middleware.

## Acceptance Criteria

- [ ] `GET /reports/<runId>/<filename>` serves files from `reports/<runId>/` directory
- [ ] HTML reports render correctly when opened via API URL
- [ ] JSON reports return `application/json`
- [ ] 404 for missing runId or filename
- [ ] Path traversal prevented (no `../` in filename)
- [ ] README documents API endpoints with curl examples

## Notes

- Depends on #11
```

---

### Evaluation checklist (PR merge gate)

- [ ] `POST /audit` with valid sitemap returns `200` in under 2 seconds
- [ ] `GET /audit/:runId` returns `running` then `completed` when polled
- [ ] Completed response summary matches `summary.json` on disk
- [ ] `GET /reports/<runId>/homepage.html` opens Lighthouse report in browser
- [ ] Invalid sitemap URL returns `400`
- [ ] Unknown runId returns `404`
- [ ] Server restart: completed run still retrievable via `GET /audit/:runId`

### Risk notes

Background jobs lost on server crash while `running` — acceptable for v1; document behavior.

---

## Phase 7 — Resilience and Performance

| Field | Value |
|-------|-------|
| **Status** | `planned` |
| **Size** | Medium |
| **Depends on** | Phase 6 |
| **Branch** | `phase-7-resilience` |
| **PR** | `[Phase 7] Concurrency, retries, and timeouts` |

### Objective

Production-grade execution: parallel audits, retry with exponential backoff, configurable timeouts.

**Architecture requirement:** `ConcurrencyPool` class, `RetryPolicy` (Strategy), `AuditTaskRunner` (Template Method). Per-worker `BrowserManager` instances in Phase 7.

### In scope

- `ConcurrencyPool` class (default 3, max 5)
- `RetryPolicy` class / `IRetryPolicy` — 3 attempts, backoff 1s → 2s → 4s
- `AuditTaskRunner` class — page timeout, run timeout, polite delay
- Extend `POST /audit` body with `concurrency?`, `retries?`
- Per-page attempt count in summary

### Out of scope

CI, alerts, dashboard

### Key files

- `src/services/audit/ConcurrencyPool.ts`
- `src/services/audit/RetryPolicy.ts`
- `src/services/audit/AuditTaskRunner.ts`
- `src/services/audit/AuditOrchestrator.ts` (integrate pool + retry)

---

### Issue #14 — `feat: configurable concurrency (default 3)`

**Labels:** `phase-7`, `feat`

```markdown
## Summary

Run multiple Lighthouse audits in parallel with a configurable concurrency limit.

## Acceptance Criteria

- [ ] `p-limit` or equivalent concurrency pool implemented
- [ ] `CONCURRENCY` env var (default 3, max 5)
- [ ] `POST /audit` accepts optional `concurrency` in request body
- [ ] Each concurrent audit uses isolated browser context (or safe sharing documented)
- [ ] No browser process leaks after concurrent run
- [ ] Summary records total wall-clock duration
- [ ] 10-page run with concurrency=3 completes faster than concurrency=1 (smoke test)

## Notes

- Depends on Phase 6
- Watch memory usage — document recommended concurrency for CI runners
```

---

### Issue #15 — `feat: retry failed pages with exponential backoff`

**Labels:** `phase-7`, `feat`

```markdown
## Summary

Retry failed page audits with exponential backoff before marking as failed.

## Acceptance Criteria

- [ ] `retry.ts` implements retry wrapper: 3 attempts, delays 1s, 2s, 4s
- [ ] Retries only transient errors: navigation timeout, network error, Lighthouse crash
- [ ] Does not retry permanent errors: 404, DNS failure (configurable)
- [ ] `RETRIES` env var (default 3)
- [ ] `POST /audit` accepts optional `retries` in request body
- [ ] Summary page entry includes `attempts` count
- [ ] Logs each retry attempt with URL and delay

## Notes

- Depends on #14
```

---

### Issue #16 — `feat: per-page and per-run timeouts`

**Labels:** `phase-7`, `feat`

```markdown
## Summary

Add per-page and optional per-run timeouts to prevent hung audits.

## Acceptance Criteria

- [ ] `PAGE_TIMEOUT_MS` env var (default 120000)
- [ ] Optional `RUN_TIMEOUT_MS` env var (no default — unlimited if unset)
- [ ] Page timeout cancels Lighthouse run and marks page as failed
- [ ] Run timeout stops accepting new pages and finalizes summary with partial results
- [ ] Partial results saved when run times out (completed pages + failures listed)
- [ ] Optional `REQUEST_DELAY_MS` polite delay between same-host requests

## Notes

- Depends on #15
```

---

### Evaluation checklist (PR merge gate)

- [ ] 10-page sitemap with `concurrency=3` completes faster than `concurrency=1`
- [ ] Flaky URL (test fixture or mock) succeeds after retry
- [ ] Page exceeding `PAGE_TIMEOUT_MS` is marked failed; run continues
- [ ] Run with `RUN_TIMEOUT_MS` saves partial summary
- [ ] No zombie Chromium processes after concurrent run
- [ ] `POST /audit` accepts `concurrency` and `retries` overrides

### Risk notes

High concurrency on constrained CI runners may OOM — document recommended `CONCURRENCY=2` for GitHub Actions.

---

## Phase 8 — CI/CD Integration

| Field | Value |
|-------|-------|
| **Status** | `planned` |
| **Size** | Medium |
| **Depends on** | Phase 7 |
| **Branch** | `phase-8-cicd` |
| **PR** | `[Phase 8] GitHub Action, quality gates, and CI docs` |

### Objective

Trigger audits from deployment pipelines; fail builds on configurable quality thresholds; upload reports as artifacts.

### In scope

- `.github/workflows/lighthouse-audit.yml`
- Quality gate utility and `npm run audit:gate`
- Artifact upload (summary + HTML reports)
- README CI integration guide

### Out of scope

Dashboard, Slack/email alerts, auth, mobile profiles (Phase 9+)

### Key files

- `.github/workflows/lighthouse-audit.yml`
- `src/utils/quality-gate.ts`
- `src/scripts/audit-gate.ts`
- `README.md`

---

### Issue #17 — `ci: GitHub Action to run Lighthouse audit`

**Labels:** `phase-8`, `ci`

```markdown
## Summary

Add a GitHub Actions workflow to run Lighthouse audits against a sitemap.

## Acceptance Criteria

- [ ] `.github/workflows/lighthouse-audit.yml` created
- [ ] Triggers: `workflow_dispatch`, optional `push` to `main`, nightly cron (`0 2 * * *`)
- [ ] Installs Node, dependencies, and Playwright Chromium
- [ ] Starts audit via CLI (`npm run audit`) or POST to running service
- [ ] Polls until run completes (if using API mode)
- [ ] Workflow inputs: `sitemap_url` (for manual dispatch)
- [ ] Uses secrets: `SITEMAP_URL` for automated runs
- [ ] `workflow_dispatch` succeeds on a small test sitemap

## Notes

- Depends on Phase 7
- Prefer CLI mode for simplicity unless API is already deployed
```

---

### Issue #18 — `ci: quality gate thresholds and artifact upload`

**Labels:** `phase-8`, `ci`

```markdown
## Summary

Add quality gate checks and upload audit reports as CI artifacts.

## Acceptance Criteria

- [ ] `src/utils/quality-gate.ts` reads `summary.json` and checks thresholds
- [ ] Env-configurable thresholds: `MIN_PERFORMANCE`, `MIN_ACCESSIBILITY`, `MIN_SEO`, `MIN_BEST_PRACTICES` (defaults: 80, 90, 90, 80)
- [ ] Optional per-page minimums: fail if any page below threshold
- [ ] `npm run audit:gate -- --summary=reports/<runId>/summary.json` exits 0 (pass) or 1 (fail)
- [ ] GitHub Action uploads `summary.json` and HTML reports as artifacts (retention 30 days)
- [ ] CI job fails when quality gate fails
- [ ] Gate failure message lists which threshold failed and which pages (if per-page)

## Notes

- Depends on #17
```

---

### Issue #19 — `docs: CI integration guide in README`

**Labels:** `phase-8`, `docs`

```markdown
## Summary

Document local development, API usage, and CI/CD integration in README.

## Acceptance Criteria

- [ ] README sections: Overview, Prerequisites, Local Setup, CLI Usage, API Reference, CI/CD, Environment Variables
- [ ] API reference documents POST /audit and GET /audit/:runId with curl examples
- [ ] CI section documents: required secrets, workflow triggers, quality gate thresholds, artifact download
- [ ] Example: Deploy → Run Lighthouse → Generate Report → Fail on threshold
- [ ] Troubleshooting section: Playwright install, timeout tuning, concurrency on CI
- [ ] Links to PHASES.md for contribution workflow

## Notes

- Depends on #17 and #18
```

---

### Evaluation checklist (PR merge gate)

- [ ] `workflow_dispatch` succeeds on a small test sitemap
- [ ] Artifacts contain `summary.json` and at least one HTML report
- [ ] Lowering `MIN_PERFORMANCE=100` causes quality gate to fail CI
- [ ] `npm run audit:gate` exits 1 on failing summary, 0 on passing
- [ ] README documents end-to-end local and CI usage
- [ ] All Phase 1–7 functionality still works after CI additions

### Risk notes

CI runner memory — use `MAX_PAGES=10` and `CONCURRENCY=2` in workflow defaults for reliability.

---

## Future Phases (9+)

Phases 9 and beyond are **not** part of the initial 8-phase delivery. Track as separate epics after Phase 8 ships.

### Phase 9 — Authentication and Protected Pages

| Item | Description |
|------|-------------|
| **Goal** | Audit login-required staging/production pages |
| **Scope** | Playwright `storageState` save/load, login script CLI, per-request `storageStatePath` in `POST /audit`, session refresh |
| **Issues (draft)** | #26 Playwright auth flow recorder, #27 storageState in audit orchestrator, #28 credential env vars |
| **Depends on** | Phase 8 |

### Phase 10 — Device Profiles

| Item | Description |
|------|-------------|
| **Goal** | Desktop, mobile, and tablet Lighthouse profiles |
| **Scope** | `formFactor` config per run, mobile/desktop/tablet emulation presets, separate reports per device (`homepage-mobile.html`) |
| **Status** | Implemented: `--devices`, `AUDIT_DEVICES`, and `POST /audit` `devices`; default remains `mobile` |
| **Issues (draft)** | #29 Mobile Lighthouse preset, #30 Tablet viewport, #31 Multi-device orchestrator |
| **Depends on** | Phase 8 |

### Phase 11 — Multi-Environment Support

| Item | Description |
|------|-------------|
| **Goal** | Named environment presets (dev, staging, production) |
| **Scope** | `config/environments.json`, base URL overrides, per-env sitemap URLs, env-specific thresholds |
| **Issues (draft)** | #32 Environment config schema, #33 POST /audit `environment` param |
| **Depends on** | Phase 8 |

### Phase 12 — Dashboard and History

| Item | Description |
|------|-------------|
| **Goal** | Web UI for historical runs, trends, and comparisons |
| **Scope** | React dashboard, SQLite index for run metadata, run comparison view, score trend charts |
| **Issues (draft)** | #34 SQLite run index, #35 Dashboard API routes, #36 Trend visualization |
| **Depends on** | Phase 8 |

### Phase 13 — Alerts and Notifications

| Item | Description |
|------|-------------|
| **Goal** | Notify team when scores drop below thresholds |
| **Scope** | Slack webhook, email (SMTP), Microsoft Teams; per-run and per-page alerts; configurable channels |
| **Issues (draft)** | #37 Slack notifier, #38 Email notifier, #39 Alert rules engine |
| **Depends on** | Phase 12 (recommended) or Phase 8 (minimal) |

---

## Quick Reference — Phase Status Tracker

| Phase | Name | Status | PR merged |
|-------|------|--------|-----------|
| 1 | Project Setup | `planned` | — |
| 2 | Playwright Setup | `planned` | — |
| 3 | Lighthouse Setup | `planned` | — |
| 3.5 | Class Refactor and Design Patterns | `done` | — |
| 4 | Sitemap Fetch and Parse | `done` | — |
| 5 | Audit Pipeline | `done` | — |
| 6 | Express API | `in-progress` | — |
| 7 | Resilience and Performance | `planned` | — |
| 8 | CI/CD Integration | `planned` | — |

_Update this table as phases complete._
