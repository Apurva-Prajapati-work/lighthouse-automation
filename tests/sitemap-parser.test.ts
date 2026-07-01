import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { SitemapParser } from "../src/services/sitemap/SitemapParser";

const fixturesDir = path.join(__dirname, "fixtures");

describe("SitemapParser", () => {
  it("parses a standard urlset sitemap", async () => {
    const xml = fs.readFileSync(path.join(fixturesDir, "sitemap-urlset.xml"), "utf8");
    const parser = new SitemapParser();
    const result = await parser.parse(xml);

    assert.equal(result.type, "urlset");
    assert.deepEqual(result.locs, [
      "https://example.com/",
      "https://example.com/about",
      "https://example.com/contact",
      "https://example.com/blog",
    ]);
  });

  it("parses a sitemap index", async () => {
    const xml = fs.readFileSync(path.join(fixturesDir, "sitemap-index.xml"), "utf8");
    const parser = new SitemapParser();
    const result = await parser.parse(xml);

    assert.equal(result.type, "sitemapindex");
    assert.deepEqual(result.locs, [
      "https://example.com/sitemap-child-a.xml",
      "https://example.com/sitemap-child-b.xml",
    ]);
  });

  it("rejects invalid XML", async () => {
    const parser = new SitemapParser();

    await assert.rejects(
      () => parser.parse("<not-xml"),
      /Invalid sitemap XML/
    );
  });
});
