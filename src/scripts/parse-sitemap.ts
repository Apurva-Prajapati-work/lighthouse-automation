import { ServiceFactory } from "../factories/ServiceFactory";
import type { SitemapDiscoverOptions } from "../types/sitemap";

interface ParseSitemapCliOptions extends SitemapDiscoverOptions {
  url: string;
}

function parseFlagValue(arg: string, prefix: string): string | undefined {
  if (arg.startsWith(`${prefix}=`)) {
    return arg.slice(prefix.length + 1);
  }

  return undefined;
}

function splitPatterns(value: string): string[] {
  return value
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
}

function parseCliArgs(argv: string[]): ParseSitemapCliOptions {
  const positional: string[] = [];
  const include: string[] = [];
  const exclude: string[] = [];
  let maxPages: number | undefined;

  for (const arg of argv) {
    const maxPagesValue = parseFlagValue(arg, "--max-pages");

    if (maxPagesValue !== undefined) {
      maxPages = Number(maxPagesValue);
      continue;
    }

    const includeValue = parseFlagValue(arg, "--include");

    if (includeValue !== undefined) {
      include.push(...splitPatterns(includeValue));
      continue;
    }

    const excludeValue = parseFlagValue(arg, "--exclude");

    if (excludeValue !== undefined) {
      exclude.push(...splitPatterns(excludeValue));
      continue;
    }

    if (!arg.startsWith("--")) {
      positional.push(arg);
    }
  }

  const url = positional[0] ?? process.env.SITEMAP_URL;

  if (!url) {
    throw new Error(
      "Missing sitemap URL. Usage: npm run parse:sitemap -- <url> (or set SITEMAP_URL)"
    );
  }

  if (maxPages !== undefined && (!Number.isInteger(maxPages) || maxPages < 1)) {
    throw new Error(`Invalid --max-pages value: ${maxPages}. Must be a positive integer.`);
  }

  return {
    url,
    maxPages,
    include: include.length > 0 ? include : undefined,
    exclude: exclude.length > 0 ? exclude : undefined,
  };
}

async function main(): Promise<void> {
  const { url, ...options } = parseCliArgs(process.argv.slice(2));
  const factory = ServiceFactory.create();

  console.log(`[parse:sitemap] fetching ${url}`);

  const urls = await factory.parseSitemap(url, options);

  console.log(`[parse:sitemap] found ${urls.length} URL(s)`);

  const preview = urls.slice(0, 10);

  for (const pageUrl of preview) {
    console.log(`  ${pageUrl}`);
  }

  if (urls.length > preview.length) {
    console.log(`  ... and ${urls.length - preview.length} more`);
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`[parse:sitemap] failed: ${message}`);
  process.exit(1);
});
