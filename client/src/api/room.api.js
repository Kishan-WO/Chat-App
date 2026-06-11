import api from "./axios";

export const getAllRoomsApi = (params) => api.get("/api/rooms", { params });
export const getRoomByIdApi = (roomId) => api.get(`/api/rooms/${roomId}`);
export const createRoomApi = (data) => api.post("/api/rooms", data);
export const deleteRoomApi = (roomId) => api.delete(`/api/rooms/${roomId}`);
export const addMemberApi = (roomId, userId) => api.post(`/api/rooms/${roomId}/members`, { userId });
export const removeMemberApi = (roomId, userId) => api.delete(`/api/rooms/${roomId}/members/${userId}`);
export const leaveRoomApi = (roomId) => api.post(`/api/rooms/${roomId}/leave`);
export const getRoomMessagesApi = (roomId, params) =>
  api.get(`/api/rooms/${roomId}/messages`, { params });
export const deleteRoomMessageApi = (roomId, msgId) =>
  api.delete(`/api/rooms/${roomId}/messages/${msgId}`);
