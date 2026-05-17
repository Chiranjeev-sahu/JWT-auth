import jwt from "jsonwebtoken";
import type { NextFunction, Request, Response } from "express";

import { config } from "../config.js";
import { AppError } from "../utils/appError.js";
import { User } from "../models/User.js";
import { asyncHandler } from "../utils/asyncHandler.js";

type DecodedToken = {
  _id: string;
};

export const requireAuth = asyncHandler(
  async (req: Request, _res: Response, next: NextFunction) => {
    const token = req.cookies?.accessToken;

    if (!token) {
      throw new AppError(401, "Unauthorized");
    }

    let decoded: DecodedToken;
    try {
      decoded = jwt.verify(token, config.accessTokenSecret) as DecodedToken;
    } catch (error) {
      if (error instanceof Error && error.name === "TokenExpiredError") {
        throw new AppError(401, "Token expired");
      }
      throw new AppError(401, "Invalid access token");
    }

    const user = await User.findById(decoded._id).select(
      "-password -refreshToken",
    );

    if (!user) {
      throw new AppError(401, "User not found");
    }

    req.user = user;
    next();
  },
);
