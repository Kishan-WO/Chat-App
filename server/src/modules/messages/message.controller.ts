import { Request, Response, NextFunction } from "express";
import {
  getConversationService,
  markMessagesAsSeenService,
  deleteMessageService,
  getUnreadCountService,
} from "./message.service";
import { sendResponse } from "@/shared/utils/sendResponse";
import { HTTPSTATUS } from "@/shared/utils/HttpStatusCode";
import { BadRequestException } from "@/shared/utils/ApiError";
import { ErrorCodeEnum } from "@/shared/utils/ErrorCodeEnum";
import type {
  UserIdParam,
  MessageIdParam,
  ConversationQuery,
} from "./message.schema";

// ─── Get Conversation ─────────────────────────────────────────────────────────

export const getConversation = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const currentUserId = res.locals.userId as number;
    const { userId: otherUserId } = req.validated?.params as UserIdParam;
    const query = req.validated?.query as ConversationQuery;

    if (currentUserId === otherUserId) {
      throw new BadRequestException(
        "Cannot fetch conversation with yourself",
        ErrorCodeEnum.INVALID_INPUT,
      );
    }

    const data = await getConversationService(
      currentUserId,
      otherUserId,
      query,
    );

    sendResponse(res, HTTPSTATUS.OK, data, "Conversation fetched successfully");
  } catch (error) {
    next(error);
  }
};

// ─── Mark Messages As Seen ────────────────────────────────────────────────────

export const markMessagesAsSeen = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const currentUserId = res.locals.userId as number;
    const { userId: senderId } = req.validated?.params as UserIdParam;

    const count = await markMessagesAsSeenService(currentUserId, senderId);

    sendResponse(
      res,
      HTTPSTATUS.OK,
      { count },
      `${count} messages marked as seen`,
    );
  } catch (error) {
    next(error);
  }
};

// ─── Delete Message ───────────────────────────────────────────────────────────

export const deleteMessage = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const currentUserId = res.locals.userId as number;
    const { id: messageId } = req.validated?.params as MessageIdParam;

    const result = await deleteMessageService(messageId, currentUserId);

    sendResponse(res, HTTPSTATUS.OK, result, "Message deleted successfully");
  } catch (error) {
    next(error);
  }
};

// ─── Get Unread Count ─────────────────────────────────────────────────────────

export const getUnreadCount = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const currentUserId = res.locals.userId as number;

    const counts = await getUnreadCountService(currentUserId);

    sendResponse(
      res,
      HTTPSTATUS.OK,
      counts,
      "Unread counts fetched successfully",
    );
  } catch (error) {
    next(error);
  }
};
