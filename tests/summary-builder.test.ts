import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { SummaryBuilder } from "../src/services/audit/SummaryBuilder";
import type { AuditFailure, AuditPageResult } from "../src/types/audit";

function page(overrides: Partial<AuditPageResult> = {}): AuditPageResult {
  return {
    url: "https://example.com/",
    slug: "homepage",
    status: "success",
    scores: {
      performance: 90,
      accessibility: 95,
      seo: 100,
      bestPractices: 85,
    },
    webVitals: { lcp: 1000, cls: 0.01, tbt: 100 },
    reportPaths: { html: "homepage.html", json: "homepage.json" },
    ...overrides,
  };
}

describe("SummaryBuilder", () => {
  const builder = new SummaryBuilder();

  it("marks completed when all pages succeed", () => {
    const summary = builder.build({
      runId: "run-1",
      startedAt: "2025-01-01T00:00:00.000Z",
      completedAt: "2025-01-01T00:01:00.000Z",
      pages: [page(), page({ url: "https://example.com/about", slug: "about", scores: {
        performance: 80,
        accessibility: 85,
        seo: 90,
        bestPractices: 95,
      } })],
      failures: [],
    });

    assert.equal(summary.status, "completed");
    assert.equal(summary.pagesTested, 2);
    assert.equal(summary.pagesFailed, 0);
    assert.equal(summary.averagePerformance, 85);
    assert.equal(summary.averageAccessibility, 90);
    assert.equal(summary.averageSEO, 95);
    assert.equal(summary.averageBestPractices, 90);
  });

  it("marks completed_with_errors when some pages fail", () => {
    const failures: AuditFailure[] = [
      { url: "https://example.com/broken", slug: "broken", error: "timeout" },
    ];

    const summary = builder.build({
      runId: "run-2",
      startedAt: "2025-01-01T00:00:00.000Z",
      completedAt: "2025-01-01T00:01:00.000Z",
      pages: [page()],
      failures,
    });

    assert.equal(summary.status, "completed_with_errors");
    assert.equal(summary.pagesTested, 2);
    assert.equal(summary.pagesFailed, 1);
  });

  it("marks failed when zero pages succeed", () => {
    const summary = builder.build({
      runId: "run-3",
      startedAt: "2025-01-01T00:00:00.000Z",
      completedAt: "2025-01-01T00:01:00.000Z",
      pages: [],
      failures: [{ url: "https://example.com/broken", slug: "broken", error: "boom" }],
    });

    assert.equal(summary.status, "failed");
    assert.equal(summary.averagePerformance, 0);
    assert.equal(summary.pagesFailed, 1);
  });
});
