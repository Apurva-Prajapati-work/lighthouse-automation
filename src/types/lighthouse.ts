import type { DeviceName } from "./device";

export interface CategoryScores {
  performance: number;
  accessibility: number;
  seo: number;
  bestPractices: number;
}

export interface WebVitals {
  lcp: number;
  cls: number;
  tbt: number;
  inp?: number;
}

export interface LighthouseResult {
  url: string;
  device: DeviceName;
  timestamp: string;
  scores: CategoryScores;
  webVitals: WebVitals;
  lhr: Record<string, unknown>;
}
