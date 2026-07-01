import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import type { ISitemapFetcher } from "../src/core/interfaces/ISitemapFetcher";
import { SitemapParser } from "../src/services/sitemap/SitemapParser";
import { SitemapService } from "../src/services/sitemap/SitemapService";

const fixturesDir = path.join(__dirname, "fixtures");

class FixtureSitemapFetcher implements ISitemapFetcher {
  private readonly fixtures = new Map<string, string>([
    [
      "https://example.com/sitemap-index.xml",
      fs.readFileSync(path.join(fixturesDir, "sitemap-index.xml"), "utf8"),
    ],
    [
      "https://example.com/sitemap-child-a.xml",
      fs.readFileSync(path.join(fixturesDir, "sitemap-child-a.xml"), "utf8"),
    ],
    [
      "https://example.com/sitemap-child-b.xml",
      fs.readFileSync(path.join(fixturesDir, "sitemap-child-b.xml"), "utf8"),
    ],
  ]);

  async fetchXml(url: string): Promise<string> {
    const fixture = this.fixtures.get(url);

    if (!fixture) {
      throw new Error(`No fixture for ${url}`);
    }

    return fixture;
  }
}

describe("SitemapService", () => {
  it("resolves nested sitemap indexes and deduplicates URLs", async () => {
    const service = new SitemapService(new FixtureSitemapFetcher(), new SitemapParser(), 100);
    const urls = await service.discoverUrls("https://example.com/sitemap-index.xml");

    assert.deepEqual(urls, [
      "https://example.com/products",
      "https://example.com/pricing",
      "https://example.com/",
      "https://example.com/docs",
      "https://example.com/faq",
    ]);
  });

  it("truncates URLs when maxPages is set", async () => {
    const service = new SitemapService(new FixtureSitemapFetcher(), new SitemapParser(), 100);
    const urls = await service.discoverUrls("https://example.com/sitemap-index.xml", {
      maxPages: 2,
    });

    assert.equal(urls.length, 2);
    assert.deepEqual(urls, [
      "https://example.com/products",
      "https://example.com/pricing",
    ]);
  });

  it("filters URLs with include globs", async () => {
    const service = new SitemapService(new FixtureSitemapFetcher(), new SitemapParser(), 100);
    const urls = await service.discoverUrls("https://example.com/sitemap-index.xml", {
      include: ["https://example.com/docs", "https://example.com/faq"],
    });

    assert.deepEqual(urls, ["https://example.com/docs", "https://example.com/faq"]);
  });

  it("guards against circular sitemap index references", async () => {
    const circularXml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap>
    <loc>https://example.com/circular.xml</loc>
  </sitemap>
</sitemapindex>`;

    const fetcher: ISitemapFetcher = {
      async fetchXml(url: string): Promise<string> {
        if (url === "https://example.com/circular.xml") {
          return circularXml;
        }

        throw new Error(`No fixture for ${url}`);
      },
    };

    const service = new SitemapService(fetcher, new SitemapParser(), 100);
    const urls = await service.discoverUrls("https://example.com/circular.xml");

    assert.deepEqual(urls, []);
  });
});
