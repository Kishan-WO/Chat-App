export const SOCKET_EVENTS = {
  ONLINE: {
    USER_CONNECTED: "online:user_connected",
    USER_DISCONNECTED: "online:user_disconnected",
    USERS_LIST: "online:users_list",
  },
  MESSAGE: {
    SEND: "message:send",
    RECEIVE: "message:receive",
    DELIVERED: "message:delivered",
    DELETED: "message:deleted",
  },
  ROOM: {
    JOIN: "room:join",
    LEAVE: "room:leave",
    SEND_MESSAGE: "room:send_message",
    RECEIVE_MESSAGE: "room:receive_message",
    MEMBER_JOINED: "room:member_joined",
    MEMBER_LEFT: "room:member_left",
    MEMBER_ADDED: "room:member_added",
  },
  BROADCAST: {
    SEND: "broadcast:send",
    RECEIVE: "broadcast:receive",
  },
  TYPING: {
    START: "typing:start",
    STOP: "typing:stop",
  },
} as const;
