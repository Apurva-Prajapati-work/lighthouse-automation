import path from "path";
import { loadEnvConfig, type EnvConfig } from "../config/env";
import type { WrittenAuditReports } from "../core/interfaces/IReportWriter";
import { AuditController } from "../controllers/AuditController";
import { FileSystemAuditRunRepository } from "../repositories/FileSystemAuditRunRepository";
import {
  AuditConcurrencyLimiter,
  AuditOrchestrator,
  RunRegistry,
  StartAuditCommand,
  SummaryBuilder,
} from "../services/audit";
import { BrowserManager } from "../services/browser/BrowserManager";
import { LighthouseAuditor } from "../services/lighthouse/LighthouseAuditor";
import { ReportWriter } from "../services/lighthouse/ReportWriter";
import {
  SitemapFetcher,
  SitemapParser,
  SitemapService,
} from "../services/sitemap";
import type { AuditSummary, RunAuditOptions } from "../types/audit";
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
  private auditRunRepository?: FileSystemAuditRunRepository;
  private summaryBuilder?: SummaryBuilder;
  private auditOrchestrator?: AuditOrchestrator;
  private runRegistry?: RunRegistry;
  private startAuditCommand?: StartAuditCommand;
  private auditController?: AuditController;
  private auditConcurrencyLimiter?: AuditConcurrencyLimiter;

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
      this.sitemapFetcher = new SitemapFetcher(
        this.config.sitemapFetchTimeoutMs,
        this.config.sitemapMaxBytes
      );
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

  getAuditRunRepository(): FileSystemAuditRunRepository {
    if (!this.auditRunRepository) {
      this.auditRunRepository = new FileSystemAuditRunRepository(this.config.reportsDir);
    }

    return this.auditRunRepository;
  }

  getSummaryBuilder(): SummaryBuilder {
    if (!this.summaryBuilder) {
      this.summaryBuilder = new SummaryBuilder();
    }

    return this.summaryBuilder;
  }

  getAuditOrchestrator(): AuditOrchestrator {
    if (!this.auditOrchestrator) {
      this.auditOrchestrator = new AuditOrchestrator(
        this.getSitemapService(),
        this.getLighthouseAuditor(),
        this.getReportWriter(),
        this.getSummaryBuilder(),
        this.getAuditRunRepository()
      );
    }

    return this.auditOrchestrator;
  }

  async runAudit(options: RunAuditOptions): Promise<AuditSummary> {
    return this.getAuditOrchestrator().run(options);
  }

  getRunRegistry(): RunRegistry {
    if (!this.runRegistry) {
      this.runRegistry = new RunRegistry(this.getAuditRunRepository());
    }

    return this.runRegistry;
  }

  getAuditConcurrencyLimiter(): AuditConcurrencyLimiter {
    if (!this.auditConcurrencyLimiter) {
      this.auditConcurrencyLimiter = new AuditConcurrencyLimiter(
        this.config.maxConcurrentAudits
      );
    }

    return this.auditConcurrencyLimiter;
  }

  getStartAuditCommand(): StartAuditCommand {
    if (!this.startAuditCommand) {
      this.startAuditCommand = new StartAuditCommand(
        this.getAuditOrchestrator(),
        this.getRunRegistry(),
        this.getAuditRunRepository(),
        this.getAuditConcurrencyLimiter(),
        this.config.maxPages
      );
    }

    return this.startAuditCommand;
  }

  getAuditController(): AuditController {
    if (!this.auditController) {
      this.auditController = new AuditController(this.getStartAuditCommand());
    }

    return this.auditController;
  }
}
