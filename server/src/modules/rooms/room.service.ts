import prisma from "@/shared/lib/prisma.lib";
import {
  NotFoundException,
  ForbiddenException,
  ConflictException,
} from "@/shared/utils/ApiError";
import { ErrorCodeEnum } from "@/shared/utils/ErrorCodeEnum";
import type {
  CreateRoomInput,
  RoomListQuery,
  RoomMessagesQuery,
} from "./room.schema";
import type {
  RoomListResult,
  RoomWithMemberCount,
  RoomWithMembers,
} from "./room.types";

// ─── Get All Rooms ────────────────────────────────────────────────────────────
// Returns all active rooms with member count
// Only counts members who haven't left (leftAt is null)

export const getAllRoomsService = async (
  query: RoomListQuery,
): Promise<RoomListResult> => {
  const { cursor, limit } = query;

  const rooms = await prisma.room.findMany({
    where: { deletedAt: null },
    select: {
      id: true,
      name: true,
      createdAt: true,
      createdById: true,
      createdBy: { select: { id: true, username: true } },
      _count: {
        select: {
          members: { where: { leftAt: null } }, // only active members
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: limit,
    ...(cursor && { cursor: { id: cursor }, skip: 1 }),
  });

  const total = await prisma.room.count({ where: { deletedAt: null } });

  return { rooms, total };
};

// ─── Get Room By Id ───────────────────────────────────────────────────────────
// Returns room details with full member list

export const getRoomByIdService = async (
  roomId: number,
): Promise<RoomWithMembers> => {
  const room = await prisma.room.findUnique({
    where: { id: roomId, deletedAt: null },
    select: {
      id: true,
      name: true,
      createdAt: true,
      createdById: true,
      createdBy: { select: { id: true, username: true } },
      members: {
        where: { leftAt: null }, // only active members
        select: {
          joinedAt: true,
          user: { select: { id: true, username: true } },
        },
      },
      _count: {
        select: { members: { where: { leftAt: null } } },
      },
    },
  });

  if (!room) {
    throw new NotFoundException(
      "Room not found",
      ErrorCodeEnum.RESOURCE_NOT_FOUND,
    );
  }

  return room;
};

// ─── Create Room ──────────────────────────────────────────────────────────────

export const createRoomService = async (
  input: CreateRoomInput,
  createdById: number,
) => {
  const existing = await prisma.room.findUnique({
    where: { name: input.name },
  });

  if (existing) {
    if (!existing.deletedAt) {
      // active room with this name already exists
      throw new ConflictException(
        `Room "${input.name}" already exists`,
        ErrorCodeEnum.RESOURCE_CONFLICT_ERROR,
      );
    }

    // soft-deleted room with this name — restore it and reassign to new creator
    const room = await prisma.room.update({
      where: { id: existing.id },
      data: {
        deletedAt: null,
        createdById,
        members: {
          // clear old memberships and add new creator
          updateMany: {
            where: { leftAt: null },
            data: { leftAt: new Date() },
          },
        },
      },
      select: {
        id: true,
        name: true,
        createdAt: true,
        createdById: true,
        createdBy: { select: { id: true, username: true } },
        _count: { select: { members: true } },
      },
    });

    // add new creator as member
    await prisma.roomMember.upsert({
      where: { userId_roomId: { userId: createdById, roomId: existing.id } },
      update: { leftAt: null },
      create: { userId: createdById, roomId: existing.id },
    });

    // re-fetch with correct member count
    const updatedCount = await prisma.roomMember.count({
      where: { roomId: existing.id, leftAt: null },
    });

    return { ...room, _count: { members: updatedCount } };
  }

  const room = await prisma.room.create({
    data: {
      name: input.name,
      createdById,
      // auto-join creator as first member
      members: {
        create: { userId: createdById },
      },
    },
    select: {
      id: true,
      name: true,
      createdAt: true,
      createdById: true,
      createdBy: { select: { id: true, username: true } },
      _count: { select: { members: true } },
    },
  });

  return room;
};

// ─── Delete Room ──────────────────────────────────────────────────────────────
// Soft delete — only room creator can delete

export const deleteRoomService = async (
  roomId: number,
  currentUserId: number,
): Promise<{ roomId: number }> => {
  const room = await prisma.room.findUnique({
    where: { id: roomId },
  });

  if (!room || room.deletedAt) {
    throw new NotFoundException(
      "Room not found",
      ErrorCodeEnum.RESOURCE_NOT_FOUND,
    );
  }

  if (room.createdById !== currentUserId) {
    throw new ForbiddenException(
      "Only the room creator can delete this room",
      ErrorCodeEnum.ACCESS_FORBIDDEN,
    );
  }

  await prisma.room.update({
    where: { id: roomId },
    data: { deletedAt: new Date() },
  });

  // soft-delete all messages in the room
  await prisma.roomMessage.updateMany({
    where: { roomId, deletedAt: null },
    data: { deletedAt: new Date() },
  });

  return { roomId };
};

// ─── Add Member (admin only) ──────────────────────────────────────────────────
// Only the room creator can add members

export const addMemberService = async (
  roomId: number,
  targetUserId: number,
  requesterId: number,
) => {
  const room = await prisma.room.findUnique({
    where: { id: roomId, deletedAt: null },
    select: {
      id: true,
      name: true,
      createdAt: true,
      createdById: true,
      createdBy: { select: { id: true, username: true } },
      _count: { select: { members: { where: { leftAt: null } } } },
    },
  });

  if (!room) {
    throw new NotFoundException(
      "Room not found",
      ErrorCodeEnum.RESOURCE_NOT_FOUND,
    );
  }

  if (room.createdById !== requesterId) {
    throw new ForbiddenException(
      "Only the room creator can add members",
      ErrorCodeEnum.ACCESS_FORBIDDEN,
    );
  }

  const targetUser = await prisma.user.findUnique({
    where: { id: targetUserId },
    select: { id: true, username: true },
  });

  if (!targetUser) {
    throw new NotFoundException(
      "User not found",
      ErrorCodeEnum.AUTH_USER_NOT_FOUND,
    );
  }

  // upsert — handles re-adding after leaving (clears leftAt)
  await prisma.roomMember.upsert({
    where: { userId_roomId: { userId: targetUserId, roomId } },
    update: { leftAt: null },
    create: { userId: targetUserId, roomId },
  });

  const updatedRoom = await prisma.room.findUnique({
    where: { id: roomId, deletedAt: null },
    select: {
      id: true,
      name: true,
      createdAt: true,
      createdById: true,
      createdBy: { select: { id: true, username: true } },
      _count: { select: { members: { where: { leftAt: null } } } },
    },
  });

  return {
    room: updatedRoom as RoomWithMemberCount,
    memberCount: updatedRoom?._count.members ?? 0,
    addedUser: targetUser,
  };
};

// ─── Remove Member (admin only) ───────────────────────────────────────────────
// Only the room creator can remove members (cannot remove themselves)

export const removeMemberService = async (
  roomId: number,
  targetUserId: number,
  requesterId: number,
) => {
  const room = await prisma.room.findUnique({
    where: { id: roomId, deletedAt: null },
  });

  if (!room) {
    throw new NotFoundException(
      "Room not found",
      ErrorCodeEnum.RESOURCE_NOT_FOUND,
    );
  }

  if (room.createdById !== requesterId) {
    throw new ForbiddenException(
      "Only the room creator can remove members",
      ErrorCodeEnum.ACCESS_FORBIDDEN,
    );
  }

  if (targetUserId === requesterId) {
    throw new ForbiddenException(
      "Admin cannot remove themselves — delete the room instead",
      ErrorCodeEnum.ACCESS_FORBIDDEN,
    );
  }

  const membership = await prisma.roomMember.findUnique({
    where: { userId_roomId: { userId: targetUserId, roomId } },
  });

  if (!membership || membership.leftAt) {
    throw new NotFoundException(
      "User is not a member of this room",
      ErrorCodeEnum.RESOURCE_NOT_FOUND,
    );
  }

  await prisma.roomMember.update({
    where: { userId_roomId: { userId: targetUserId, roomId } },
    data: { leftAt: new Date() },
  });

  const memberCount = await prisma.roomMember.count({
    where: { roomId, leftAt: null },
  });

  return { roomId, memberCount, removedUserId: targetUserId };
};

export const leaveRoomService = async (
  roomId: number,
  userId: number,
): Promise<{ roomId: number; memberCount: number }> => {
  const membership = await prisma.roomMember.findUnique({
    where: { userId_roomId: { userId, roomId } },
  });

  if (!membership || membership.leftAt) {
    throw new NotFoundException(
      "You are not a member of this room",
      ErrorCodeEnum.RESOURCE_NOT_FOUND,
    );
  }

  await prisma.roomMember.update({
    where: { userId_roomId: { userId, roomId } },
    data: { leftAt: new Date() },
  });

  const memberCount = await prisma.roomMember.count({
    where: { roomId, leftAt: null },
  });

  return { roomId, memberCount };
};

// ─── Get Room Messages ────────────────────────────────────────────────────────
// Cursor-based pagination — same pattern as private messages

export const getRoomMessagesService = async (
  roomId: number,
  userId: number,
  query: RoomMessagesQuery,
) => {
  const cursor = query.cursor ? Number(query.cursor) : undefined;
  const limit = Number(query.limit) || 20;

  // verify room exists and user is an active member
  const membership = await prisma.roomMember.findUnique({
    where: { userId_roomId: { userId, roomId } },
  });

  if (!membership || membership.leftAt) {
    throw new ForbiddenException(
      "You must be a member of this room to view messages",
      ErrorCodeEnum.ACCESS_FORBIDDEN,
    );
  }

  const messages = await prisma.roomMessage.findMany({
    where: { roomId, deletedAt: null },
    select: {
      id: true,
      content: true,
      createdAt: true,
      senderId: true,
      sender: { select: { id: true, username: true } },
    },
    orderBy: { createdAt: "desc" },
    take: limit,
    ...(cursor && { cursor: { id: cursor }, skip: 1 }),
  });

  return {
    messages: messages.reverse(),
    nextCursor: messages.length === limit ? messages[0].id : null,
  };
};

// ─── Delete Room Message ──────────────────────────────────────────────────────

export const deleteRoomMessageService = async (
  messageId: number,
  currentUserId: number,
): Promise<{ messageId: number }> => {
  const message = await prisma.roomMessage.findUnique({
    where: { id: messageId },
  });

  if (!message || message.deletedAt) {
    throw new NotFoundException(
      "Message not found",
      ErrorCodeEnum.RESOURCE_NOT_FOUND,
    );
  }

  if (message.senderId !== currentUserId) {
    throw new ForbiddenException(
      "You can only delete your own messages",
      ErrorCodeEnum.ACCESS_FORBIDDEN,
    );
  }

  await prisma.roomMessage.update({
    where: { id: messageId },
    data: { deletedAt: new Date() },
  });

  return { messageId };
};
