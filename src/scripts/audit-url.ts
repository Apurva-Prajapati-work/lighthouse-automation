import { ServiceFactory } from "../factories/ServiceFactory";
import { DeviceProfileFactory } from "../services/lighthouse/devices/DeviceProfileFactory";
import type { DeviceName } from "../types/device";

function parseFlagValue(arg: string, prefix: string): string | undefined {
  if (arg.startsWith(`${prefix}=`)) {
    return arg.slice(prefix.length + 1);
  }

  return undefined;
}

function parseCliArgs(argv: string[]): { url: string; devices?: DeviceName[] } {
  let url: string | undefined;
  let devicesValue: string | undefined;

  for (const arg of argv) {
    const devicesFlag = parseFlagValue(arg, "--devices");

    if (devicesFlag !== undefined) {
      devicesValue = devicesFlag;
      continue;
    }

    const deviceFlag = parseFlagValue(arg, "--device");

    if (deviceFlag !== undefined) {
      devicesValue = deviceFlag;
      continue;
    }

    if (arg.startsWith("--")) {
      throw new Error(`Unknown flag: ${arg}`);
    }

    if (!url) {
      url = arg;
    }
  }

  const resolvedUrl = url ?? process.env.AUDIT_TEST_URL;

  if (!resolvedUrl) {
    throw new Error(
      "Missing audit URL. Usage: npm run audit:url -- https://example.com [--devices=mobile,desktop,tablet] (or set AUDIT_TEST_URL)"
    );
  }

  const devices =
    devicesValue !== undefined
      ? new DeviceProfileFactory().parse(devicesValue, ["mobile"])
      : undefined;

  return { url: resolvedUrl, devices };
}

const factory = ServiceFactory.create();

async function main(): Promise<void> {
  const { url, devices } = parseCliArgs(process.argv.slice(2));

  console.log(`[audit:url] auditing ${url}`);
  console.log("[audit:url] launching browser and running Lighthouse (this may take 1–2 minutes per device)...");

  const { results } = await factory.auditUrl(url, devices);

  for (const { result, reports } of results) {
    console.log(`[audit:url] device: ${result.device}`);
    console.log(`[audit:url] performance: ${result.scores.performance}`);
    console.log(`[audit:url] accessibility: ${result.scores.accessibility}`);
    console.log(`[audit:url] seo: ${result.scores.seo}`);
    console.log(`[audit:url] best-practices: ${result.scores.bestPractices}`);
    console.log(`[audit:url] LCP: ${result.webVitals.lcp}ms, CLS: ${result.webVitals.cls}, TBT: ${result.webVitals.tbt}ms`);
    console.log(`[audit:url] json report: ${reports.jsonPath}`);
    console.log(`[audit:url] html report: ${reports.htmlPath}`);
  }
}

main()
  .catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[audit:url] failed: ${message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await factory.getBrowserManager().close();
    console.log("[audit:url] browser closed");
  });
