import { Router } from "express";
import authRouter from "@/modules/auth/auth.route";
import broadcastRouter from "@/modules/broadcast/broadcast.route";
import messageRouter from "@/modules/messages/message.route";
import roomRouter from "@/modules/rooms/room.route";
import userRouter from "@/modules/users/user.route";

const apiRouter = Router();

apiRouter.use("/auth", authRouter);

apiRouter.use("/users", userRouter);

apiRouter.use("/messages", messageRouter);

apiRouter.use("/rooms", roomRouter);

apiRouter.use("/broadcasts", broadcastRouter);

export default apiRouter;
