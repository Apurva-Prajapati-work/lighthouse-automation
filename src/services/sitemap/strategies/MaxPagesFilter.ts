import type { UrlFilterStrategy } from "./UrlFilterStrategy";

export class MaxPagesFilter implements UrlFilterStrategy {
  private truncated = false;

  constructor(private readonly maxPages: number) {}

  filter(urls: string[]): string[] {
    if (urls.length <= this.maxPages) {
      return urls;
    }

    this.truncated = true;
    return urls.slice(0, this.maxPages);
  }

  wasTruncated(): boolean {
    return this.truncated;
  }
}
