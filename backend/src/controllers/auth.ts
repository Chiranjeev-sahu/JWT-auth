import jwt from "jsonwebtoken";
import type { Request, Response } from "express";

import { config } from "../config.js";
import { User } from "../models/User.js";
import { AppError } from "../utils/appError.js";
import { APIResponse } from "../utils/apiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { clearAuthCookies, setAuthCookies } from "../utils/auth.js";

type SignupBody = {
  name: string;
  email: string;
  password: string;
};

type LoginBody = {
  identifier: string;
  password: string;
};

type JwtPayload = {
  _id: string;
};

const userPayload = (user: { _id: unknown; name: string; email: string }) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
});

const issueSession = async (userId: string) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError(404, "User not found");
  }

  console.log("[auth] issueSession for user:", userId);

  const accessToken = user.generateAccessToken();
  const refreshToken = user.generateRefreshToken();

  user.refreshToken = refreshToken;
  await user.save({ validateBeforeSave: false });

  console.log("[auth] issued tokens for user:", userId);

  return { accessToken, refreshToken };
};

export const signup = asyncHandler(
  async (req: Request<object, unknown, SignupBody>, res: Response) => {
    const { name, email, password } = req.body;

    const existing = await User.findOne({ email });
    if (existing) {
      throw new AppError(409, "Email already in use");
    }

    const user = await User.create({ name, email, password });
    const { accessToken, refreshToken } = await issueSession(String(user._id));

    setAuthCookies(res, accessToken, refreshToken);

    return res
      .status(201)
      .json(new APIResponse(201, userPayload(user), "Account created"));
  },
);

export const login = asyncHandler(
  async (req: Request<object, unknown, LoginBody>, res: Response) => {
    const { identifier, password } = req.body;

    const user = await User.findOne({
      $or: [{ email: identifier }, { name: identifier }],
    }).select("+password");

    if (!user) {
      throw new AppError(401, "Invalid credentials");
    }

    const isPasswordCorrect = await user.isPasswordCorrect(password);
    if (!isPasswordCorrect) {
      throw new AppError(401, "Invalid credentials");
    }

    const { accessToken, refreshToken } = await issueSession(String(user._id));

    setAuthCookies(res, accessToken, refreshToken);

    return res
      .status(200)
      .json(new APIResponse(200, userPayload(user), "Logged in"));
  },
);

export const refresh = asyncHandler(async (req: Request, res: Response) => {
  const refreshToken = req.cookies?.refreshToken;
  console.log("[auth] /refresh called");
  if (!refreshToken) {
    console.log("[auth] no refresh token present");
    throw new AppError(401, "Unauthorized");
  }

  const decoded = jwt.verify(
    refreshToken,
    config.refreshTokenSecret,
  ) as JwtPayload;
  console.log("[auth] refresh token verified for user:", decoded._id);
  const user = await User.findById(decoded._id).select("+refreshToken");

  if (!user || user.refreshToken !== refreshToken) {
    console.log("[auth] refresh token mismatch for user:", decoded._id);
    throw new AppError(401, "Refresh token is invalid");
  }

  const accessToken = user.generateAccessToken();
  const nextRefreshToken = user.generateRefreshToken();

  user.refreshToken = nextRefreshToken;
  await user.save({ validateBeforeSave: false });

  console.log("[auth] rotated refresh token for user:", user._id);
  setAuthCookies(res, accessToken, nextRefreshToken);
  console.log("[auth] responded with Set-Cookie for refreshed session");

  return res.status(200).json(new APIResponse(200, null, "Session refreshed"));
});

export const me = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError(401, "Unauthorized");
  }

  return res
    .status(200)
    .json(new APIResponse(200, userPayload(req.user), "Session active"));
});

export const logout = asyncHandler(async (req: Request, res: Response) => {
  const refreshToken = req.cookies?.refreshToken;

  if (refreshToken) {
    try {
      const decoded = jwt.verify(
        refreshToken,
        config.refreshTokenSecret,
      ) as JwtPayload;
      await User.findByIdAndUpdate(decoded._id, {
        $unset: { refreshToken: 1 },
      });
    } catch {}
  }

  clearAuthCookies(res);

  return res.status(200).json(new APIResponse(200, null, "Logged out"));
});
