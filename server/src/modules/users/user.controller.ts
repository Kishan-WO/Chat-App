import { Request, Response, NextFunction } from "express";
import {
  getAllUsersService,
  getUserByIdService,
  getOnlineUsersService,
} from "./user.service";
import { sendResponse } from "@/shared/utils/sendResponse";
import { HTTPSTATUS } from "@/shared/utils/HttpStatusCode";
import { GetUserByIdParams } from "./user.schema";

// ─── Get All Users ────────────────────────────────────────────────────────────

export const getAllUsers = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const currentUserId = res.locals.userId as number;

    const users = await getAllUsersService(currentUserId);

    sendResponse(res, HTTPSTATUS.OK, users, "Users fetched successfully");
  } catch (error) {
    next(error);
  }
};

// ─── Get User By Id ───────────────────────────────────────────────────────────

export const getUserById = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { id } = req.validated?.params as GetUserByIdParams;
    const user = await getUserByIdService(id);

    sendResponse(res, HTTPSTATUS.OK, user, "User fetched successfully");
  } catch (error) {
    next(error);
  }
};

// ─── Get Online Users ─────────────────────────────────────────────────────────

export const getOnlineUsers = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const currentUserId = res.locals.userId as number;

    const users = await getOnlineUsersService(currentUserId);

    sendResponse(
      res,
      HTTPSTATUS.OK,
      users,
      "Online users fetched successfully",
    );
  } catch (error) {
    next(error);
  }
};
