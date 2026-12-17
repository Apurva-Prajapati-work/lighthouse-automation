import type { IAuditRunRepository } from "../../core/interfaces/IAuditRunRepository";
import type { RunAuditOptions } from "../../types/audit";
import { assertPublicHttpUrl, SsrfBlockedError } from "../../utils/ssrf";
import { validateMaxPages, ValidationError } from "../../utils/validation";
import { formatTimestamp } from "../../utils/timestamp";
import { AuditConcurrencyLimiter } from "./AuditConcurrencyLimiter";
import { AuditOrchestrator } from "./AuditOrchestrator";
import { RunRegistry } from "./RunRegistry";

export interface StartAuditInput {
  sitemap: string;
  maxPages?: number;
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

const PERSISTED_AUDIT_FAILURE_MESSAGE = "Audit run failed";

export class StartAuditValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StartAuditValidationError";
  }
}

export class AuditQueueSaturatedError extends Error {
  constructor(message = "Audit queue is saturated. Try again later.") {
    super(message);
    this.name = "AuditQueueSaturatedError";
  }
}

export class StartAuditCommand {
  constructor(
    private readonly orchestrator: AuditOrchestrator,
    private readonly registry: RunRegistry,
    private readonly repository: IAuditRunRepository,
    private readonly concurrencyLimiter: AuditConcurrencyLimiter,
    private readonly configMaxPages: number
  ) {}

  async execute(input: StartAuditInput): Promise<StartAuditResult> {
    if (!this.concurrencyLimiter.tryAcquire()) {
      throw new AuditQueueSaturatedError();
    }

    const sitemapUrl = await this.validateSitemap(input.sitemap);
    const maxPages = this.validateMaxPages(input.maxPages);

    const startedAt = new Date();
    const runId = `run-${formatTimestamp(startedAt)}`;
    const startedAtIso = startedAt.toISOString();

    const meta = {
      runId,
      status: "running" as const,
      startedAt: startedAtIso,
      sitemap: sitemapUrl,
    };

    try {
      await this.repository.createRun(runId, meta);
      this.registry.register(meta);

      const options: RunAuditOptions = {
        runId,
        sitemapUrl,
        maxPages,
        include: input.filters?.include,
        exclude: input.filters?.exclude,
      };

      void this.runBackground(runId, options);

      return {
        status: "running",
        runId,
        reportLocation: `/reports/${runId}`,
      };
    } catch (error) {
      this.concurrencyLimiter.release();
      throw error;
    }
  }

  private async runBackground(runId: string, options: RunAuditOptions): Promise<void> {
    try {
      const summary = await this.orchestrator.run(options);

      if (summary.status === "failed") {
        await this.registry.markFailed(runId, PERSISTED_AUDIT_FAILURE_MESSAGE);
        return;
      }

      await this.registry.markCompleted(runId, summary.status);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(`[audit] background run ${runId} failed: ${message}`);

      try {
        await this.registry.markFailed(runId, PERSISTED_AUDIT_FAILURE_MESSAGE);
      } catch (updateError: unknown) {
        const updateMessage =
          updateError instanceof Error ? updateError.message : String(updateError);
        console.error(`[audit] failed to update meta for ${runId}: ${updateMessage}`);
      }
    } finally {
      this.concurrencyLimiter.release();
    }
  }

  private async validateSitemap(sitemap: string): Promise<string> {
    if (!sitemap || typeof sitemap !== "string" || !sitemap.trim()) {
      throw new StartAuditValidationError("Missing or empty sitemap URL");
    }

    try {
      const parsed = await assertPublicHttpUrl(sitemap.trim());
      return parsed.toString();
    } catch (error: unknown) {
      if (error instanceof SsrfBlockedError) {
        throw new StartAuditValidationError(error.message);
      }

      if (error instanceof StartAuditValidationError) {
        throw error;
      }

      throw new StartAuditValidationError(`Invalid sitemap URL: ${sitemap}`);
    }
  }

  private validateMaxPages(maxPages: number | undefined): number | undefined {
    try {
      return validateMaxPages(maxPages, this.configMaxPages);
    } catch (error: unknown) {
      if (error instanceof ValidationError) {
        throw new StartAuditValidationError(error.message);
      }

      throw error;
    }
  }
}