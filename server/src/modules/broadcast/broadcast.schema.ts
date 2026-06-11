import { z } from "zod";

export const broadcastListQuerySchema = z.object({
  cursor: z.coerce.number().positive().optional(),
  limit: z.coerce.number().min(1).max(50).default(20),
});

export type BroadcastListQuery = z.infer<typeof broadcastListQuerySchema>;
