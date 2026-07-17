import { Router } from "express";
import type { AuditController } from "../controllers/AuditController";

export function createAuditRouter(controller: AuditController): Router {
  const router = Router();

  router.post("/", (req, res) => {
    void controller.startAudit(req, res);
  });

  return router;
}
