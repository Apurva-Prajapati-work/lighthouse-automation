import { ServiceFactory } from "../factories/ServiceFactory";

async function main(): Promise<void> {
  const factory = ServiceFactory.create();
  const browserManager = factory.getBrowserManager();

  const browser = await browserManager.launch();
  const context = await browserManager.createContext();
  const page = await context.newPage();

  await page.goto("about:blank");

  const version = browser.version();
  console.log(`[verify-browser] Chromium launched successfully (version ${version})`);

  await browserManager.close();
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`[verify-browser] failed: ${message}`);
  void ServiceFactory.create().getBrowserManager().close().finally(() => {
    process.exit(1);
  });
});
