import { Router } from "express";
import { getBroadcastHistory } from "./broadcast.controller";
import { isAuthenticated } from "@/shared/middleware/isAuthenticated.middleware";
import { validateMiddleware } from "@/shared/middleware/validate.middleware";
import { broadcastListQuerySchema } from "./broadcast.schema";

const broadcastRouter = Router();

broadcastRouter.use(isAuthenticated);

// GET /api/broadcasts  — paginated broadcast history
broadcastRouter.get(
  "/",
  validateMiddleware({ query: broadcastListQuerySchema }),
  getBroadcastHistory,
);

export default broadcastRouter;
