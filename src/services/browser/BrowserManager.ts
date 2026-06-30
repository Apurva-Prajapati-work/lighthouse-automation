import { chromium, type Browser, type BrowserContext, type BrowserContextOptions } from "playwright";
import type { IBrowserManager } from "../../core/interfaces/IBrowserManager";
import type { EnvConfig } from "../../config/env";

export class BrowserManager implements IBrowserManager {
  private browser: Browser | null = null;
  private readonly contexts = new Set<BrowserContext>();

  constructor(private readonly config: EnvConfig) {}

  async launch(): Promise<Browser> {
    if (this.browser?.isConnected()) {
      return this.browser;
    }

    this.browser = await chromium.launch({
      headless: this.config.headless,
      args: [`--remote-debugging-port=${this.config.cdpPort}`],
    });

    return this.browser;
  }

  getBrowser(): Browser {
    if (!this.browser?.isConnected()) {
      throw new Error("Browser is not launched. Call launch() first.");
    }

    return this.browser;
  }

  getCdpPort(): number {
    return this.config.cdpPort;
  }

  async createContext(options?: BrowserContextOptions): Promise<BrowserContext> {
    const activeBrowser = await this.launch();
    const context = await activeBrowser.newContext(options);

    this.contexts.add(context);
    context.on("close", () => {
      this.contexts.delete(context);
    });

    return context;
  }

  async close(): Promise<void> {
    const closeTasks: Promise<void>[] = [];

    for (const context of this.contexts) {
      closeTasks.push(context.close());
    }

    await Promise.allSettled(closeTasks);
    this.contexts.clear();

    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }
}
