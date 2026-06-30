import fs from "fs";
import path from "path";
import type { IReportWriter, WrittenAuditReports } from "../../core/interfaces/IReportWriter";
import type { LighthouseResult } from "../../types/lighthouse";

export class ReportWriter implements IReportWriter {
  async writeReports(outputDir: string, result: LighthouseResult): Promise<WrittenAuditReports> {
    const slug = this.urlToSlug(result.url);
    fs.mkdirSync(outputDir, { recursive: true });

    const jsonPath = path.join(outputDir, `${slug}.json`);
    const htmlPath = path.join(outputDir, `${slug}.html`);

    const jsonPayload = {
      url: result.url,
      timestamp: result.timestamp,
      scores: result.scores,
      webVitals: result.webVitals,
      lhr: result.lhr,
    };

    fs.writeFileSync(jsonPath, JSON.stringify(jsonPayload, null, 2), "utf-8");

    const { generateReport } = await import("lighthouse");
    const html = generateReport(result.lhr as never, "html");
    fs.writeFileSync(htmlPath, html, "utf-8");

    return { jsonPath, htmlPath, slug };
  }

  private urlToSlug(url: string): string {
    try {
      const parsed = new URL(url);
      const pathname = parsed.pathname.replace(/\/$/, "") || "/";

      if (pathname === "/") {
        return "homepage";
      }

      const slug = pathname
        .slice(1)
        .split("/")
        .filter(Boolean)
        .join("-")
        .replace(/[^a-zA-Z0-9-_]/g, "-")
        .toLowerCase();

      return slug || parsed.hostname.replace(/\./g, "-") || "page";
    } catch {
      return "page";
    }
  }
}
