import express, { Request, Response } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import { corsConfig } from "@/config/cors.config";
import { requestIdMiddleware } from "@/shared/middleware/requestId.middleware";
import { stream } from "@/config/logger.config";
import envConfig from "@/config/env.config";
import { sendResponse } from "@/shared/utils/sendResponse";
import { HTTPSTATUS } from "@/shared/utils/HttpStatusCode";
import prisma from "@/shared/lib/prisma.lib";
import { globalErrorHandler } from "@/shared/middleware/globalErrorHandler.middleware";
import apiRoutes from "@/routes/index.js";

const app = express();

app.use(requestIdMiddleware);

app.use(cors(corsConfig));

app.use(express.json());

app.use(express.urlencoded({ extended: true }));

app.use(cookieParser());

app.use(morgan("combined", { stream }));

// Health route
app.get("/health", async (req: Request, res: Response) => {
  const response: {
    status: string;
    timestamp: string;
    database?: {
      status: string;
    };
  } = {
    status: "OK",
    timestamp: new Date().toISOString(),
  };

  if (envConfig.NODE_ENV === "development") {
    try {
      await prisma.$queryRaw`SELECT 1`;

      response.database = {
        status: "connected",
      };
    } catch (error) {
      response.database = {
        status: "disconnected",
      };
    }
  }
  sendResponse(res, HTTPSTATUS.OK, response, "API is live");
});

// Routes
app.use("/api", apiRoutes);

// Global error handler
app.use(globalErrorHandler);

export default app;
