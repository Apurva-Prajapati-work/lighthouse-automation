import type { LighthouseResult } from "../../types/lighthouse";

export interface WrittenAuditReports {
  jsonPath: string;
  htmlPath: string;
  slug: string;
}

export interface IReportWriter {
  writeReports(
    outputDir: string,
    result: LighthouseResult,
    slug?: string
  ): Promise<WrittenAuditReports>;
}
