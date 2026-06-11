import { z } from "zod";

export const getUserByIdSchema = z.object({
  params: z.object({
    id: z.coerce
      .number({ error: "User ID must be a number" })
      .positive("User ID must be positive"),
  }),
});

export const getConversationQuerySchema = z.object({
  query: z.object({
    cursor: z.coerce.number().positive().optional(),
    limit: z.coerce.number().min(1).max(100).default(30),
  }),
});

export type GetUserByIdParams = z.infer<typeof getUserByIdSchema>["params"];
