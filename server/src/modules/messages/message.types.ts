import { Prisma } from "@/generated/prisma/client";

// ─── Prisma Payload Types ─────────────────────────────────────────────────────
// Derived from schema — stays in sync automatically when schema changes

export type MessageWithUsers = Prisma.MessageGetPayload<{
  select: {
    id: true;
    content: true;
    status: true;
    createdAt: true;
    deletedAt: true;
    senderId: true;
    receiverId: true;
    sender: { select: { id: true; username: true } };
    receiver: { select: { id: true; username: true } };
  };
}>;

// ─── Service Return Types ─────────────────────────────────────────────────────

export type ConversationResult = {
  messages: MessageWithUsers[];
  nextCursor: number | null;
  otherUser: { id: number; username: string };
};

export type UnreadCountMap = Record<number, number>;
