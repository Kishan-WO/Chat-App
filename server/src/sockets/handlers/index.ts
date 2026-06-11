import { Server, Socket } from "socket.io";
import { registerMessageHandlers } from "./message.handler";
import { registerRoomHandlers } from "./room.handler";
import { registerBroadcastHandlers } from "./broadcast.handler";

export const registerHandlers = (io: Server, socket: Socket): void => {
  registerMessageHandlers(io, socket);
  registerRoomHandlers(io, socket);
  registerBroadcastHandlers(io, socket);
};
