import { Request, Response, NextFunction } from "express";
import { getBroadcastHistoryService } from "./broadcast.service";
import { sendResponse } from "@/shared/utils/sendResponse";
import { HTTPSTATUS } from "@/shared/utils/HttpStatusCode";
import type { BroadcastListQuery } from "./broadcast.schema";

export const getBroadcastHistory = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const query = req.validated?.query as BroadcastListQuery;
    const data = await getBroadcastHistoryService(query);

    sendResponse(
      res,
      HTTPSTATUS.OK,
      data,
      "Broadcast history fetched successfully",
    );
  } catch (error) {
    next(error);
  }
};

