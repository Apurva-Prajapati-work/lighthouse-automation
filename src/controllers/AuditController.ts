import type { Request, Response } from "express";
import {
  AuditQueueSaturatedError,
  StartAuditCommand,
  StartAuditValidationError,
  type StartAuditInput,
} from "../services/audit";
import { validateUrlFilterPatterns, ValidationError } from "../utils/validation";

export class AuditController {
  constructor(private readonly startAuditCommand: StartAuditCommand) {}

  startAudit = async (req: Request, res: Response): Promise<void> => {
    try {
      const input = this.parseBody(req.body);
      const result = await this.startAuditCommand.execute(input);
      res.status(200).json(result);
    } catch (error: unknown) {
      if (error instanceof StartAuditValidationError) {
        res.status(400).json({ error: error.message });
        return;
      }

      if (error instanceof AuditQueueSaturatedError) {
        res.setHeader("Retry-After", "60");
        res.status(503).json({ error: error.message });
        return;
      }

      const message = error instanceof Error ? error.message : String(error);
      console.error(`[audit] POST /audit failed: ${message}`);
      res.status(500).json({ error: "Failed to start audit run" });
    }
  };

  private parseBody(body: unknown): StartAuditInput {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      throw new StartAuditValidationError("Request body must be a JSON object");
    }

    const record = body as Record<string, unknown>;
    const sitemap = record.sitemap;

    if (typeof sitemap !== "string") {
      throw new StartAuditValidationError("Missing or empty sitemap URL");
    }

    let maxPages: number | undefined;

    if (record.maxPages !== undefined) {
      if (typeof record.maxPages !== "number") {
        throw new StartAuditValidationError("maxPages must be a number");
      }

      maxPages = record.maxPages;
    }

    let filters: StartAuditInput["filters"];

    if (record.filters !== undefined) {
      if (
        !record.filters ||
        typeof record.filters !== "object" ||
        Array.isArray(record.filters)
      ) {
        throw new StartAuditValidationError("filters must be an object");
      }

      const filterRecord = record.filters as Record<string, unknown>;
      const include = this.parseStringArray(filterRecord.include, "filters.include");
      const exclude = this.parseStringArray(filterRecord.exclude, "filters.exclude");

      try {
        filters = {
          include: validateUrlFilterPatterns(include, "filters.include"),
          exclude: validateUrlFilterPatterns(exclude, "filters.exclude"),
        };
      } catch (error: unknown) {
        if (error instanceof ValidationError) {
          throw new StartAuditValidationError(error.message);
        }

        throw error;
      }
    }

    return { sitemap, maxPages, filters };
  }

  private parseStringArray(value: unknown, field: string): string[] | undefined {
    if (value === undefined) {
      return undefined;
    }

    if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) {
      throw new StartAuditValidationError(`${field} must be an array of strings`);
    }

    return value as string[];
  }
}