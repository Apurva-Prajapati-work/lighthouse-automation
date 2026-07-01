export type SitemapType = "urlset" | "sitemapindex";

export interface ParsedSitemap {
  type: SitemapType;
  locs: string[];
}

export interface SitemapDiscoverOptions {
  maxPages?: number;
  include?: string[];
  exclude?: string[];
}
