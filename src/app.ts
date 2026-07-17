import express from "express";
import type { ServiceFactory } from "./factories/ServiceFactory";
import { createAuditRouter } from "./routes/audit";
import { healthRouter } from "./routes/health";

export function createApp(factory: ServiceFactory): express.Application {
  const config = factory.getConfig();
  const app = express();

  app.use(express.json());

  app.use("/health", healthRouter);
  app.use("/audit", createAuditRouter(factory.getAuditController()));

  app.get("/", (_req, res) => {
    res.status(200).json({
      name: "lighthouse-automation",
      health: "/health",
      audit: "POST /audit",
      reportsDir: config.reportsDir,
    });
  });

  return app;
}
