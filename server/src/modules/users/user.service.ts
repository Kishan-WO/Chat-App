import prisma from "@/shared/lib/prisma.lib";
import { onlineUsers } from "@/shared/lib/cache.lib";
import { NotFoundException } from "@/shared/utils/ApiError";
import { ErrorCodeEnum } from "@/shared/utils/ErrorCodeEnum";
import { UserBasic } from "./user.types";

export const getAllUsersService = async (currentUserId: number) => {
  const users: UserBasic[] = await prisma.user.findMany({
    where: { deletedAt: null },
    select: {
      id: true,
      username: true,
      email: true,
      createdAt: true,
    },
    orderBy: { username: "asc" },
  });

  return users
    .filter((user) => user.id !== currentUserId)
    .map((user) => ({
      ...user,
      isOnline: onlineUsers.has(String(user.id)),
    }));
};

export const getUserByIdService = async (userId: number) => {
  const user = await prisma.user.findUnique({
    where: { id: userId, deletedAt: null },
    select: {
      id: true,
      username: true,
      email: true,
      createdAt: true,
    },
  });

  if (!user) {
    throw new NotFoundException(
      "User not found",
      ErrorCodeEnum.AUTH_USER_NOT_FOUND,
    );
  }

  return {
    ...user,
    isOnline: onlineUsers.has(String(user.id)),
  };
};

export const getOnlineUsersService = async (currentUserId: number) => {
  const onlineUserIds = [...onlineUsers.keys()]
    .map(Number)
    .filter((id) => id !== currentUserId);

  if (onlineUserIds.length === 0) return [];

  const users: Pick<UserBasic, 'username' | 'id'>[] = await prisma.user.findMany({
    where: {
      id: { in: onlineUserIds },
      deletedAt: null,
    },
    select: {
      id: true,
      username: true,
    },
  });

  return users.map((user) => ({ ...user, isOnline: true }));
};
