import express from "express";
import type { EnvConfig } from "./config/env";
import { healthRouter } from "./routes/health";

export function createApp(config: EnvConfig): express.Application {
  const app = express();

  app.use(express.json());

  app.use("/health", healthRouter);

  app.get("/", (_req, res) => {
    res.status(200).json({
      name: "lighthouse-automation",
      health: "/health",
      reportsDir: config.reportsDir,
    });
  });

  return app;
}
