import { NextFunction, Request, Response } from "express";
import { UnauthorizedException } from "@/shared/utils/ApiError";
import { ErrorCodeEnum } from "@/shared/utils/ErrorCodeEnum";

export const isAuthenticated = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  const userId = req.cookies?.user_id;

  if (!userId || isNaN(Number(userId))) {
    next(
      new UnauthorizedException(
        "You must be logged in to access this resource",
        ErrorCodeEnum.ACCESS_UNAUTHORIZED,
      ),
    );
    return;
  }

  res.locals.userId = Number(userId);
  next();
};
