import type { Response } from "express";

import { config } from "../config.js";
import { parseDurationToMs } from "./parseDuration.js";

const cookieBaseOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: (process.env.NODE_ENV === "production" ? "none" : "lax") as
    | "none"
    | "lax",
};

export const accessCookieOptions = {
  ...cookieBaseOptions,
  maxAge: parseDurationToMs(config.accessTokenExpiry),
};

export const refreshCookieOptions = {
  ...cookieBaseOptions,
  maxAge: parseDurationToMs(config.refreshTokenExpiry),
};

export const clearCookieOptions = {
  ...cookieBaseOptions,
};

export const setAuthCookies = (
  res: Response,
  accessToken: string,
  refreshToken: string,
) => {
  res.cookie("accessToken", accessToken, accessCookieOptions);
  res.cookie("refreshToken", refreshToken, refreshCookieOptions);
};

export const clearAuthCookies = (res: Response) => {
  res.clearCookie("accessToken", clearCookieOptions);
  res.clearCookie("refreshToken", clearCookieOptions);
};
