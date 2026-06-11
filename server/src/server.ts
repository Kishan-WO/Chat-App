import logger from "@/config/logger.config";
import http, { Server } from "node:http";
import envConfig from "./config/env.config";
import app from "./app";
import prisma from "@/shared/lib/prisma.lib";
import { initSocketServer } from "@/sockets/socket.server";

const server = http.createServer(app);
const PORT = envConfig.PORT;

const startServer = async () => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    logger.info("Database connected successfully");

    initSocketServer(server);

    server.listen(PORT, () => {
      logger.info(`Server running on port ${PORT}`);
    });
  } catch (error) {
    if (error instanceof Error) {
      logger.error(`Server START Error: ${error.message}`, {
        stack: error.stack,
      });
    } else {
      logger.error("Server START Error: Unknown error", { error });
    }

    process.exit(1);
  }
};

const handleServerShutdown = async () => {
  try {
    logger.info("Server shutdown initiated...");

    await new Promise<void>((resolve, reject) => {
      server.close((err) => {
        if (err) {
          reject(err);
        } else {
          resolve();
        }
      });
    });

    logger.info("HTTP server closed");

    await prisma.$disconnect();
    logger.info("Database disconnected");

    process.exit(0);
  } catch (error) {
    logger.error("Server shutdown error", {
      err: error instanceof Error ? error : new Error(String(error)),
    });
    process.exit(1);
  }
};

process.on("SIGTERM", () => {
  handleServerShutdown();
});

process.on("SIGINT", () => {
  handleServerShutdown();
});

process.on("uncaughtException", (error) => {
  logger.error(`Uncaught Exception: ${error.message}`, { stack: error.stack });
  process.exit(1);
});

process.on("unhandledRejection", (reason) => {
  logger.error(`Unhandled Rejection: ${reason}`);
  process.exit(1);
});

startServer();
