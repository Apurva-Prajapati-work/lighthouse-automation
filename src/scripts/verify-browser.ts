import { closeBrowser, createContext, launchBrowser } from "../services/browser";

async function main(): Promise<void> {
  const browser = await launchBrowser();
  const context = await createContext();
  const page = await context.newPage();

  await page.goto("about:blank");

  const version = browser.version();
  console.log(`[verify-browser] Chromium launched successfully (version ${version})`);

  await closeBrowser();
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`[verify-browser] failed: ${message}`);
  void closeBrowser().finally(() => {
    process.exit(1);
  });
});
