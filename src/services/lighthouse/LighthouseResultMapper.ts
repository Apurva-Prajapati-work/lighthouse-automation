import type { DeviceName } from "../../types/device";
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

export interface LighthouseReport {
  categories: LighthouseCategories;
  audits: LighthouseAudits;
  requestedUrl?: string;
  finalUrl?: string;
}

export class LighthouseResultMapper {
  validateUrl(url: string): URL {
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

  map(
    lhr: LighthouseReport,
    auditUrl: string,
    rawLhr: Record<string, unknown>,
    device: DeviceName
  ): LighthouseResult {
    return {
      url: lhr.finalUrl ?? lhr.requestedUrl ?? auditUrl,
      device,
      timestamp: new Date().toISOString(),
      scores: this.extractScores(lhr),
      webVitals: this.extractWebVitals(lhr),
      lhr: rawLhr,
    };
  }

  private roundScore(score: number | null | undefined): number {
    if (score === null || score === undefined) {
      return 0;
    }

    return Math.round(score * 100);
  }

  private extractScores(lhr: LighthouseReport): CategoryScores {
    return {
      performance: this.roundScore(lhr.categories.performance?.score),
      accessibility: this.roundScore(lhr.categories.accessibility?.score),
      seo: this.roundScore(lhr.categories.seo?.score),
      bestPractices: this.roundScore(lhr.categories["best-practices"]?.score),
    };
  }

  private getAuditNumeric(audits: LighthouseAudits, auditId: string): number {
    return audits[auditId]?.numericValue ?? 0;
  }

  private extractWebVitals(lhr: LighthouseReport): WebVitals {
    const vitals: WebVitals = {
      lcp: this.getAuditNumeric(lhr.audits, "largest-contentful-paint"),
      cls: this.getAuditNumeric(lhr.audits, "cumulative-layout-shift"),
      tbt: this.getAuditNumeric(lhr.audits, "total-blocking-time"),
    };

    const inp = this.getAuditNumeric(lhr.audits, "interaction-to-next-paint");
    if (inp > 0) {
      vitals.inp = inp;
    }

    return vitals;
  }
}
