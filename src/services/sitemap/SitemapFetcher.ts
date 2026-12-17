import type { ISitemapFetcher } from "../../core/interfaces/ISitemapFetcher";
import { assertPublicHttpUrl } from "../../utils/ssrf";

const MAX_REDIRECTS = 5;

export class SitemapFetcher implements ISitemapFetcher {
  constructor(
    private readonly timeoutMs: number,
    private readonly maxBytes: number
  ) {}

  async fetchXml(url: string): Promise<string> {
    return this.fetchXmlWithRedirects(url, 0);
  }

  private async fetchXmlWithRedirects(url: string, redirectCount: number): Promise<string> {
    if (redirectCount > MAX_REDIRECTS) {
      throw new Error(`Sitemap fetch exceeded maximum redirects: ${url}`);
    }

    await assertPublicHttpUrl(url);

    let response: Response;

    try {
      response = await fetch(url, {
        signal: AbortSignal.timeout(this.timeoutMs),
        headers: { Accept: "application/xml, text/xml, */*" },
        redirect: "manual",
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

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");

      if (!location) {
        throw new Error(`Sitemap redirect missing Location header: ${url}`);
      }

      const nextUrl = new URL(location, url).toString();
      return this.fetchXmlWithRedirects(nextUrl, redirectCount + 1);
    }

    if (!response.ok) {
      throw new Error(`Sitemap fetch failed with HTTP ${response.status}: ${url}`);
    }

    const contentLength = response.headers.get("content-length");

    if (contentLength !== null) {
      const length = Number(contentLength);

      if (Number.isFinite(length) && length > this.maxBytes) {
        throw new Error(
          `Sitemap response exceeds maximum size of ${this.maxBytes} bytes: ${url}`
        );
      }
    }

    const contentType = response.headers.get("content-type") ?? "";
    const body = await this.readBodyWithLimit(response);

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

  private async readBodyWithLimit(response: Response): Promise<string> {
    if (!response.body) {
      return response.text();
    }

    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let totalBytes = 0;

    while (true) {
      const { done, value } = await reader.read();

      if (done) {
        break;
      }

      if (!value) {
        continue;
      }

      totalBytes += value.byteLength;

      if (totalBytes > this.maxBytes) {
        await reader.cancel();
        throw new Error(`Sitemap response exceeds maximum size of ${this.maxBytes} bytes`);
      }

      chunks.push(value);
    }

    const merged = new Uint8Array(totalBytes);
    let offset = 0;

    for (const chunk of chunks) {
      merged.set(chunk, offset);
      offset += chunk.byteLength;
    }

    return new TextDecoder().decode(merged);
  }
}