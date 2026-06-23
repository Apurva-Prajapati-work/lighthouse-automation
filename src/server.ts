import { createApp } from "./app";
import { loadEnvConfig } from "./config/env";

const config = loadEnvConfig();
const app = createApp(config);

const server = app.listen(config.port, () => {
  console.log(`[server] listening on http://localhost:${config.port}`);
  console.log(`[server] reports directory: ${config.reportsDir}`);
  console.log(`[server] log level: ${config.logLevel}`);
});

function shutdown(signal: string): void {
  console.log(`[server] received ${signal}, shutting down`);
  server.close(() => {
    process.exit(0);
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
