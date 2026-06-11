import prisma from "@/shared/lib/prisma.lib";
import { NotFoundException, ForbiddenException } from "@/shared/utils/ApiError";
import { ErrorCodeEnum } from "@/shared/utils/ErrorCodeEnum";
import type { ConversationQuery } from "./message.schema";
import type { ConversationResult, UnreadCountMap } from "./message.types";

// ─── Get Conversation ─────────────────────────────────────────────────────────

export const getConversationService = async (
  currentUserId: number,
  otherUserId: number,
  query: ConversationQuery,
): Promise<ConversationResult> => {
  const cursor = query.cursor ? Number(query.cursor) : undefined;
  const limit = Number(query.limit) || 20;

  const otherUser = await prisma.user.findUnique({
    where: { id: otherUserId, deletedAt: null },
    select: { id: true, username: true },
  });

  if (!otherUser) {
    throw new NotFoundException(
      "User not found",
      ErrorCodeEnum.AUTH_USER_NOT_FOUND,
    );
  }

  const messages = await prisma.message.findMany({
    where: {
      deletedAt: null,
      OR: [
        { senderId: currentUserId, receiverId: otherUserId },
        { senderId: otherUserId, receiverId: currentUserId },
      ],
    },
    select: {
      id: true,
      content: true,
      status: true,
      createdAt: true,
      deletedAt: true,
      senderId: true,
      receiverId: true,
      sender: { select: { id: true, username: true } },
      receiver: { select: { id: true, username: true } },
    },
    orderBy: { createdAt: "desc" },
    take: limit,
    ...(cursor && {
      cursor: { id: cursor },
      skip: 1,
    }),
  });

  return {
    messages: messages.reverse(),
    nextCursor: messages.length === limit ? messages[0].id : null,
    otherUser,
  };
};

// ─── Mark Messages As Seen ────────────────────────────────────────────────────

export const markMessagesAsSeenService = async (
  currentUserId: number,
  senderId: number,
): Promise<number> => {
  const updated = await prisma.message.updateMany({
    where: {
      receiverId: currentUserId,
      senderId: senderId,
      status: { not: "SEEN" },
      deletedAt: null,
    },
    data: { status: "SEEN" },
  });

  return updated.count;
};

// ─── Delete Message ───────────────────────────────────────────────────────────

export const deleteMessageService = async (
  messageId: number,
  currentUserId: number,
): Promise<{ messageId: number }> => {
  const message = await prisma.message.findUnique({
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

  await prisma.message.update({
    where: { id: messageId },
    data: { deletedAt: new Date() },
  });

  return { messageId };
};

// ─── Get Unread Count ─────────────────────────────────────────────────────────

export const getUnreadCountService = async (
  currentUserId: number,
): Promise<UnreadCountMap> => {
  const unreadMessages = await prisma.message.groupBy({
    by: ["senderId"],
    where: {
      receiverId: currentUserId,
      status: { not: "SEEN" },
      deletedAt: null,
    },
    _count: { id: true },
  });

  return unreadMessages.reduce<UnreadCountMap>((acc, item) => {
    acc[item.senderId] = item._count.id;
    return acc;
  }, {});
};
