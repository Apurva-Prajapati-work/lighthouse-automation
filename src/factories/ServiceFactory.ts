import path from "path";
import { loadEnvConfig, type EnvConfig } from "../config/env";
import type { WrittenAuditReports } from "../core/interfaces/IReportWriter";
import { AuditController } from "../controllers/AuditController";
import { FileSystemAuditRunRepository } from "../repositories/FileSystemAuditRunRepository";
import {
  AuditOrchestrator,
  RunRegistry,
  StartAuditCommand,
  SummaryBuilder,
} from "../services/audit";
import { BrowserManager } from "../services/browser/BrowserManager";
import { LighthouseAuditor } from "../services/lighthouse/LighthouseAuditor";
import { ReportWriter } from "../services/lighthouse/ReportWriter";
import { DeviceProfileFactory } from "../services/lighthouse/devices/DeviceProfileFactory";
import {
  SitemapFetcher,
  SitemapParser,
  SitemapService,
} from "../services/sitemap";
import type { AuditSummary, RunAuditOptions } from "../types/audit";
import type { DeviceName } from "../types/device";
import type { LighthouseResult } from "../types/lighthouse";
import type { SitemapDiscoverOptions } from "../types/sitemap";
import { deviceSlug, urlToSlug } from "../utils/url-slug";
import { formatTimestamp } from "../utils/timestamp";

export interface AuditUrlDeviceResult {
  result: LighthouseResult;
  reports: WrittenAuditReports;
}

export interface AuditUrlResult {
  results: AuditUrlDeviceResult[];
  outputDir: string;
}

export class ServiceFactory {
  private browserManager?: BrowserManager;
  private lighthouseAuditor?: LighthouseAuditor;
  private reportWriter?: ReportWriter;
  private deviceProfileFactory?: DeviceProfileFactory;
  private sitemapFetcher?: SitemapFetcher;
  private sitemapParser?: SitemapParser;
  private sitemapService?: SitemapService;
  private auditRunRepository?: FileSystemAuditRunRepository;
  private summaryBuilder?: SummaryBuilder;
  private auditOrchestrator?: AuditOrchestrator;
  private runRegistry?: RunRegistry;
  private startAuditCommand?: StartAuditCommand;
  private auditController?: AuditController;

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

  getDeviceProfileFactory(): DeviceProfileFactory {
    if (!this.deviceProfileFactory) {
      this.deviceProfileFactory = new DeviceProfileFactory();
    }

    return this.deviceProfileFactory;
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

  async auditUrl(url: string, devices?: DeviceName[]): Promise<AuditUrlResult> {
    const outputDir = path.join(
      this.config.reportsDir,
      `manual-${formatTimestamp(new Date())}`
    );
    const resolvedDevices = devices ?? this.config.auditDevices;
    const profiles = this.getDeviceProfileFactory().resolve(resolvedDevices);
    const results: AuditUrlDeviceResult[] = [];
    const baseSlug = urlToSlug(url);

    for (const profile of profiles) {
      const result = await this.getLighthouseAuditor().audit(url, profile);
      const reports = await this.getReportWriter().writeReports(
        outputDir,
        result,
        deviceSlug(baseSlug, profile.getName())
      );
      results.push({ result, reports });
    }

    return { results, outputDir };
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
        this.getAuditRunRepository(),
        this.getDeviceProfileFactory(),
        this.config.auditDevices
      );
    }

    return this.auditOrchestrator;
  }

  async runAudit(options: RunAuditOptions): Promise<AuditSummary> {
    const devices =
      options.devices ??
      this.getDeviceProfileFactory().parse(undefined, this.config.auditDevices);

    return this.getAuditOrchestrator().run({
      ...options,
      devices,
    });
  }

  getRunRegistry(): RunRegistry {
    if (!this.runRegistry) {
      this.runRegistry = new RunRegistry(this.getAuditRunRepository());
    }

    return this.runRegistry;
  }

  getStartAuditCommand(): StartAuditCommand {
    if (!this.startAuditCommand) {
      this.startAuditCommand = new StartAuditCommand(
        this.getAuditOrchestrator(),
        this.getRunRegistry(),
        this.getAuditRunRepository(),
        this.getDeviceProfileFactory(),
        this.config.auditDevices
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
