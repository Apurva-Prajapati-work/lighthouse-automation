import type { ISitemapFetcher } from "../../core/interfaces/ISitemapFetcher";
import type { SitemapDiscoverOptions } from "../../types/sitemap";
import { SitemapParser } from "./SitemapParser";
import { GlobUrlFilter } from "./strategies/GlobUrlFilter";

/** Maximum nested sitemap documents fetched for one discovery request. */
const MAX_SITEMAP_FETCHES = 100;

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

    const maxPages = options.maxPages ?? this.defaultMaxPages;
    const globFilter = new GlobUrlFilter(options.include ?? [], options.exclude ?? []);

    const state = {
      truncated: false,
      stopCollecting: false,
    };

    await this.collectUrls(
      sitemapUrl,
      visitedSitemaps,
      pageUrls,
      seenPages,
      globFilter,
      maxPages,
      state
    );

    if (state.truncated) {
      console.warn(`[sitemap] truncated to ${maxPages} URLs`);
    }

    return pageUrls;
  }

  private async collectUrls(
    sitemapUrl: string,
    visitedSitemaps: Set<string>,
    pageUrls: string[],
    seenPages: Set<string>,
    globFilter: GlobUrlFilter,
    maxPages: number,
    state: { truncated: boolean; stopCollecting: boolean }
  ): Promise<void> {
    if (state.stopCollecting || pageUrls.length >= maxPages) {
      if (pageUrls.length >= maxPages) {
        state.truncated = true;
        state.stopCollecting = true;
      }

      return;
    }

    if (visitedSitemaps.size >= MAX_SITEMAP_FETCHES) {
      console.warn(`[sitemap] nested sitemap fetch limit (${MAX_SITEMAP_FETCHES}) reached`);
      return;
    }

    if (visitedSitemaps.has(sitemapUrl)) {
      return;
    }

    visitedSitemaps.add(sitemapUrl);

    const xml = await this.fetcher.fetchXml(sitemapUrl);
    const parsed = await this.parser.parse(xml);

    if (parsed.type === "urlset") {
      for (const url of parsed.locs) {
        if (state.stopCollecting || pageUrls.length >= maxPages) {
          state.truncated = true;
          state.stopCollecting = true;
          return;
        }

        if (seenPages.has(url)) {
          continue;
        }

        seenPages.add(url);

        if (!globFilter.matchesUrl(url)) {
          continue;
        }

        pageUrls.push(url);
      }

      return;
    }

    for (const childSitemapUrl of parsed.locs) {
      if (state.stopCollecting || pageUrls.length >= maxPages) {
        state.truncated = true;
        state.stopCollecting = true;
        return;
      }

      await this.collectUrls(
        childSitemapUrl,
        visitedSitemaps,
        pageUrls,
        seenPages,
        globFilter,
        maxPages,
        state
      );
    }
  }
}