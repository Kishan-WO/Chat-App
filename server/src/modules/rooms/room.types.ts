import { Prisma } from "@/generated/prisma/client";

// ─── Prisma Payload Types ─────────────────────────────────────────────────────

export type RoomWithMemberCount = Prisma.RoomGetPayload<{
  select: {
    id: true;
    name: true;
    createdAt: true;
    createdById: true;
    createdBy: { select: { id: true; username: true } };
    _count: { select: { members: true } };
  };
}>;

export type RoomWithMembers = Prisma.RoomGetPayload<{
  select: {
    id: true;
    name: true;
    createdAt: true;
    createdById: true;
    createdBy: { select: { id: true; username: true } };
    members: {
      select: {
        joinedAt: true;
        user: { select: { id: true; username: true } };
      };
    };
    _count: { select: { members: true } };
  };
}>;

// ─── Service Return Types ─────────────────────────────────────────────────────

export type RoomListResult = {
  rooms: RoomWithMemberCount[];
  total: number;
};
