import api from "./axios";

export const getBroadcastHistoryApi = (params) =>
  api.get("/api/broadcasts", { params });
