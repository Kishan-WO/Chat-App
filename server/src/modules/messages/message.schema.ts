import { z } from "zod";

// ─── Params ───────────────────────────────────────────────────────────────────

export const userIdParamSchema = z.object({
  userId: z.coerce
    .number({ error: "User ID must be a number" })
    .positive("User ID must be a positive number"),
});

export const messageIdParamSchema = z.object({
  id: z.coerce
    .number({ error: "Message ID must be a number" })
    .positive("Message ID must be a positive number"),
});

// ─── Query ────────────────────────────────────────────────────────────────────

export const conversationQuerySchema = z.object({
  cursor: z.coerce.number().positive().optional(),
  limit: z.coerce.number().min(1).max(100).default(30),
});

// ─── Types ────────────────────────────────────────────────────────────────────

export type UserIdParam = z.infer<typeof userIdParamSchema>;
export type MessageIdParam = z.infer<typeof messageIdParamSchema>;
export type ConversationQuery = z.infer<typeof conversationQuerySchema>;
