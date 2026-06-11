import { Router } from "express";
import { register, login, logout, getMe } from "./auth.controller";
import { isAuthenticated } from "@/shared/middleware/isAuthenticated.middleware";
import { validateMiddleware } from "@/shared/middleware/validate.middleware";
import { registerBodySchema, loginBodySchema } from "./auth.schema";

const authRouter = Router();

// public routes
authRouter.post(
  "/register",
  validateMiddleware({ body: registerBodySchema }),
  register,
);
authRouter.post("/login", validateMiddleware({ body: loginBodySchema }), login);

// protected routes
authRouter.post("/logout", isAuthenticated, logout);
authRouter.get("/me", isAuthenticated, getMe);

export default authRouter;
