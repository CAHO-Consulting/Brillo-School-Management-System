import type { NextFunction, Request, Response } from "express";

// Must keep all 4 params — Express only recognizes a middleware as an error
// handler when its function arity is exactly 4.
export function errorHandler(err: unknown, req: Request, res: Response, next: NextFunction): void {
  req.log.error({ err }, "Unhandled error");

  // Response already started (e.g. streaming) — defer to Express's default handler.
  if (res.headersSent) {
    next(err);
    return;
  }
  res.status(500).json({ error: "Internal server error" });
}
