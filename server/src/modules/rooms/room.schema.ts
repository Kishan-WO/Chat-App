import { z } from "zod";

// ─── Params ───────────────────────────────────────────────────────────────────

export const roomIdParamSchema = z.object({
  id: z.coerce
    .number({ error: "Room ID must be a number" })
    .positive("Room ID must be a positive number"),
});

// ─── Body ─────────────────────────────────────────────────────────────────────

export const createRoomBodySchema = z.object({
  name: z
    .string()
    .min(2, "Room name must be at least 2 characters")
    .max(50, "Room name must be at most 50 characters")
    .regex(
      /^[a-zA-Z0-9_-]+$/,
      "Room name can only contain letters, numbers, hyphens and underscores",
    ),
});

export const addMemberBodySchema = z.object({
  userId: z.coerce
    .number({ error: "userId must be a number" })
    .positive("userId must be a positive number"),
});

export const removeMemberParamSchema = z.object({
  id: z.coerce.number({ error: "Room ID must be a number" }).positive(),
  userId: z.coerce.number({ error: "userId must be a number" }).positive(),
});

// ─── Query ────────────────────────────────────────────────────────────────────

export const roomListQuerySchema = z.object({
  cursor: z.coerce.number().positive().optional(),
  limit: z.coerce.number().min(1).max(100).default(20),
});

export const roomMessagesQuerySchema = z.object({
  cursor: z.coerce.number().positive().optional(),
  limit: z.coerce.number().min(1).max(100).default(30),
});

// ─── Types ────────────────────────────────────────────────────────────────────

export type RoomIdParam = z.infer<typeof roomIdParamSchema>;
export type CreateRoomInput = z.infer<typeof createRoomBodySchema>;
export type AddMemberInput = z.infer<typeof addMemberBodySchema>;
export type RemoveMemberParam = z.infer<typeof removeMemberParamSchema>;
export type RoomListQuery = z.infer<typeof roomListQuerySchema>;
export type RoomMessagesQuery = z.infer<typeof roomMessagesQuerySchema>;
