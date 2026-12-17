import type { NextFunction, Request, Response } from "express";

export function createApiTokenAuth(token: string | undefined) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!token) {
      next();
      return;
    }

    const header = req.get("authorization");

    if (header === `Bearer ${token}`) {
      next();
      return;
    }

    res.status(401).json({ error: "Unauthorized" });
  };
}