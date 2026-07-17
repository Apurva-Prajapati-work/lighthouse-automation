import fs from "fs";
import path from "path";
import type { IAuditRunRepository } from "../core/interfaces/IAuditRunRepository";
import type { AuditRunMeta, AuditSummary } from "../types/audit";

export class FileSystemAuditRunRepository implements IAuditRunRepository {
  constructor(private readonly reportsDir: string) {}

  getRunDir(runId: string): string {
    return path.join(this.reportsDir, runId);
  }

  async createRun(runId: string, meta: AuditRunMeta): Promise<string> {
    const runDir = this.getRunDir(runId);
    fs.mkdirSync(runDir, { recursive: true });
    await this.updateMeta(runId, meta);
    return runDir;
  }

  async updateMeta(runId: string, meta: AuditRunMeta): Promise<void> {
    const runDir = this.getRunDir(runId);
    fs.mkdirSync(runDir, { recursive: true });
    const metaPath = path.join(runDir, "meta.json");
    fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2), "utf-8");
  }

  async writeSummary(runId: string, summary: AuditSummary): Promise<string> {
    const summaryPath = path.join(this.getRunDir(runId), "summary.json");
    fs.writeFileSync(summaryPath, JSON.stringify(summary, null, 2), "utf-8");
    return summaryPath;
  }
}
