import express from "express";
import helmet from "helmet";
import type { ServiceFactory } from "./factories/ServiceFactory";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";
import { globalRateLimiter } from "./middleware/rateLimit";
import { createAuditRouter } from "./routes/audit";
import { healthRouter } from "./routes/health";

export function createApp(factory: ServiceFactory): express.Application {
  const config = factory.getConfig();
  const app = express();

  app.disable("x-powered-by");
  app.use(helmet());
  app.use(globalRateLimiter);
  app.use(express.json());

  app.use("/health", healthRouter);

  const auditRouter = createAuditRouter(
    factory.getAuditController(),
    config.auditApiToken
  );
  app.use("/audit", auditRouter);
  app.use("/v1/audit", auditRouter);

  app.get("/", (_req, res) => {
    res.status(200).json({
      name: "lighthouse-automation",
      health: "/health",
      audit: "POST /v1/audit",
      reports: "/reports",
    });
  });

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}