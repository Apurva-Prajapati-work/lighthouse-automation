import type {
  AuditSummary,
  SummaryBuilderInput,
} from "../../types/audit";

export class SummaryBuilder {
  build(input: SummaryBuilderInput): AuditSummary {
    const { runId, startedAt, completedAt, sitemap, pages, failures } = input;
    const pagesTested = pages.length + failures.length;
    const pagesFailed = failures.length;

    let status: AuditSummary["status"];

    if (pages.length === 0) {
      status = "failed";
    } else if (failures.length > 0) {
      status = "completed_with_errors";
    } else {
      status = "completed";
    }

    const averagePerformance = this.average(pages.map((page) => page.scores.performance));
    const averageAccessibility = this.average(pages.map((page) => page.scores.accessibility));
    const averageSEO = this.average(pages.map((page) => page.scores.seo));
    const averageBestPractices = this.average(pages.map((page) => page.scores.bestPractices));

    return {
      runId,
      status,
      startedAt,
      completedAt,
      sitemap,
      pagesTested,
      pagesFailed,
      averagePerformance,
      averageAccessibility,
      averageSEO,
      averageBestPractices,
      pages,
      failures,
    };
  }

  private average(values: number[]): number {
    if (values.length === 0) {
      return 0;
    }

    const sum = values.reduce((total, value) => total + value, 0);
    return Math.round(sum / values.length);
  }
}
