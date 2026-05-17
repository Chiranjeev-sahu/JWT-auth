import type { NextFunction, Request, Response } from "express";

import { AppError } from "../utils/appError.js";
import { APIResponse } from "../utils/apiResponse.js";

export const errorHandler = (
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) => {
  if (error instanceof AppError) {
    return res
      .status(error.statusCode)
      .json(new APIResponse(error.statusCode, null, error.message));
  }

  return res
    .status(500)
    .json(
      new APIResponse(
        500,
        null,
        error instanceof Error ? error.message : "Server error",
      ),
    );
};
