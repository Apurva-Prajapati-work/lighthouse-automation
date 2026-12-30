import fs from "fs";
import path from "path";
import type { IReportWriter, WrittenAuditReports } from "../../core/interfaces/IReportWriter";
import type { LighthouseResult } from "../../types/lighthouse";
import { urlToSlug } from "../../utils/url-slug";

export class ReportWriter implements IReportWriter {
  async writeReports(
    outputDir: string,
    result: LighthouseResult,
    slug?: string
  ): Promise<WrittenAuditReports> {
    const resolvedSlug = slug ?? urlToSlug(result.url);
    fs.mkdirSync(outputDir, { recursive: true });

    const jsonPath = path.join(outputDir, `${resolvedSlug}.json`);
    const htmlPath = path.join(outputDir, `${resolvedSlug}.html`);

    const jsonPayload = {
      url: result.url,
      device: result.device,
      timestamp: result.timestamp,
      scores: result.scores,
      webVitals: result.webVitals,
      lhr: result.lhr,
    };

    fs.writeFileSync(jsonPath, JSON.stringify(jsonPayload, null, 2), "utf-8");

    const { generateReport } = await import("lighthouse");
    const html = generateReport(result.lhr as never, "html");
    fs.writeFileSync(htmlPath, html, "utf-8");

    return { jsonPath, htmlPath, slug: resolvedSlug };
  }
}
