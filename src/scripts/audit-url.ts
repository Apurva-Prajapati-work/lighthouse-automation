import path from "path";
import { closeBrowser } from "../services/browser";
import { runLighthouseAudit, writeAuditReports } from "../services/lighthouse";
import { loadEnvConfig } from "../config/env";

function formatTimestamp(date: Date): string {
  const pad = (value: number): string => String(value).padStart(2, "0");

  return [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
  ].join("") + "-" + [
    pad(date.getHours()),
    pad(date.getMinutes()),
    pad(date.getSeconds()),
  ].join("");
}

function resolveAuditUrl(): string {
  const cliUrl = process.argv[2];
  const envUrl = process.env.AUDIT_TEST_URL;

  const url = cliUrl ?? envUrl;

  if (!url) {
    throw new Error(
      "Missing audit URL. Usage: npm run audit:url -- https://example.com (or set AUDIT_TEST_URL)"
    );
  }

  return url;
}

async function main(): Promise<void> {
  const url = resolveAuditUrl();
  const config = loadEnvConfig();
  const outputDir = path.join(
    config.reportsDir,
    `manual-${formatTimestamp(new Date())}`
  );

  console.log(`[audit:url] auditing ${url}`);

  const result = await runLighthouseAudit(url);
  const reports = await writeAuditReports(outputDir, result);

  console.log(`[audit:url] performance: ${result.scores.performance}`);
  console.log(`[audit:url] accessibility: ${result.scores.accessibility}`);
  console.log(`[audit:url] seo: ${result.scores.seo}`);
  console.log(`[audit:url] best-practices: ${result.scores.bestPractices}`);
  console.log(`[audit:url] LCP: ${result.webVitals.lcp}ms, CLS: ${result.webVitals.cls}, TBT: ${result.webVitals.tbt}ms`);
  console.log(`[audit:url] json report: ${reports.jsonPath}`);
  console.log(`[audit:url] html report: ${reports.htmlPath}`);
}

main()
  .catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[audit:url] failed: ${message}`);
    process.exitCode = 1;
  })
  .finally(() => closeBrowser());
