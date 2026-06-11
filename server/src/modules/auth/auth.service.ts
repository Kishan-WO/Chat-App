import prisma from "@/shared/lib/prisma.lib";
import {
  ConflictException,
  UnauthorizedException,
  NotFoundException,
} from "@/shared/utils/ApiError";
import { ErrorCodeEnum } from "@/shared/utils/ErrorCodeEnum";
import { hashPassword, comparePassword } from "./auth.helper";
import type { RegisterInput, LoginInput } from "./auth.schema";

export const registerService = async (input: RegisterInput) => {
  const { username, email, password } = input;

  const existingEmail = await prisma.user.findUnique({
    where: { email },
  });

  if (existingEmail) {
    throw new ConflictException(
      "Email already registered",
      ErrorCodeEnum.AUTH_EMAIL_ALREADY_EXISTS,
    );
  }

  const existingUsername = await prisma.user.findUnique({
    where: { username },
  });

  if (existingUsername) {
    throw new ConflictException(
      "Username already taken",
      ErrorCodeEnum.AUTH_USERNAME_ALREADY_EXISTS,
    );
  }

  const hashedPassword = await hashPassword(password);

  const user = await prisma.user.create({
    data: { username, email, password: hashedPassword },
    select: {
      id: true,
      username: true,
      email: true,
      createdAt: true,
    },
  });

  return user;
};

export const loginService = async (input: LoginInput) => {
  const { email, password } = input;

  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user) {
    throw new UnauthorizedException(
      "Invalid email or password",
      ErrorCodeEnum.ACCESS_UNAUTHORIZED,
    );
  }

  if (user.deletedAt) {
    throw new UnauthorizedException(
      "Account has been deactivated",
      ErrorCodeEnum.ACCESS_UNAUTHORIZED,
    );
  }

  const isPasswordValid = await comparePassword(password, user.password);

  if (!isPasswordValid) {
    throw new UnauthorizedException(
      "Invalid email or password",
      ErrorCodeEnum.ACCESS_UNAUTHORIZED,
    );
  }

  const { password: _, ...userWithoutPassword } = user;

  return userWithoutPassword;
};

export const getMeService = async (userId: number) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      username: true,
      email: true,
      createdAt: true,
    },
  });

  if (!user) {
    throw new NotFoundException(
      "User not found",
      ErrorCodeEnum.AUTH_USER_NOT_FOUND,
    );
  }

  return user;
};
