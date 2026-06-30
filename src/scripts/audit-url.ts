import { ServiceFactory } from "../factories/ServiceFactory";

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
  const factory = ServiceFactory.create();

  console.log(`[audit:url] auditing ${url}`);

  const { result, reports } = await factory.auditUrl(url);

  console.log(`[audit:url] performance: ${result.scores.performance}`);
  console.log(`[audit:url] accessibility: ${result.scores.accessibility}`);
  console.log(`[audit:url] seo: ${result.scores.seo}`);
  console.log(`[audit:url] best-practices: ${result.scores.bestPractices}`);
  console.log(`[audit:url] LCP: ${result.webVitals.lcp}ms, CLS: ${result.webVitals.cls}, TBT: ${result.webVitals.tbt}ms`);
  console.log(`[audit:url] json report: ${reports.jsonPath}`);
  console.log(`[audit:url] html report: ${reports.htmlPath}`);
}

const factory = ServiceFactory.create();

main()
  .catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[audit:url] failed: ${message}`);
    process.exitCode = 1;
  })
  .finally(() => factory.getBrowserManager().close());
