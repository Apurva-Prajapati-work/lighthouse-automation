import type { ISitemapFetcher } from "../../core/interfaces/ISitemapFetcher";
import type { SitemapDiscoverOptions } from "../../types/sitemap";
import { SitemapParser } from "./SitemapParser";
import { GlobUrlFilter } from "./strategies/GlobUrlFilter";
import { MaxPagesFilter } from "./strategies/MaxPagesFilter";

export class SitemapService {
  constructor(
    private readonly fetcher: ISitemapFetcher,
    private readonly parser: SitemapParser,
    private readonly defaultMaxPages: number
  ) {}

  async discoverUrls(
    sitemapUrl: string,
    options: SitemapDiscoverOptions = {}
  ): Promise<string[]> {
    const visitedSitemaps = new Set<string>();
    const pageUrls: string[] = [];
    const seenPages = new Set<string>();

    await this.collectUrls(sitemapUrl, visitedSitemaps, pageUrls, seenPages);

    const maxPages = options.maxPages ?? this.defaultMaxPages;
    const globFilter = new GlobUrlFilter(options.include ?? [], options.exclude ?? []);
    const maxPagesFilter = new MaxPagesFilter(maxPages);

    const filtered = maxPagesFilter.filter(globFilter.filter(pageUrls));

    if (maxPagesFilter.wasTruncated()) {
      console.warn(`[sitemap] truncated to ${maxPages} URLs`);
    }

    return filtered;
  }

  private async collectUrls(
    sitemapUrl: string,
    visitedSitemaps: Set<string>,
    pageUrls: string[],
    seenPages: Set<string>
  ): Promise<void> {
    if (visitedSitemaps.has(sitemapUrl)) {
      return;
    }

    visitedSitemaps.add(sitemapUrl);

    const xml = await this.fetcher.fetchXml(sitemapUrl);
    const parsed = await this.parser.parse(xml);

    if (parsed.type === "urlset") {
      for (const url of parsed.locs) {
        if (!seenPages.has(url)) {
          seenPages.add(url);
          pageUrls.push(url);
        }
      }

      return;
    }

    for (const childSitemapUrl of parsed.locs) {
      await this.collectUrls(childSitemapUrl, visitedSitemaps, pageUrls, seenPages);
    }
  }
}
