import prisma from "@/shared/lib/prisma.lib";
import type { BroadcastListQuery } from "./broadcast.schema";

export const getBroadcastHistoryService = async (query: BroadcastListQuery) => {
  const cursor = query.cursor ? Number(query.cursor) : undefined;
  const limit = Number(query.limit) || 20;

  const broadcasts = await prisma.broadcast.findMany({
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
    broadcasts: broadcasts.reverse(),
    nextCursor: broadcasts.length === limit ? broadcasts[0].id : null,
  };
};
