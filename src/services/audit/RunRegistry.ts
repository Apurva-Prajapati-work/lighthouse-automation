import type { IAuditRunRepository } from "../../core/interfaces/IAuditRunRepository";
import type { AuditRunMeta, AuditRunStatus } from "../../types/audit";

export class RunRegistry {
  private readonly runs = new Map<string, AuditRunMeta>();

  constructor(private readonly repository: IAuditRunRepository) {}

  register(meta: AuditRunMeta): void {
    this.runs.set(meta.runId, { ...meta });
  }

  get(runId: string): AuditRunMeta | undefined {
    const meta = this.runs.get(runId);
    return meta ? { ...meta } : undefined;
  }

  async markCompleted(
    runId: string,
    status: Exclude<AuditRunStatus, "running" | "failed">
  ): Promise<void> {
    const existing = this.requireRun(runId);
    const meta: AuditRunMeta = {
      ...existing,
      status,
      completedAt: new Date().toISOString(),
      error: undefined,
    };
    this.runs.set(runId, meta);
    await this.repository.updateMeta(runId, meta);
  }

  async markFailed(runId: string, error: string): Promise<void> {
    const existing = this.requireRun(runId);
    const meta: AuditRunMeta = {
      ...existing,
      status: "failed",
      completedAt: new Date().toISOString(),
      error,
    };
    this.runs.set(runId, meta);
    await this.repository.updateMeta(runId, meta);
  }

  private requireRun(runId: string): AuditRunMeta {
    const existing = this.runs.get(runId);

    if (!existing) {
      throw new Error(`Unknown audit run: ${runId}`);
    }

    return existing;
  }
}
