import type { AuditRunMeta, AuditSummary } from "../../types/audit";

export interface IAuditRunRepository {
  createRun(runId: string, meta: AuditRunMeta): Promise<string>;
  writeSummary(runId: string, summary: AuditSummary): Promise<string>;
  getRunDir(runId: string): string;
}
