export interface UrlFilterStrategy {
  filter(urls: string[]): string[];
}
