import type {
  AuditPageResult,
  AuditSummary,
  DeviceAverages,
  SummaryBuilderInput,
} from "../../types/audit";
import type { DeviceName } from "../../types/device";
import type { CategoryScores } from "../../types/lighthouse";

export class SummaryBuilder {
  build(input: SummaryBuilderInput): AuditSummary {
    const { runId, startedAt, completedAt, sitemap, devices, pages, failures } = input;
    const testedUrls = new Set<string>([
      ...pages.map((page) => page.url),
      ...failures.map((failure) => failure.url),
    ]);
    const failedUrls = new Set(failures.map((failure) => failure.url));
    const successfulAudits = this.collectSuccessfulAudits(pages);
    const auditsFailed = failures.length;
    const auditsTested = successfulAudits.length + auditsFailed;

    let status: AuditSummary["status"];

    if (successfulAudits.length === 0) {
      status = "failed";
    } else if (failures.length > 0) {
      status = "completed_with_errors";
    } else {
      status = "completed";
    }

    const overall = this.averageScores(successfulAudits.map((audit) => audit.scores));
    const averages: Partial<Record<DeviceName, DeviceAverages>> = {};

    for (const device of devices) {
      const deviceScores = successfulAudits
        .filter((audit) => audit.device === device)
        .map((audit) => audit.scores);

      if (deviceScores.length > 0) {
        averages[device] = this.averageScores(deviceScores);
      }
    }

    return {
      runId,
      status,
      startedAt,
      completedAt,
      sitemap,
      devices,
      pagesTested: testedUrls.size,
      pagesFailed: failedUrls.size,
      auditsTested,
      auditsFailed,
      averagePerformance: overall.performance,
      averageAccessibility: overall.accessibility,
      averageSEO: overall.seo,
      averageBestPractices: overall.bestPractices,
      averages,
      pages,
      failures,
    };
  }

  private collectSuccessfulAudits(pages: AuditPageResult[]): Array<{
    device: DeviceName;
    scores: CategoryScores;
  }> {
    const audits: Array<{ device: DeviceName; scores: CategoryScores }> = [];

    for (const page of pages) {
      for (const result of Object.values(page.devices)) {
        if (result) {
          audits.push({ device: result.device, scores: result.scores });
        }
      }
    }

    return audits;
  }

  private averageScores(scores: CategoryScores[]): DeviceAverages {
    return {
      performance: this.average(scores.map((score) => score.performance)),
      accessibility: this.average(scores.map((score) => score.accessibility)),
      seo: this.average(scores.map((score) => score.seo)),
      bestPractices: this.average(scores.map((score) => score.bestPractices)),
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
