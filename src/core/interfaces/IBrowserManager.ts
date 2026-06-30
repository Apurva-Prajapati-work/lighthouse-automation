import type { Browser, BrowserContext, BrowserContextOptions } from "playwright";

export interface IBrowserManager {
  launch(): Promise<Browser>;
  getBrowser(): Browser;
  getCdpPort(): number;
  createContext(options?: BrowserContextOptions): Promise<BrowserContext>;
  close(): Promise<void>;
}
