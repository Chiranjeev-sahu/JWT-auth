import type { NextFunction, Request, RequestHandler, Response } from "express";

export const asyncHandler =
  <T extends RequestHandler>(handler: T) =>
  (req: Request, res: Response, next: NextFunction) =>
    Promise.resolve(handler(req, res, next)).catch(next);
