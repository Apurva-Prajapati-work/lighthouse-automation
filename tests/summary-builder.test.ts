import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { SummaryBuilder } from "../src/services/audit/SummaryBuilder";
import type { AuditFailure, AuditPageResult, DeviceAuditResult } from "../src/types/audit";
import type { DeviceName } from "../src/types/device";

function deviceResult(
  device: DeviceName,
  overrides: Partial<DeviceAuditResult> = {}
): DeviceAuditResult {
  return {
    device,
    slug: `homepage-${device}`,
    status: "success",
    scores: {
      performance: 90,
      accessibility: 95,
      seo: 100,
      bestPractices: 85,
    },
    webVitals: { lcp: 1000, cls: 0.01, tbt: 100 },
    reportPaths: { html: `homepage-${device}.html`, json: `homepage-${device}.json` },
    ...overrides,
  };
}

function page(overrides: Partial<AuditPageResult> = {}): AuditPageResult {
  return {
    url: "https://example.com/",
    devices: {
      mobile: deviceResult("mobile"),
    },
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
      devices: ["mobile"],
      pages: [
        page(),
        page({
          url: "https://example.com/about",
          devices: {
            mobile: deviceResult("mobile", {
              slug: "about-mobile",
              scores: {
                performance: 80,
                accessibility: 85,
                seo: 90,
                bestPractices: 95,
              },
              reportPaths: { html: "about-mobile.html", json: "about-mobile.json" },
            }),
          },
        }),
      ],
      failures: [],
    });

    assert.equal(summary.status, "completed");
    assert.equal(summary.pagesTested, 2);
    assert.equal(summary.pagesFailed, 0);
    assert.equal(summary.auditsTested, 2);
    assert.equal(summary.auditsFailed, 0);
    assert.equal(summary.averagePerformance, 85);
    assert.equal(summary.averageAccessibility, 90);
    assert.equal(summary.averageSEO, 95);
    assert.equal(summary.averageBestPractices, 90);
    assert.equal(summary.averages.mobile?.performance, 85);
  });

  it("averages scores per device", () => {
    const summary = builder.build({
      runId: "run-devices",
      startedAt: "2025-01-01T00:00:00.000Z",
      completedAt: "2025-01-01T00:01:00.000Z",
      devices: ["mobile", "desktop"],
      pages: [
        page({
          devices: {
            mobile: deviceResult("mobile", {
              scores: { performance: 70, accessibility: 90, seo: 80, bestPractices: 60 },
            }),
            desktop: deviceResult("desktop", {
              scores: { performance: 90, accessibility: 100, seo: 100, bestPractices: 80 },
            }),
          },
        }),
      ],
      failures: [],
    });

    assert.equal(summary.auditsTested, 2);
    assert.equal(summary.averages.mobile?.performance, 70);
    assert.equal(summary.averages.desktop?.performance, 90);
    assert.equal(summary.averagePerformance, 80);
  });

  it("marks completed_with_errors when some pages fail", () => {
    const failures: AuditFailure[] = [
      { url: "https://example.com/broken", device: "mobile", slug: "broken-mobile", error: "timeout" },
    ];

    const summary = builder.build({
      runId: "run-2",
      startedAt: "2025-01-01T00:00:00.000Z",
      completedAt: "2025-01-01T00:01:00.000Z",
      devices: ["mobile"],
      pages: [page()],
      failures,
    });

    assert.equal(summary.status, "completed_with_errors");
    assert.equal(summary.pagesTested, 2);
    assert.equal(summary.pagesFailed, 1);
    assert.equal(summary.auditsFailed, 1);
  });

  it("marks failed when zero pages succeed", () => {
    const summary = builder.build({
      runId: "run-3",
      startedAt: "2025-01-01T00:00:00.000Z",
      completedAt: "2025-01-01T00:01:00.000Z",
      devices: ["mobile"],
      pages: [],
      failures: [{ url: "https://example.com/broken", device: "mobile", slug: "broken-mobile", error: "boom" }],
    });

    assert.equal(summary.status, "failed");
    assert.equal(summary.averagePerformance, 0);
    assert.equal(summary.pagesFailed, 1);
    assert.equal(summary.auditsFailed, 1);
  });
});
