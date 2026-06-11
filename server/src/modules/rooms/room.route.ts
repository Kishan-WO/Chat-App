import { Router } from "express";
import {
  getAllRooms,
  getRoomById,
  createRoom,
  deleteRoom,
  addMember,
  removeMember,
  leaveRoom,
  getRoomMessages,
  deleteRoomMessage,
} from "./room.controller";
import { isAuthenticated } from "@/shared/middleware/isAuthenticated.middleware";
import { validateMiddleware } from "@/shared/middleware/validate.middleware";
import {
  roomIdParamSchema,
  createRoomBodySchema,
  addMemberBodySchema,
  removeMemberParamSchema,
  roomListQuerySchema,
  roomMessagesQuerySchema,
} from "./room.schema";

// separate schema for msgId param in nested route
import { z } from "zod";

const msgIdParamSchema = z.object({
  id: z.coerce.number().positive(),
  msgId: z.coerce.number().positive("Message ID must be a positive number"),
});

const roomRouter = Router();

// all room routes are protected
roomRouter.use(isAuthenticated);

// GET    /api/rooms                        — list all rooms with member count
// POST   /api/rooms                        — create a room
// GET    /api/rooms/:id                    — room details + members
// DELETE /api/rooms/:id                    — soft delete (creator only)
// POST   /api/rooms/:id/members            — add a member (creator/admin only)
// DELETE /api/rooms/:id/members/:userId    — remove a member (creator/admin only)
// POST   /api/rooms/:id/leave              — leave a room
// GET    /api/rooms/:id/messages           — room message history (paginated)
// DELETE /api/rooms/:id/messages/:msgId    — soft delete own room message

roomRouter.get(
  "/",
  validateMiddleware({ query: roomListQuerySchema }),
  getAllRooms,
);

roomRouter.post(
  "/",
  validateMiddleware({ body: createRoomBodySchema }),
  createRoom,
);

roomRouter.get(
  "/:id",
  validateMiddleware({ params: roomIdParamSchema }),
  getRoomById,
);

roomRouter.delete(
  "/:id",
  validateMiddleware({ params: roomIdParamSchema }),
  deleteRoom,
);

roomRouter.post(
  "/:id/members",
  validateMiddleware({ params: roomIdParamSchema, body: addMemberBodySchema }),
  addMember,
);

roomRouter.delete(
  "/:id/members/:userId",
  validateMiddleware({ params: removeMemberParamSchema }),
  removeMember,
);

roomRouter.post(
  "/:id/leave",
  validateMiddleware({ params: roomIdParamSchema }),
  leaveRoom,
);

roomRouter.get(
  "/:id/messages",
  validateMiddleware({
    params: roomIdParamSchema,
    query: roomMessagesQuerySchema,
  }),
  getRoomMessages,
);

roomRouter.delete(
  "/:id/messages/:msgId",
  validateMiddleware({ params: msgIdParamSchema }),
  deleteRoomMessage,
);

export default roomRouter;
