import type { IAuditRunRepository } from "../../core/interfaces/IAuditRunRepository";
import type { IReportWriter } from "../../core/interfaces/IReportWriter";
import { LighthouseAuditor } from "../lighthouse/LighthouseAuditor";
import { SitemapService } from "../sitemap/SitemapService";
import type {
  AuditFailure,
  AuditPageResult,
  AuditSummary,
  RunAuditOptions,
} from "../../types/audit";
import { assertPublicHttpUrl, SsrfBlockedError } from "../../utils/ssrf";
import { formatTimestamp } from "../../utils/timestamp";
import { uniqueSlug, urlToSlug } from "../../utils/url-slug";
import { SummaryBuilder } from "./SummaryBuilder";

export class AuditOrchestrator {
  constructor(
    private readonly sitemapService: SitemapService,
    private readonly lighthouseAuditor: LighthouseAuditor,
    private readonly reportWriter: IReportWriter,
    private readonly summaryBuilder: SummaryBuilder,
    private readonly repository: IAuditRunRepository
  ) {}

  async run(options: RunAuditOptions): Promise<AuditSummary> {
    const urls = await this.resolveUrls(options);
    const startedAt = new Date();
    const runId = options.runId ?? `run-${formatTimestamp(startedAt)}`;
    const startedAtIso = startedAt.toISOString();

    if (!options.runId) {
      await this.repository.createRun(runId, {
        runId,
        status: "running",
        startedAt: startedAtIso,
        sitemap: options.sitemapUrl,
      });
    }

    const runDir = this.repository.getRunDir(runId);
    const usedSlugs = new Set<string>();
    const pages: AuditPageResult[] = [];
    const failures: AuditFailure[] = [];

    for (const url of urls) {
      const slug = uniqueSlug(urlToSlug(url), usedSlugs);

      try {
        await assertPublicHttpUrl(url);
      } catch (error: unknown) {
        const message =
          error instanceof SsrfBlockedError
            ? error.message
            : "URL blocked by egress policy";
        failures.push({ url, slug, error: message });
        continue;
      }

      try {
        const result = await this.lighthouseAuditor.audit(url);
        const reports = await this.reportWriter.writeReports(runDir, result, slug);

        pages.push({
          url,
          slug: reports.slug,
          status: "success",
          scores: result.scores,
          webVitals: result.webVitals,
          reportPaths: {
            html: `${reports.slug}.html`,
            json: `${reports.slug}.json`,
          },
        });
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : String(error);
        failures.push({ url, slug, error: message });
      }
    }

    const summary = this.summaryBuilder.build({
      runId,
      startedAt: startedAtIso,
      completedAt: new Date().toISOString(),
      sitemap: options.sitemapUrl,
      pages,
      failures,
    });

    await this.repository.writeSummary(runId, summary);
    return summary;
  }

  private async resolveUrls(options: RunAuditOptions): Promise<string[]> {
    const hasUrls = options.urls !== undefined && options.urls.length > 0;
    const hasSitemap = Boolean(options.sitemapUrl);

    if (hasUrls && hasSitemap) {
      throw new Error("Provide either --sitemap or --urls, not both.");
    }

    if (hasUrls) {
      return options.urls as string[];
    }

    if (hasSitemap) {
      return this.sitemapService.discoverUrls(options.sitemapUrl as string, {
        maxPages: options.maxPages,
        include: options.include,
        exclude: options.exclude,
      });
    }

    throw new Error(
      "Missing audit target. Provide --sitemap=<url> or --urls=<url1,url2>"
    );
  }
}
