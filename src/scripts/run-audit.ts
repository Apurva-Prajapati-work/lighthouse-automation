import path from "path";
import { ServiceFactory } from "../factories/ServiceFactory";
import { DeviceProfileFactory } from "../services/lighthouse/devices/DeviceProfileFactory";
import type { DeviceAverages, RunAuditOptions } from "../types/audit";
import type { DeviceName } from "../types/device";

function parseFlagValue(arg: string, prefix: string): string | undefined {
  if (arg.startsWith(`${prefix}=`)) {
    return arg.slice(prefix.length + 1);
  }

  return undefined;
}

function splitList(value: string): string[] {
  return value
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
}

function parseCliArgs(argv: string[]): RunAuditOptions {
  const include: string[] = [];
  const exclude: string[] = [];
  let sitemapUrl: string | undefined;
  let urls: string[] | undefined;
  let maxPages: number | undefined;
  let devicesValue: string | undefined;

  for (const arg of argv) {
    const sitemapValue = parseFlagValue(arg, "--sitemap");

    if (sitemapValue !== undefined) {
      sitemapUrl = sitemapValue;
      continue;
    }

    const urlsValue = parseFlagValue(arg, "--urls");

    if (urlsValue !== undefined) {
      urls = splitList(urlsValue);
      continue;
    }

    const maxPagesValue = parseFlagValue(arg, "--max-pages");

    if (maxPagesValue !== undefined) {
      maxPages = Number(maxPagesValue);
      continue;
    }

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

    const includeValue = parseFlagValue(arg, "--include");

    if (includeValue !== undefined) {
      include.push(...splitList(includeValue));
      continue;
    }

    const excludeValue = parseFlagValue(arg, "--exclude");

    if (excludeValue !== undefined) {
      exclude.push(...splitList(excludeValue));
      continue;
    }

    if (arg.startsWith("--")) {
      throw new Error(`Unknown flag: ${arg}`);
    }
  }

  if (!sitemapUrl && process.env.SITEMAP_URL && !urls) {
    sitemapUrl = process.env.SITEMAP_URL;
  }

  if (!sitemapUrl && (!urls || urls.length === 0)) {
    throw new Error(
      "Missing audit target. Usage: npm run audit -- --sitemap=<url> or --urls=<url1,url2>"
    );
  }

  if (sitemapUrl && urls && urls.length > 0) {
    throw new Error("Provide either --sitemap or --urls, not both.");
  }

  if (maxPages !== undefined && (!Number.isInteger(maxPages) || maxPages < 1)) {
    throw new Error(`Invalid --max-pages value: ${maxPages}. Must be a positive integer.`);
  }

  const devices =
    devicesValue !== undefined
      ? new DeviceProfileFactory().parse(devicesValue, ["mobile"])
      : undefined;

  return {
    sitemapUrl,
    urls,
    maxPages,
    devices,
    include: include.length > 0 ? include : undefined,
    exclude: exclude.length > 0 ? exclude : undefined,
  };
}

function formatAverages(label: string, averages: DeviceAverages): string {
  return `[audit] averages (${label}) — performance: ${averages.performance}, accessibility: ${averages.accessibility}, seo: ${averages.seo}, best-practices: ${averages.bestPractices}`;
}

async function main(): Promise<void> {
  const options = parseCliArgs(process.argv.slice(2));
  const factory = ServiceFactory.create();

  const target = options.sitemapUrl
    ? `sitemap ${options.sitemapUrl}`
    : `${options.urls?.length ?? 0} explicit URL(s)`;

  console.log(`[audit] starting run for ${target}`);

  try {
    const summary = await factory.runAudit(options);
    const summaryPath = path.join(
      factory.getAuditRunRepository().getRunDir(summary.runId),
      "summary.json"
    );

    console.log(`[audit] status: ${summary.status}`);
    console.log(`[audit] runId: ${summary.runId}`);
    console.log(`[audit] devices: ${summary.devices.join(", ")}`);
    console.log(`[audit] pages tested: ${summary.pagesTested}`);
    console.log(`[audit] pages failed: ${summary.pagesFailed}`);
    console.log(`[audit] audits tested: ${summary.auditsTested}`);
    console.log(`[audit] audits failed: ${summary.auditsFailed}`);

    for (const device of summary.devices) {
      const averages = summary.averages[device as DeviceName];

      if (averages) {
        console.log(formatAverages(device, averages));
      }
    }

    console.log(
      `[audit] averages (all) — performance: ${summary.averagePerformance}, accessibility: ${summary.averageAccessibility}, seo: ${summary.averageSEO}, best-practices: ${summary.averageBestPractices}`
    );
    console.log(`[audit] summary: ${summaryPath}`);
  } finally {
    await factory.getBrowserManager().close();
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`[audit] failed: ${message}`);
  process.exit(1);
});
