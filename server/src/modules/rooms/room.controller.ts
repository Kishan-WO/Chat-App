import { Request, Response, NextFunction } from "express";
import {
  getAllRoomsService,
  getRoomByIdService,
  createRoomService,
  deleteRoomService,
  addMemberService,
  removeMemberService,
  leaveRoomService,
  getRoomMessagesService,
  deleteRoomMessageService,
} from "./room.service";
import { sendResponse } from "@/shared/utils/sendResponse";
import { HTTPSTATUS } from "@/shared/utils/HttpStatusCode";
import { io } from "@/sockets/socket.server";
import { SOCKET_EVENTS } from "@/sockets/socket.events";
import type {
  RoomIdParam,
  CreateRoomInput,
  AddMemberInput,
  RemoveMemberParam,
  RoomListQuery,
  RoomMessagesQuery,
} from "./room.schema";

// ─── Get All Rooms ────────────────────────────────────────────────────────────

export const getAllRooms = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const query = req.validated?.query as RoomListQuery;
    const data = await getAllRoomsService(query);

    sendResponse(res, HTTPSTATUS.OK, data, "Rooms fetched successfully");
  } catch (error) {
    next(error);
  }
};

// ─── Get Room By Id ───────────────────────────────────────────────────────────

export const getRoomById = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { id } = req.validated?.params as RoomIdParam;
    const room = await getRoomByIdService(id);

    sendResponse(res, HTTPSTATUS.OK, room, "Room fetched successfully");
  } catch (error) {
    next(error);
  }
};

// ─── Create Room ──────────────────────────────────────────────────────────────

export const createRoom = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const currentUserId = res.locals.userId as number;
    const body = req.validated?.body as CreateRoomInput;

    const room = await createRoomService(body, currentUserId);

    sendResponse(res, HTTPSTATUS.CREATED, room, "Room created successfully");
  } catch (error) {
    next(error);
  }
};

// ─── Delete Room ──────────────────────────────────────────────────────────────

export const deleteRoom = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const currentUserId = res.locals.userId as number;
    const { id } = req.validated?.params as RoomIdParam;

    const result = await deleteRoomService(id, currentUserId);

    sendResponse(res, HTTPSTATUS.OK, result, "Room deleted successfully");
  } catch (error) {
    next(error);
  }
};

// ─── Add Member (admin only) ──────────────────────────────────────────────────

export const addMember = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const requesterId = res.locals.userId as number;
    const params = req.validated?.params as RoomIdParam;
    const body = req.validated?.body as AddMemberInput;

    const result = await addMemberService(
      params.id,
      body.userId,
      requesterId,
    );

    io.to(`user:${body.userId}`).emit(SOCKET_EVENTS.ROOM.MEMBER_ADDED, {
      room: result.room,
      addedBy: result.room.createdBy,
      addedUserId: body.userId,
      addedUser: result.addedUser,
    });

    sendResponse(res, HTTPSTATUS.OK, result, "Member added successfully");
  } catch (error) {
    next(error);
  }
};

// ─── Remove Member (admin only) ──────────────────────────────────────────────

export const removeMember = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const requesterId = res.locals.userId as number;
    const { id, userId } = req.validated?.params as RemoveMemberParam;

    const result = await removeMemberService(id, userId, requesterId);

    sendResponse(res, HTTPSTATUS.OK, result, "Member removed successfully");
  } catch (error) {
    next(error);
  }
};

// ─── Leave Room ───────────────────────────────────────────────────────────────

export const leaveRoom = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const currentUserId = res.locals.userId as number;
    const { id } = req.validated?.params as RoomIdParam;

    const result = await leaveRoomService(id, currentUserId);

    sendResponse(res, HTTPSTATUS.OK, result, "Left room successfully");
  } catch (error) {
    next(error);
  }
};

// ─── Get Room Messages ────────────────────────────────────────────────────────

export const getRoomMessages = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const currentUserId = res.locals.userId as number;
    const params = req.validated?.params as RoomIdParam;
    const query = req.validated?.query as RoomMessagesQuery;

    const data = await getRoomMessagesService(
      params.id,
      currentUserId,
      query,
    );

    sendResponse(
      res,
      HTTPSTATUS.OK,
      data,
      "Room messages fetched successfully",
    );
  } catch (error) {
    next(error);
  }
};

// ─── Delete Room Message ──────────────────────────────────────────────────────

export const deleteRoomMessage = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const currentUserId = res.locals.userId as number;
    const { msgId } = req.validated?.params as { msgId: number };

    const result = await deleteRoomMessageService(msgId, currentUserId);

    sendResponse(res, HTTPSTATUS.OK, result, "Message deleted successfully");
  } catch (error) {
    next(error);
  }
};
