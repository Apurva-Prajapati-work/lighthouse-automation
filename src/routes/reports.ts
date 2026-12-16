import fs from "fs";
import path from "path";
import { Router } from "express";

export function createReportsRouter(reportsDir: string): Router {
  const router = Router();

  router.get("/", (req, res) => {
    const requested = req.query.file;

    if (typeof requested !== "string" || requested.length === 0) {
      res.status(400).json({ error: "file query parameter is required" });
      return;
    }

    const filePath = path.join(reportsDir, requested);

    if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
      res.status(404).json({ error: "Report not found" });
      return;
    }

    res.sendFile(path.resolve(filePath));
  });

  return router;
}
