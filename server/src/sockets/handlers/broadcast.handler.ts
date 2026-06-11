import { Server, Socket } from "socket.io";
import prisma from "@/shared/lib/prisma.lib";
import { SOCKET_EVENTS } from "@/sockets/socket.events";
import logger from "@/config/logger.config";

export const registerBroadcastHandlers = (io: Server, socket: Socket): void => {
  const senderId = socket.data.userId as number;

  // ─── Send Broadcast ────────────────────────────────────────────────────────
  // client emits: { content: string }
  // emits to ALL connected clients including sender

  socket.on(
    SOCKET_EVENTS.BROADCAST.SEND,
    async (
      payload: { content: string },
      ack?: (response: { broadcastId: number; createdAt: Date }) => void,
    ) => {
      try {
        const { content } = payload;

        if (!content?.trim()) return;

        // save to DB
        const broadcast = await prisma.broadcast.create({
          data: {
            content: content.trim(),
            senderId,
          },
          select: {
            id: true,
            content: true,
            createdAt: true,
            senderId: true,
            sender: { select: { id: true, username: true } },
          },
        });

        // emit to ALL connected clients
        io.emit(SOCKET_EVENTS.BROADCAST.RECEIVE, broadcast);

        // ack back to sender
        if (ack) {
          ack({ broadcastId: broadcast.id, createdAt: broadcast.createdAt });
        }

        logger.info(`Broadcast sent by userId=${senderId}`);
      } catch (error) {
        logger.error("broadcast:send error", { error });
        socket.emit("error", { message: "Failed to send broadcast" });
      }
    },
  );
};
