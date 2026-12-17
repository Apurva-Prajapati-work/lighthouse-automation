import { minimatch } from "minimatch";
import type { UrlFilterStrategy } from "./UrlFilterStrategy";

export class GlobUrlFilter implements UrlFilterStrategy {
  constructor(
    private readonly include: string[] = [],
    private readonly exclude: string[] = []
  ) {}

  filter(urls: string[]): string[] {
    return urls.filter((url) => this.matches(url));
  }

  matchesUrl(url: string): boolean {
    return this.matches(url);
  }

  private matches(url: string): boolean {
    if (this.include.length > 0) {
      const included = this.include.some((pattern) => minimatch(url, pattern));

      if (!included) {
        return false;
      }
    }

    if (this.exclude.length > 0) {
      const excluded = this.exclude.some((pattern) => minimatch(url, pattern));

      if (excluded) {
        return false;
      }
    }

    return true;
  }
}
