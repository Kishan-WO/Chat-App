import { Server, Socket } from "socket.io";
import prisma from "@/shared/lib/prisma.lib";
import { onlineUsers } from "@/shared/lib/cache.lib";
import { SOCKET_EVENTS } from "@/sockets/socket.events";
import logger from "@/config/logger.config";

export const registerMessageHandlers = (io: Server, socket: Socket): void => {
  const senderId = socket.data.userId as number;

  // ─── Send Private Message ──────────────────────────────────────────────────
  // client emits: { receiverId: number, content: string }
  // ack callback: { messageId, status, createdAt }

  socket.on(
    SOCKET_EVENTS.MESSAGE.SEND,
    async (
      payload: { receiverId: number; content: string },
      ack?: (response: {
        messageId: number;
        status: string;
        createdAt: Date;
      }) => void,
    ) => {
      try {
        const { receiverId, content } = payload;

        if (!content?.trim()) return;
        if (senderId === receiverId) return;

        const receiverSocketId = onlineUsers.get(String(receiverId));
        const isReceiverOnline = !!receiverSocketId;

        // save to DB with status based on receiver online state
        const message = await prisma.message.create({
          data: {
            content: content.trim(),
            senderId,
            receiverId,
            status: isReceiverOnline ? "DELIVERED" : "SENT",
          },
          select: {
            id: true,
            content: true,
            status: true,
            createdAt: true,
            senderId: true,
            receiverId: true,
            sender: { select: { id: true, username: true } },
            receiver: { select: { id: true, username: true } },
          },
        });

        // send to receiver if online
        if (isReceiverOnline && receiverSocketId) {
          io.to(receiverSocketId).emit(SOCKET_EVENTS.MESSAGE.RECEIVE, message);

          // notify sender message was delivered
          socket.emit(SOCKET_EVENTS.MESSAGE.DELIVERED, {
            messageId: message.id,
            status: "DELIVERED",
          });
        }

        // ack back to sender (bonus: delivered tick)
        if (ack) {
          ack({
            messageId: message.id,
            status: message.status,
            createdAt: message.createdAt,
          });
        }
      } catch (error) {
        logger.error("message:send error", { error });
        socket.emit("error", { message: "Failed to send message" });
      }
    },
  );

  // ─── Typing Indicators (Private) ──────────────────────────────────────────
  // client emits: { receiverId: number }

  socket.on(SOCKET_EVENTS.TYPING.START, (payload: { receiverId: number }) => {
    if (!payload?.receiverId) return;
    const receiverSocketId = onlineUsers.get(String(payload.receiverId));
    if (!receiverSocketId) return;

    io.to(receiverSocketId).emit(SOCKET_EVENTS.TYPING.START, {
      userId: senderId,
      username: socket.data.username,
    });
  });

  socket.on(SOCKET_EVENTS.TYPING.STOP, (payload: { receiverId: number }) => {
    if (!payload?.receiverId) return;
    const receiverSocketId = onlineUsers.get(String(payload.receiverId));
    if (!receiverSocketId) return;

    io.to(receiverSocketId).emit(SOCKET_EVENTS.TYPING.STOP, {
      userId: senderId,
    });
  });
};
