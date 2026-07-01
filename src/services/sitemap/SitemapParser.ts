import { parseStringPromise } from "xml2js";
import type { ParsedSitemap } from "../../types/sitemap";

export class SitemapParser {
  async parse(xml: string): Promise<ParsedSitemap> {
    let parsed: unknown;

    try {
      parsed = await parseStringPromise(xml, {
        explicitArray: true,
        trim: true,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new Error(`Invalid sitemap XML: ${message}`, { cause: error });
    }

    if (!parsed || typeof parsed !== "object") {
      throw new Error("Invalid sitemap XML: root element missing");
    }

    const root = parsed as Record<string, unknown>;

    if (root.urlset) {
      return {
        type: "urlset",
        locs: this.extractLocs(root.urlset, "url"),
      };
    }

    if (root.sitemapindex) {
      return {
        type: "sitemapindex",
        locs: this.extractLocs(root.sitemapindex, "sitemap"),
      };
    }

    throw new Error(
      "Unsupported sitemap format: expected <urlset> or <sitemapindex> root element"
    );
  }

  private extractLocs(
    container: unknown,
    entryKey: "url" | "sitemap"
  ): string[] {
    if (!container || typeof container !== "object") {
      return [];
    }

    const entries = (container as Record<string, unknown>)[entryKey];

    if (!entries) {
      return [];
    }

    const entryList = Array.isArray(entries) ? entries : [entries];
    const locs: string[] = [];

    for (const entry of entryList) {
      const loc = this.readLoc(entry);

      if (loc) {
        locs.push(loc);
      }
    }

    return locs;
  }

  private readLoc(entry: unknown): string | null {
    if (!entry || typeof entry !== "object") {
      return null;
    }

    const locValue = (entry as Record<string, unknown>).loc;

    if (!locValue) {
      return null;
    }

    const raw = Array.isArray(locValue) ? locValue[0] : locValue;

    if (typeof raw !== "string") {
      return null;
    }

    const trimmed = raw.trim();

    if (!trimmed) {
      return null;
    }

    if (!/^https?:\/\//i.test(trimmed)) {
      throw new Error(`Sitemap <loc> must be an absolute http(s) URL: ${trimmed}`);
    }

    return trimmed;
  }
}
