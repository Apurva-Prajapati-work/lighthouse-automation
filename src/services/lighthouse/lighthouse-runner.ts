import { getCdpPort, launchBrowser } from "../browser";
import type { CategoryScores, LighthouseResult, WebVitals } from "../../types/lighthouse";

interface LighthouseAudit {
  numericValue?: number;
}

interface LighthouseCategory {
  score?: number | null;
}

interface LighthouseCategories {
  performance?: LighthouseCategory;
  accessibility?: LighthouseCategory;
  seo?: LighthouseCategory;
  "best-practices"?: LighthouseCategory;
}

interface LighthouseAudits {
  [auditId: string]: LighthouseAudit | undefined;
}

interface LighthouseReport {
  categories: LighthouseCategories;
  audits: LighthouseAudits;
  requestedUrl?: string;
  finalUrl?: string;
}

function roundScore(score: number | null | undefined): number {
  if (score === null || score === undefined) {
    return 0;
  }

  return Math.round(score * 100);
}

function extractScores(lhr: LighthouseReport): CategoryScores {
  return {
    performance: roundScore(lhr.categories.performance?.score),
    accessibility: roundScore(lhr.categories.accessibility?.score),
    seo: roundScore(lhr.categories.seo?.score),
    bestPractices: roundScore(lhr.categories["best-practices"]?.score),
  };
}

function getAuditNumeric(audits: LighthouseAudits, auditId: string): number {
  return audits[auditId]?.numericValue ?? 0;
}

function extractWebVitals(lhr: LighthouseReport): WebVitals {
  const vitals: WebVitals = {
    lcp: getAuditNumeric(lhr.audits, "largest-contentful-paint"),
    cls: getAuditNumeric(lhr.audits, "cumulative-layout-shift"),
    tbt: getAuditNumeric(lhr.audits, "total-blocking-time"),
  };

  const inp = getAuditNumeric(lhr.audits, "interaction-to-next-paint");
  if (inp > 0) {
    vitals.inp = inp;
  }

  return vitals;
}

function validateUrl(url: string): URL {
  try {
    const parsed = new URL(url);

    if (!["http:", "https:"].includes(parsed.protocol)) {
      throw new Error(`Unsupported protocol: ${parsed.protocol}`);
    }

    return parsed;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Invalid audit URL "${url}": ${message}`, { cause: error });
  }
}

export async function runLighthouseAudit(url: string): Promise<LighthouseResult> {
  const parsedUrl = validateUrl(url);
  const auditUrl = parsedUrl.toString();

  await launchBrowser();
  const port = getCdpPort();

  const { default: lighthouse } = await import("lighthouse");

  let runnerResult;

  try {
    runnerResult = await lighthouse(auditUrl, {
      port,
      output: "json",
      logLevel: "error",
      onlyCategories: ["performance", "accessibility", "seo", "best-practices"],
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(
      `Lighthouse audit failed for ${auditUrl} on CDP port ${port}: ${message}`,
      { cause: error }
    );
  }

  if (!runnerResult?.lhr) {
    throw new Error(`Lighthouse returned no report for ${auditUrl}`);
  }

  const lhr = runnerResult.lhr as unknown as LighthouseReport;
  const timestamp = new Date().toISOString();

  return {
    url: lhr.finalUrl ?? lhr.requestedUrl ?? auditUrl,
    timestamp,
    scores: extractScores(lhr),
    webVitals: extractWebVitals(lhr),
    lhr: runnerResult.lhr as unknown as Record<string, unknown>,
  };
}
