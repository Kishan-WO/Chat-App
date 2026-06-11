import { Server } from "socket.io";
import { Server as HttpServer } from "node:http";
import { parse } from "cookie";
import envConfig from "@/config/env.config";
import { onlineUsers } from "@/shared/lib/cache.lib";
import { SOCKET_EVENTS } from "./socket.events";
import { registerHandlers } from "./handlers/index";
import logger from "@/config/logger.config";
import prisma from "@/shared/lib/prisma.lib";

let io: Server;
const getUserRoom = (userId: number) => `user:${userId}`;

export const initSocketServer = (httpServer: HttpServer): void => {
  io = new Server(httpServer, {
    cors: {
      origin: envConfig.CLIENT_ORIGIN,
      credentials: true,
    },
  });

  // ─── Auth Middleware ────────────────────────────────────────────────────────
  io.use((socket, next) => {
    const cookieHeader = socket.handshake.headers.cookie;

    if (!cookieHeader) {
      return next(new Error("Unauthorized: no cookie"));
    }

    const cookies = parse(cookieHeader);
    const userId = cookies.user_id;

    if (!userId || isNaN(Number(userId))) {
      return next(new Error("Unauthorized: invalid user_id"));
    }

    socket.data.userId = Number(userId);
    next();
  });

  // ─── Connection ─────────────────────────────────────────────────────────────
  io.on("connection", async (socket) => {
    const userId = socket.data.userId as number;

    logger.info(`Socket connected: userId=${userId} socketId=${socket.id}`);

    // fetch username once and store on socket for use in disconnect too
    const dbUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { username: true },
    });
    const username = dbUser?.username ?? String(userId);
    socket.data.username = username;
    await socket.join(getUserRoom(userId));

    // track in online users cache
    onlineUsers.set(String(userId), socket.id);

    // broadcast updated online list to ALL clients (including newly connected)
    const onlineUserIds = [...onlineUsers.keys()].map(Number);
    io.emit(SOCKET_EVENTS.ONLINE.USERS_LIST, { userIds: onlineUserIds });

    // notify everyone this user just came online — include username for toasts
    io.emit(SOCKET_EVENTS.ONLINE.USER_CONNECTED, { userId, username });

    // register all event handlers
    registerHandlers(io, socket);

    // ─── Disconnect ───────────────────────────────────────────────────────────
    socket.on("disconnect", () => {
      logger.info(
        `Socket disconnected: userId=${userId} socketId=${socket.id}`,
      );

      onlineUsers.delete(String(userId));

      // broadcast updated online list to ALL remaining clients
      const updatedOnlineUserIds = [...onlineUsers.keys()].map(Number);
      io.emit(SOCKET_EVENTS.ONLINE.USERS_LIST, { userIds: updatedOnlineUserIds });

      io.emit(SOCKET_EVENTS.ONLINE.USER_DISCONNECTED, { userId, username: socket.data.username });
    });
  });
};

export { io };
