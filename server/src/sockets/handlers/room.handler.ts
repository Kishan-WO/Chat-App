import { Server, Socket } from "socket.io";
import prisma from "@/shared/lib/prisma.lib";
import { SOCKET_EVENTS } from "@/sockets/socket.events";
import logger from "@/config/logger.config";

export const registerRoomHandlers = (io: Server, socket: Socket): void => {
  const senderId = socket.data.userId as number;

  // ─── Join Room ─────────────────────────────────────────────────────────────
  // client emits: { roomId: number }
  // socket joins the Socket.IO room so it receives room:receive_message

  socket.on(SOCKET_EVENTS.ROOM.JOIN, async (payload: { roomId: number }) => {
    try {
      const { roomId } = payload;

      // verify active membership in DB (REST join endpoint handles the DB write)
      const membership = await prisma.roomMember.findUnique({
        where: { userId_roomId: { userId: senderId, roomId } },
      });

      if (!membership || membership.leftAt) {
        socket.emit("error", { message: "You are not a member of this room" });
        return;
      }

      await socket.join(String(roomId));

      // notify other room members
      socket.to(String(roomId)).emit(SOCKET_EVENTS.ROOM.MEMBER_JOINED, {
        roomId,
        userId: senderId,
      });

      logger.info(`userId=${senderId} joined socket room ${roomId}`);
    } catch (error) {
      logger.error("room:join error", { error });
      socket.emit("error", { message: "Failed to join room" });
    }
  });

  // ─── Leave Room ────────────────────────────────────────────────────────────
  // client emits: { roomId: number }

  socket.on(SOCKET_EVENTS.ROOM.LEAVE, async (payload: { roomId: number }) => {
    try {
      const { roomId } = payload;

      await socket.leave(String(roomId));

      // notify other room members
      socket.to(String(roomId)).emit(SOCKET_EVENTS.ROOM.MEMBER_LEFT, {
        roomId,
        userId: senderId,
      });

      logger.info(`userId=${senderId} left socket room ${roomId}`);
    } catch (error) {
      logger.error("room:leave error", { error });
      socket.emit("error", { message: "Failed to leave room" });
    }
  });

  // ─── Send Room Message ─────────────────────────────────────────────────────
  // client emits: { roomId: number, content: string }
  // broadcasts to all members in the room including sender

  socket.on(
    SOCKET_EVENTS.ROOM.SEND_MESSAGE,
    async (
      payload: { roomId: number; content: string },
      ack?: (response: { messageId: number; createdAt: Date }) => void,
    ) => {
      try {
        const { roomId, content } = payload;

        if (!content?.trim()) return;

        // verify sender is still an active member
        const membership = await prisma.roomMember.findUnique({
          where: { userId_roomId: { userId: senderId, roomId } },
        });

        if (!membership || membership.leftAt) {
          socket.emit("error", {
            message: "You are not a member of this room",
          });
          return;
        }

        // save to DB
        const message = await prisma.roomMessage.create({
          data: {
            content: content.trim(),
            senderId,
            roomId,
          },
          select: {
            id: true,
            content: true,
            createdAt: true,
            roomId: true,
            senderId: true,
            sender: { select: { id: true, username: true } },
          },
        });

        // broadcast to all members in the room (including sender)
        io.to(String(roomId)).emit(SOCKET_EVENTS.ROOM.RECEIVE_MESSAGE, message);

        // ack back to sender
        if (ack) {
          ack({ messageId: message.id, createdAt: message.createdAt });
        }
      } catch (error) {
        logger.error("room:send_message error", { error });
        socket.emit("error", { message: "Failed to send room message" });
      }
    },
  );

  // ─── Room Typing Indicators ────────────────────────────────────────────────
  // client emits: { roomId: number }
  // broadcasts to all other members in the room (excluding sender)

  socket.on(SOCKET_EVENTS.TYPING.START, (payload: { roomId: number }) => {
    if (!payload?.roomId) return;
    socket.to(String(payload.roomId)).emit(SOCKET_EVENTS.TYPING.START, {
      userId: senderId,
      username: socket.data.username,
      roomId: payload.roomId,
    });
  });

  socket.on(SOCKET_EVENTS.TYPING.STOP, (payload: { roomId: number }) => {
    if (!payload?.roomId) return;
    socket.to(String(payload.roomId)).emit(SOCKET_EVENTS.TYPING.STOP, {
      userId: senderId,
      roomId: payload.roomId,
    });
  });
};
