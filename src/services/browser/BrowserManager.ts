import { chromium, type Browser, type BrowserContext, type BrowserContextOptions } from "playwright";
import type { IBrowserManager } from "../../core/interfaces/IBrowserManager";
import type { EnvConfig } from "../../config/env";
import { findAvailablePort } from "../../utils/port";

export class BrowserManager implements IBrowserManager {
  private browser: Browser | null = null;
  private readonly contexts = new Set<BrowserContext>();
  private allocatedCdpPort: number | null = null;

  constructor(private readonly config: EnvConfig) {}

  async launch(): Promise<Browser> {
    if (this.browser?.isConnected()) {
      return this.browser;
    }

    const port = await findAvailablePort(this.config.cdpPort);

    if (port !== this.config.cdpPort) {
      console.warn(
        `[browser] CDP port ${this.config.cdpPort} is in use, using ${port} instead`
      );
    }

    this.allocatedCdpPort = port;

    this.browser = await chromium.launch({
      headless: this.config.headless,
      args: [`--remote-debugging-port=${port}`],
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
    if (this.allocatedCdpPort === null) {
      throw new Error("CDP port is not allocated. Call launch() first.");
    }

    return this.allocatedCdpPort;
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

    this.allocatedCdpPort = null;
  }
}
