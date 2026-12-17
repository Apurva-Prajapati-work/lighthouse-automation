import { Router } from "express";
import type { AuditController } from "../controllers/AuditController";
import { createApiTokenAuth } from "../middleware/apiTokenAuth";
import { auditPostRateLimiter } from "../middleware/rateLimit";

export function createAuditRouter(
  controller: AuditController,
  auditApiToken?: string
): Router {
  const router = Router();
  const requireApiToken = createApiTokenAuth(auditApiToken);

  router.post("/", auditPostRateLimiter, requireApiToken, (req, res) => {
    void controller.startAudit(req, res);
  });

  return router;
}