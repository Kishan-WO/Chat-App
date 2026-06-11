import api from "./axios";

export const getConversationApi = (userId, params) =>
  api.get(`/api/messages/${userId}`, { params });

export const markAsSeenApi = (userId) =>
  api.patch(`/api/messages/${userId}/seen`);

export const deleteMessageApi = (messageId) =>
  api.delete(`/api/messages/${messageId}`);

export const getUnreadCountApi = () => api.get("/api/messages/unread");
