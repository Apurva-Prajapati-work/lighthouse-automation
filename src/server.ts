import { createApp } from "./app";
import { loadEnvConfig } from "./config/env";
import { closeBrowser } from "./services/browser";

const config = loadEnvConfig();
const app = createApp(config);

const server = app.listen(config.port, () => {
  console.log(`[server] listening on http://localhost:${config.port}`);
  console.log(`[server] reports directory: ${config.reportsDir}`);
  console.log(`[server] log level: ${config.logLevel}`);
});

async function shutdown(signal: string): Promise<void> {
  console.log(`[server] received ${signal}, shutting down`);

  try {
    await closeBrowser();
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[server] error closing browser: ${message}`);
  }

  server.close(() => {
    process.exit(0);
  });
}

process.on("SIGINT", () => {
  void shutdown("SIGINT");
});

process.on("SIGTERM", () => {
  void shutdown("SIGTERM");
});
