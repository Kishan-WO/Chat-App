import { Request, Response, NextFunction } from "express";
import { registerService, loginService, getMeService } from "./auth.service";
import { setAuthCookies, clearAuthCookies } from "./auth.helper";
import { sendResponse } from "@/shared/utils/sendResponse";
import { HTTPSTATUS } from "@/shared/utils/HttpStatusCode";
import type { RegisterInput, LoginInput } from "./auth.schema";

// ─── Register ────────────────────────────────────────────────────────────────

export const register = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const body = req.validated?.body as RegisterInput;
    const user = await registerService(body);

    setAuthCookies(res, user.id);

    sendResponse(res, HTTPSTATUS.CREATED, user, "Account created successfully");
  } catch (error) {
    next(error);
  }
};

// ─── Login ───────────────────────────────────────────────────────────────────

export const login = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const body = req.validated?.body as LoginInput;
    const user = await loginService(body);

    setAuthCookies(res, user.id);

    sendResponse(res, HTTPSTATUS.OK, user, "Login successful");
  } catch (error) {
    next(error);
  }
};

// ─── Logout ──────────────────────────────────────────────────────────────────

export const logout = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    clearAuthCookies(res);

    sendResponse(res, HTTPSTATUS.OK, null, "Logged out successfully");
  } catch (error) {
    next(error);
  }
};

// ─── Me ──────────────────────────────────────────────────────────────────────

export const getMe = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const userId = res.locals.userId as number;

    const user = await getMeService(userId);

    sendResponse(res, HTTPSTATUS.OK, user, "User fetched successfully");
  } catch (error) {
    next(error);
  }
};
