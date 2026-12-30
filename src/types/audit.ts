import type { DeviceName } from "./device";
import type { CategoryScores, WebVitals } from "./lighthouse";

export type AuditRunStatus =
  | "running"
  | "completed"
  | "completed_with_errors"
  | "failed";

export interface AuditRunMeta {
  runId: string;
  status: AuditRunStatus;
  startedAt: string;
  completedAt?: string;
  sitemap?: string;
  devices?: DeviceName[];
  error?: string;
}

export interface DeviceAuditResult {
  device: DeviceName;
  slug: string;
  status: "success";
  scores: CategoryScores;
  webVitals: WebVitals;
  reportPaths: {
    html: string;
    json: string;
  };
}

export interface AuditPageResult {
  url: string;
  devices: Partial<Record<DeviceName, DeviceAuditResult>>;
}

export interface AuditFailure {
  url: string;
  device: DeviceName;
  slug: string;
  error: string;
}

export interface DeviceAverages {
  performance: number;
  accessibility: number;
  seo: number;
  bestPractices: number;
}

export interface AuditSummary {
  runId: string;
  status: Exclude<AuditRunStatus, "running">;
  startedAt: string;
  completedAt: string;
  sitemap?: string;
  devices: DeviceName[];
  pagesTested: number;
  pagesFailed: number;
  auditsTested: number;
  auditsFailed: number;
  averagePerformance: number;
  averageAccessibility: number;
  averageSEO: number;
  averageBestPractices: number;
  averages: Partial<Record<DeviceName, DeviceAverages>>;
  pages: AuditPageResult[];
  failures: AuditFailure[];
}

export interface RunAuditOptions {
  runId?: string;
  sitemapUrl?: string;
  urls?: string[];
  maxPages?: number;
  include?: string[];
  exclude?: string[];
  devices?: DeviceName[];
}

export interface SummaryBuilderInput {
  runId: string;
  startedAt: string;
  completedAt: string;
  sitemap?: string;
  devices: DeviceName[];
  pages: AuditPageResult[];
  failures: AuditFailure[];
}
