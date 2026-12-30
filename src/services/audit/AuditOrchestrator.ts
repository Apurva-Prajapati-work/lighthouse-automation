import type { IAuditRunRepository } from "../../core/interfaces/IAuditRunRepository";
import type { IReportWriter } from "../../core/interfaces/IReportWriter";
import { LighthouseAuditor } from "../lighthouse/LighthouseAuditor";
import { DeviceProfileFactory } from "../lighthouse/devices/DeviceProfileFactory";
import { SitemapService } from "../sitemap/SitemapService";
import type {
  AuditFailure,
  AuditPageResult,
  AuditSummary,
  DeviceAuditResult,
  RunAuditOptions,
} from "../../types/audit";
import type { DeviceName } from "../../types/device";
import { formatTimestamp } from "../../utils/timestamp";
import { deviceSlug, uniqueSlug, urlToSlug } from "../../utils/url-slug";
import { SummaryBuilder } from "./SummaryBuilder";

export class AuditOrchestrator {
  constructor(
    private readonly sitemapService: SitemapService,
    private readonly lighthouseAuditor: LighthouseAuditor,
    private readonly reportWriter: IReportWriter,
    private readonly summaryBuilder: SummaryBuilder,
    private readonly repository: IAuditRunRepository,
    private readonly deviceProfileFactory: DeviceProfileFactory,
    private readonly defaultDevices: DeviceName[]
  ) {}

  async run(options: RunAuditOptions): Promise<AuditSummary> {
    const urls = await this.resolveUrls(options);
    const devices = options.devices ?? this.defaultDevices;
    const profiles = this.deviceProfileFactory.resolve(devices);
    const startedAt = new Date();
    const runId = options.runId ?? `run-${formatTimestamp(startedAt)}`;
    const startedAtIso = startedAt.toISOString();

    if (!options.runId) {
      await this.repository.createRun(runId, {
        runId,
        status: "running",
        startedAt: startedAtIso,
        sitemap: options.sitemapUrl,
        devices,
      });
    }

    const runDir = this.repository.getRunDir(runId);
    const usedSlugs = new Set<string>();
    const pagesByUrl = new Map<string, AuditPageResult>();
    const failures: AuditFailure[] = [];

    for (const url of urls) {
      const baseSlug = uniqueSlug(urlToSlug(url), usedSlugs);

      for (const profile of profiles) {
        const device = profile.getName();
        const slug = deviceSlug(baseSlug, device);

        try {
          const result = await this.lighthouseAuditor.audit(url, profile);
          const reports = await this.reportWriter.writeReports(runDir, result, slug);
          const deviceResult: DeviceAuditResult = {
            device,
            slug: reports.slug,
            status: "success",
            scores: result.scores,
            webVitals: result.webVitals,
            reportPaths: {
              html: `${reports.slug}.html`,
              json: `${reports.slug}.json`,
            },
          };

          const page = pagesByUrl.get(url) ?? { url, devices: {} };
          page.devices[device] = deviceResult;
          pagesByUrl.set(url, page);
        } catch (error: unknown) {
          const message = error instanceof Error ? error.message : String(error);
          failures.push({ url, device, slug, error: message });
        }
      }
    }

    const summary = this.summaryBuilder.build({
      runId,
      startedAt: startedAtIso,
      completedAt: new Date().toISOString(),
      sitemap: options.sitemapUrl,
      devices,
      pages: [...pagesByUrl.values()],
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
