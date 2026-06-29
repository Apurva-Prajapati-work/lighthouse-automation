import { chromium, type Browser, type BrowserContext, type BrowserContextOptions } from "playwright";
import { loadEnvConfig } from "../../config/env";

let browser: Browser | null = null;
const contexts = new Set<BrowserContext>();

export async function launchBrowser(): Promise<Browser> {
  if (browser?.isConnected()) {
    return browser;
  }

  const { headless, cdpPort } = loadEnvConfig();

  browser = await chromium.launch({
    headless,
    args: [`--remote-debugging-port=${cdpPort}`],
  });

  return browser;
}

export function getBrowser(): Browser {
  if (!browser?.isConnected()) {
    throw new Error("Browser is not launched. Call launchBrowser() first.");
  }

  return browser;
}

export function getCdpPort(): number {
  return loadEnvConfig().cdpPort;
}

export async function createContext(
  options?: BrowserContextOptions
): Promise<BrowserContext> {
  const activeBrowser = await launchBrowser();
  const context = await activeBrowser.newContext(options);

  contexts.add(context);
  context.on("close", () => {
    contexts.delete(context);
  });

  return context;
}

export async function closeBrowser(): Promise<void> {
  const closeTasks: Promise<void>[] = [];

  for (const context of contexts) {
    closeTasks.push(context.close());
  }

  await Promise.allSettled(closeTasks);
  contexts.clear();

  if (browser) {
    await browser.close();
    browser = null;
  }
}
