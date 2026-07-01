import path from "path";
import { loadEnvConfig, type EnvConfig } from "../config/env";
import type { WrittenAuditReports } from "../core/interfaces/IReportWriter";
import { BrowserManager } from "../services/browser/BrowserManager";
import { LighthouseAuditor } from "../services/lighthouse/LighthouseAuditor";
import { ReportWriter } from "../services/lighthouse/ReportWriter";
import {
  SitemapFetcher,
  SitemapParser,
  SitemapService,
} from "../services/sitemap";
import type { LighthouseResult } from "../types/lighthouse";
import type { SitemapDiscoverOptions } from "../types/sitemap";
import { formatTimestamp } from "../utils/timestamp";

export interface AuditUrlResult {
  result: LighthouseResult;
  reports: WrittenAuditReports;
  outputDir: string;
}

export class ServiceFactory {
  private browserManager?: BrowserManager;
  private lighthouseAuditor?: LighthouseAuditor;
  private reportWriter?: ReportWriter;
  private sitemapFetcher?: SitemapFetcher;
  private sitemapParser?: SitemapParser;
  private sitemapService?: SitemapService;

  constructor(private readonly config: EnvConfig) {}

  static create(): ServiceFactory {
    return new ServiceFactory(loadEnvConfig());
  }

  getConfig(): EnvConfig {
    return this.config;
  }

  getBrowserManager(): BrowserManager {
    if (!this.browserManager) {
      this.browserManager = new BrowserManager(this.config);
    }

    return this.browserManager;
  }

  getLighthouseAuditor(): LighthouseAuditor {
    if (!this.lighthouseAuditor) {
      this.lighthouseAuditor = new LighthouseAuditor(this.getBrowserManager());
    }

    return this.lighthouseAuditor;
  }

  getReportWriter(): ReportWriter {
    if (!this.reportWriter) {
      this.reportWriter = new ReportWriter();
    }

    return this.reportWriter;
  }

  async auditUrl(url: string): Promise<AuditUrlResult> {
    const outputDir = path.join(
      this.config.reportsDir,
      `manual-${formatTimestamp(new Date())}`
    );

    const result = await this.getLighthouseAuditor().audit(url);
    const reports = await this.getReportWriter().writeReports(outputDir, result);

    return { result, reports, outputDir };
  }

  getSitemapFetcher(): SitemapFetcher {
    if (!this.sitemapFetcher) {
      this.sitemapFetcher = new SitemapFetcher(this.config.sitemapFetchTimeoutMs);
    }

    return this.sitemapFetcher;
  }

  getSitemapParser(): SitemapParser {
    if (!this.sitemapParser) {
      this.sitemapParser = new SitemapParser();
    }

    return this.sitemapParser;
  }

  getSitemapService(): SitemapService {
    if (!this.sitemapService) {
      this.sitemapService = new SitemapService(
        this.getSitemapFetcher(),
        this.getSitemapParser(),
        this.config.maxPages
      );
    }

    return this.sitemapService;
  }

  async parseSitemap(
    url: string,
    options: SitemapDiscoverOptions = {}
  ): Promise<string[]> {
    return this.getSitemapService().discoverUrls(url, options);
  }
}
