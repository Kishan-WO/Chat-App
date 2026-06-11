import bcrypt from "bcrypt";
import { Response } from "express";

const SALT_ROUNDS = 10;

// ─── Password ────────────────────────────────────────────────────────────────

export const hashPassword = async (password: string): Promise<string> => {
  return bcrypt.hash(password, SALT_ROUNDS);
};

export const comparePassword = async (
  password: string,
  hash: string,
): Promise<boolean> => {
  return bcrypt.compare(password, hash);
};

// ─── Cookies ─────────────────────────────────────────────────────────────────

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict" as const,
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
};

export const setAuthCookies = (res: Response, userId: number): void => {
  res.cookie("user_id", String(userId), COOKIE_OPTIONS);
};

export const clearAuthCookies = (res: Response): void => {
  res.clearCookie("user_id");
};
