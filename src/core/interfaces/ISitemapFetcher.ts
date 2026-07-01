export interface ISitemapFetcher {
  fetchXml(url: string): Promise<string>;
}
