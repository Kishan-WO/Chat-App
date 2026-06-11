import api from "./axios";

export const getAllUsersApi = () => api.get("/api/users");
export const getOnlineUsersApi = () => api.get("/api/users/online");
export const getUserByIdApi = (userId) => api.get(`/api/users/${userId}`);
