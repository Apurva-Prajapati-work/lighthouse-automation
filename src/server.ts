import { createApp } from "./app";
import { ServiceFactory } from "./factories/ServiceFactory";

const factory = ServiceFactory.create();
const config = factory.getConfig();
const app = createApp(factory);

const server = app.listen(config.port, () => {
  console.log(`[server] listening on http://localhost:${config.port}`);
  console.log(`[server] reports directory: ${config.reportsDir}`);
  console.log(`[server] log level: ${config.logLevel}`);

  if (!config.auditApiToken) {
    console.warn(
      "[server] AUDIT_API_TOKEN is not set; POST /audit is unauthenticated. Do not expose this service to untrusted networks."
    );
  }
});

async function shutdown(signal: string): Promise<void> {
  console.log(`[server] received ${signal}, shutting down`);

  try {
    await factory.getBrowserManager().close();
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
