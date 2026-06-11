import { Router } from "express";
import { getAllUsers, getUserById, getOnlineUsers } from "./user.controller";
import { isAuthenticated } from "@/shared/middleware/isAuthenticated.middleware";
import { validateMiddleware } from "@/shared/middleware/validate.middleware";
import { getUserByIdSchema } from "./user.schema";

const userRouter = Router();

userRouter.use(isAuthenticated);

userRouter.get("/", getAllUsers);
userRouter.get("/online", getOnlineUsers);
userRouter.get(
  "/:id",
  validateMiddleware({ params: getUserByIdSchema.shape.params }),
  getUserById,
);

export default userRouter;
