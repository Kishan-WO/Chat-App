import { Router } from "express";
import {
  getConversation,
  markMessagesAsSeen,
  deleteMessage,
  getUnreadCount,
} from "./message.controller";
import { isAuthenticated } from "@/shared/middleware/isAuthenticated.middleware";
import { validateMiddleware } from "@/shared/middleware/validate.middleware";
import {
  userIdParamSchema,
  messageIdParamSchema,
  conversationQuerySchema,
} from "./message.schema";

const messageRouter = Router();

// all message routes are protected
messageRouter.use(isAuthenticated);

// GET  /api/messages/unread              — unread badge counts per sender
// GET  /api/messages/:userId             — conversation history (paginated)
// PATCH /api/messages/:userId/seen       — mark all from :userId as seen
// DELETE /api/messages/:id               — soft delete own message

messageRouter.get("/unread", getUnreadCount);

messageRouter.get(
  "/:userId",
  validateMiddleware({
    params: userIdParamSchema,
    query: conversationQuerySchema,
  }),
  getConversation,
);

messageRouter.patch(
  "/:userId/seen",
  validateMiddleware({ params: userIdParamSchema }),
  markMessagesAsSeen,
);

messageRouter.delete(
  "/:id",
  validateMiddleware({ params: messageIdParamSchema }),
  deleteMessage,
);

export default messageRouter;
