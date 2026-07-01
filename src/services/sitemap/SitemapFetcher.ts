import type { ISitemapFetcher } from "../../core/interfaces/ISitemapFetcher";

export class SitemapFetcher implements ISitemapFetcher {
  constructor(private readonly timeoutMs: number) {}

  async fetchXml(url: string): Promise<string> {
    let response: Response;

    try {
      response = await fetch(url, {
        signal: AbortSignal.timeout(this.timeoutMs),
        headers: { Accept: "application/xml, text/xml, */*" },
      });
    } catch (error) {
      if (error instanceof Error && error.name === "TimeoutError") {
        throw new Error(`Sitemap fetch timed out after ${this.timeoutMs}ms: ${url}`, {
          cause: error,
        });
      }

      const message = error instanceof Error ? error.message : String(error);
      throw new Error(`Failed to fetch sitemap ${url}: ${message}`, { cause: error });
    }

    if (!response.ok) {
      throw new Error(`Sitemap fetch failed with HTTP ${response.status}: ${url}`);
    }

    const contentType = response.headers.get("content-type") ?? "";
    const body = await response.text();

    if (!body.trim()) {
      throw new Error(`Sitemap response was empty: ${url}`);
    }

    if (
      contentType &&
      !contentType.includes("xml") &&
      !body.trimStart().startsWith("<?xml") &&
      !body.trimStart().startsWith("<")
    ) {
      throw new Error(`Sitemap response is not XML (content-type: ${contentType}): ${url}`);
    }

    return body;
  }
}
