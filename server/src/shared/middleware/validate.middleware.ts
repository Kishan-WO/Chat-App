import type { NextFunction, Request, Response } from "express";
import type { ZodTypeAny } from "zod";
import { ApiError } from "@/shared/utils/ApiError.js";
import { ErrorCodeEnum } from "@/shared/utils/ErrorCodeEnum.js";
import { HTTPSTATUS } from "@/shared/utils/HttpStatusCode.js";

interface Schema {
  body?: ZodTypeAny;
  query?: ZodTypeAny;
  params?: ZodTypeAny;
}

interface ValidationError {
  path: string;
  message: string;
}

export const validateMiddleware =
  (schema: Schema) => (req: Request, _res: Response, next: NextFunction) => {
    const errors: ValidationError[] = [];
    const validated: {
      body?: unknown;
      query?: unknown;
      params?: unknown;
    } = {};

    if (schema.body) {
      const result = schema.body.safeParse(req.body);

      if (!result.success) {
        errors.push(
          ...result.error.issues.map((issue) => ({
            path: `body.${issue.path.join(".") || "root"}`,
            message: issue.message,
          })),
        );
      } else {
        validated.body = result.data;
      }
    }

    if (schema.query) {
      const result = schema.query.safeParse(req.query);

      if (!result.success) {
        errors.push(
          ...result.error.issues.map((issue) => ({
            path: `query.${issue.path.join(".") || "root"}`,
            message: issue.message,
          })),
        );
      } else {
        validated.query = result.data;
      }
    }

    if (schema.params) {
      const result = schema.params.safeParse(req.params);

      if (!result.success) {
        errors.push(
          ...result.error.issues.map((issue) => ({
            path: `params.${issue.path.join(".") || "root"}`,
            message: issue.message,
          })),
        );
      } else {
        validated.params = result.data;
      }
    }

    if (errors.length > 0) {
      next(
        new ApiError(
          "Validation failed",
          HTTPSTATUS.BAD_REQUEST,
          ErrorCodeEnum.VALIDATION_ERROR,
          errors,
        ),
      );
      return;
    }

    req.validated = {
      ...(req.validated ?? {}),
      ...validated,
    };

    next();
  };
