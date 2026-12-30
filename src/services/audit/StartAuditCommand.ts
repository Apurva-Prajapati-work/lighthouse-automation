import type { IAuditRunRepository } from "../../core/interfaces/IAuditRunRepository";
import type { RunAuditOptions } from "../../types/audit";
import type { DeviceName } from "../../types/device";
import { formatTimestamp } from "../../utils/timestamp";
import { DeviceProfileFactory } from "../lighthouse/devices/DeviceProfileFactory";
import { AuditOrchestrator } from "./AuditOrchestrator";
import { RunRegistry } from "./RunRegistry";

export interface StartAuditInput {
  sitemap: string;
  maxPages?: number;
  devices?: string[];
  filters?: {
    include?: string[];
    exclude?: string[];
  };
}

export interface StartAuditResult {
  status: "running";
  runId: string;
  reportLocation: string;
}

export class StartAuditValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StartAuditValidationError";
  }
}

export class StartAuditCommand {
  constructor(
    private readonly orchestrator: AuditOrchestrator,
    private readonly registry: RunRegistry,
    private readonly repository: IAuditRunRepository,
    private readonly deviceProfileFactory: DeviceProfileFactory,
    private readonly defaultDevices: DeviceName[]
  ) {}

  async execute(input: StartAuditInput): Promise<StartAuditResult> {
    const sitemapUrl = this.validateSitemap(input.sitemap);
    const maxPages = this.validateMaxPages(input.maxPages);
    const devices = this.validateDevices(input.devices);

    const startedAt = new Date();
    const runId = `run-${formatTimestamp(startedAt)}`;
    const startedAtIso = startedAt.toISOString();

    const meta = {
      runId,
      status: "running" as const,
      startedAt: startedAtIso,
      sitemap: sitemapUrl,
      devices,
    };

    await this.repository.createRun(runId, meta);
    this.registry.register(meta);

    const options: RunAuditOptions = {
      runId,
      sitemapUrl,
      maxPages,
      devices,
      include: input.filters?.include,
      exclude: input.filters?.exclude,
    };

    void this.runBackground(runId, options);

    return {
      status: "running",
      runId,
      reportLocation: `/reports/${runId}`,
    };
  }

  private async runBackground(runId: string, options: RunAuditOptions): Promise<void> {
    try {
      const summary = await this.orchestrator.run(options);

      if (summary.status === "failed") {
        await this.registry.markFailed(runId, "All page audits failed");
        return;
      }

      await this.registry.markCompleted(runId, summary.status);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(`[audit] background run ${runId} failed: ${message}`);

      try {
        await this.registry.markFailed(runId, message);
      } catch (updateError: unknown) {
        const updateMessage =
          updateError instanceof Error ? updateError.message : String(updateError);
        console.error(`[audit] failed to update meta for ${runId}: ${updateMessage}`);
      }
    }
  }

  private validateSitemap(sitemap: string): string {
    if (!sitemap || typeof sitemap !== "string" || !sitemap.trim()) {
      throw new StartAuditValidationError("Missing or empty sitemap URL");
    }

    try {
      const parsed = new URL(sitemap.trim());

      if (!["http:", "https:"].includes(parsed.protocol)) {
        throw new StartAuditValidationError(
          `Unsupported sitemap protocol: ${parsed.protocol}`
        );
      }

      return parsed.toString();
    } catch (error: unknown) {
      if (error instanceof StartAuditValidationError) {
        throw error;
      }

      throw new StartAuditValidationError(`Invalid sitemap URL: ${sitemap}`);
    }
  }

  private validateMaxPages(maxPages: number | undefined): number | undefined {
    if (maxPages === undefined) {
      return undefined;
    }

    if (!Number.isInteger(maxPages) || maxPages < 1) {
      throw new StartAuditValidationError(
        `Invalid maxPages value: ${maxPages}. Must be a positive integer.`
      );
    }

    return maxPages;
  }

  private validateDevices(devices: string[] | undefined): DeviceName[] {
    try {
      return this.deviceProfileFactory.parse(devices, this.defaultDevices);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      throw new StartAuditValidationError(message);
    }
  }
}
