import { useState, useEffect, useCallback, useRef } from "react";
import { ChatContext } from "./ChatContext";
import { SOCKET_EVENTS } from "../../sockets/socket.events";
import useSocket from "../../hooks/useSocket";
import useAuth from "../../hooks/useAuth";
import {
  getConversationApi,
  markAsSeenApi,
  getUnreadCountApi,
} from "../../api/message.api";
import { getRoomMessagesApi, getAllRoomsApi } from "../../api/room.api";
import { getBroadcastHistoryApi } from "../../api/broadcast.api";
import toast from "react-hot-toast";

const mergeRoomIntoList = (rooms, room) => {
  const index = rooms.findIndex((existingRoom) => existingRoom.id === room.id);

  if (index === -1) {
    return [room, ...rooms];
  }

  const nextRooms = [...rooms];
  nextRooms[index] = {
    ...nextRooms[index],
    ...room,
    _count: {
      ...nextRooms[index]._count,
      ...room._count,
    },
  };

  return nextRooms;
};

// ─── Chat Types ───────────────────────────────────────────────────────────────
// activeChat = { type: "private" | "room" | "broadcast", id: number | null }

const ChatProvider = ({ children }) => {
  const { socket } = useSocket();
  const { user } = useAuth();

  // keep a ref so callbacks always have the latest user without re-creating them
  const userRef = useRef(user);
  useEffect(() => { userRef.current = user; }, [user]);

  const [activeChat, setActiveChat] = useState(null);
  // { type: "private" | "room" | "broadcast", id: number | null }

  // keep a ref so socket handlers always have the latest activeChat
  const activeChatRef = useRef(activeChat);
  useEffect(() => { activeChatRef.current = activeChat; }, [activeChat]);

  const [messages, setMessages] = useState([]);
  // current chat messages

  const [rooms, setRooms] = useState([]);
  const [unreadCounts, setUnreadCounts] = useState({});
  // { [senderId]: count }

  const [typingUsers, setTypingUsers] = useState([]);
  // userIds currently typing in active chat

  const [loadingMessages, setLoadingMessages] = useState(false);

  // ─── Load rooms on mount ──────────────────────────────────────────────────
  useEffect(() => {
    const fetchRooms = async () => {
      try {
        const res = await getAllRoomsApi();
        const fetchedRooms = res.data.data.rooms;
        setRooms((prev) => {
          if (prev.length === 0) {
            return fetchedRooms;
          }

          return fetchedRooms.reduce(
            (acc, room) => mergeRoomIntoList(acc, room),
            prev,
          );
        });
      } catch {
        toast.error("Failed to load rooms");
      }
    };
    fetchRooms();
  }, []);

  // ─── Load unread counts on mount ──────────────────────────────────────────
  useEffect(() => {
    const fetchUnread = async () => {
      try {
        const res = await getUnreadCountApi();
        setUnreadCounts(res.data.data);
      } catch {
        // silent fail
      }
    };
    fetchUnread();
  }, []);

  // ─── Open a chat ──────────────────────────────────────────────────────────
  const openChat = useCallback(
    async (type, id = null) => {
      setActiveChat({ type, id });
      setMessages([]);
      setTypingUsers([]);
      setLoadingMessages(true);

      try {
        if (type === "private" && id) {
          const res = await getConversationApi(id, { limit: 30 });
          setMessages(res.data.data.messages);

          // mark as seen
          await markAsSeenApi(id);
          setUnreadCounts((prev) => ({ ...prev, [id]: 0 }));

        } else if (type === "room" && id) {
          const res = await getRoomMessagesApi(id, { limit: 30 });
          setMessages(res.data.data.messages);

          // tell socket to join the room channel
          socket?.emit(SOCKET_EVENTS.ROOM.JOIN, { roomId: id });
        } else if (type === "broadcast") {
          const res = await getBroadcastHistoryApi({ limit: 30 });
          setMessages(res.data.data.broadcasts);
        }
      } catch (err) {
        const status = err?.response?.status;
        if (status === 403) {
          toast.error("You are not a member of this room");
        } else {
          toast.error("Failed to load messages");
        }
        // reset active chat so the window closes
        setActiveChat(null);
      } finally {
        setLoadingMessages(false);
      }
    },
    [socket],
  );

  // ─── Close chat ───────────────────────────────────────────────────────────
  const closeChat = useCallback(() => {
    if (activeChat?.type === "room" && activeChat?.id) {
      socket?.emit(SOCKET_EVENTS.ROOM.LEAVE, { roomId: activeChat.id });
    }
    setActiveChat(null);
    setMessages([]);
    setTypingUsers([]);
  }, [activeChat, socket]);

  // ─── Socket: receive private message ─────────────────────────────────────
  useEffect(() => {
    if (!socket) return;

    const handleReceiveMessage = (message) => {
      // if chat is open with this sender → append
      if (
        activeChatRef.current?.type === "private" &&
        activeChatRef.current?.id === message.senderId
      ) {
        setMessages((prev) => [...prev, message]);
        markAsSeenApi(message.senderId).catch(() => { });
      } else {
        // increment unread badge
        setUnreadCounts((prev) => ({
          ...prev,
          [message.senderId]: (prev[message.senderId] ?? 0) + 1,
        }));
        toast(`New message from ${message.sender.username}`, { icon: "💬" });
      }
    };

    socket.on(SOCKET_EVENTS.MESSAGE.RECEIVE, handleReceiveMessage);
    return () => socket.off(SOCKET_EVENTS.MESSAGE.RECEIVE, handleReceiveMessage);
  }, [socket]);

  // ─── Socket: receive room message ─────────────────────────────────────────
  useEffect(() => {
    if (!socket) return;

    const handleRoomMessage = (message) => {
      if (activeChatRef.current?.type === "room" && activeChatRef.current?.id === message.roomId) {
        setMessages((prev) => [...prev, message]);
      }
    };

    socket.on(SOCKET_EVENTS.ROOM.RECEIVE_MESSAGE, handleRoomMessage);
    return () => socket.off(SOCKET_EVENTS.ROOM.RECEIVE_MESSAGE, handleRoomMessage);
  }, [socket]);

  // ─── Socket: receive broadcast ────────────────────────────────────────────
  useEffect(() => {
    if (!socket) return;

    const handleBroadcast = (broadcast) => {
      if (activeChatRef.current?.type === "broadcast") {
        setMessages((prev) => [...prev, broadcast]);
      } else {
        toast(`📢 ${broadcast.sender.username}: ${broadcast.content}`);
      }
    };

    socket.on(SOCKET_EVENTS.BROADCAST.RECEIVE, handleBroadcast);
    return () => socket.off(SOCKET_EVENTS.BROADCAST.RECEIVE, handleBroadcast);
  }, [socket]);

  // ─── Socket: typing indicators ────────────────────────────────────────────
  useEffect(() => {
    if (!socket) return;

    const handleTypingStart = ({ userId, username, roomId }) => {
      // for room typing: only apply if the event belongs to the active room
      if (roomId !== undefined) {
        if (activeChatRef.current?.type !== "room" || activeChatRef.current?.id !== roomId) return;
      }
      setTypingUsers((prev) =>
        prev.some((u) => u.userId === userId)
          ? prev
          : [...prev, { userId, username: username ?? String(userId) }]
      );
    };

    const handleTypingStop = ({ userId }) => {
      setTypingUsers((prev) => prev.filter((u) => u.userId !== userId));
    };

    socket.on(SOCKET_EVENTS.TYPING.START, handleTypingStart);
    socket.on(SOCKET_EVENTS.TYPING.STOP, handleTypingStop);

    return () => {
      socket.off(SOCKET_EVENTS.TYPING.START, handleTypingStart);
      socket.off(SOCKET_EVENTS.TYPING.STOP, handleTypingStop);
    };
  }, [socket]);

  // ─── Send private message ─────────────────────────────────────────────────
  useEffect(() => {
    if (!socket) return;

    const handleMemberAdded = ({ room, addedBy, addedUserId }) => {
      if (addedUserId !== userRef.current?.id) return;

      const adminName = addedBy?.username ?? "An admin";
      toast.success(`${adminName} added you to ${room.name}`);
      setRooms((prev) => mergeRoomIntoList(prev, room));
    };

    socket.on(SOCKET_EVENTS.ROOM.MEMBER_ADDED, handleMemberAdded);
    return () => {
      socket.off(SOCKET_EVENTS.ROOM.MEMBER_ADDED, handleMemberAdded);
    };
  }, [socket]);

  const sendMessage = useCallback(
    (receiverId, content) => {
      if (!socket || !content.trim()) return;

      socket.emit(
        SOCKET_EVENTS.MESSAGE.SEND,
        { receiverId, content },
        (ack) => {
          // ack received — add the sent message to local state so sender sees it
          if (ack?.messageId) {
            setMessages((prev) => [
              ...prev,
              {
                id: ack.messageId,
                content: content.trim(),
                senderId: userRef.current?.id ?? null,
                receiverId,
                status: ack.status,
                createdAt: ack.createdAt,
                sender: null,
                receiver: null,
              },
            ]);
          }
        },
      );
    },
    [socket],
  );

  // ─── Send room message ────────────────────────────────────────────────────
  const sendRoomMessage = useCallback(
    (roomId, content) => {
      if (!socket || !content.trim()) return;

      socket.emit(
        SOCKET_EVENTS.ROOM.SEND_MESSAGE,
        { roomId, content },
        (ack) => {
          console.log("Room message ack:", ack);
        },
      );
    },
    [socket],
  );

  // ─── Send broadcast ───────────────────────────────────────────────────────
  const sendBroadcast = useCallback(
    (content) => {
      if (!socket || !content.trim()) return;

      socket.emit(
        SOCKET_EVENTS.BROADCAST.SEND,
        { content },
        (ack) => {
          console.log("Broadcast ack:", ack);
        },
      );
    },
    [socket],
  );

  // ─── Emit typing ──────────────────────────────────────────────────────────
  const emitTypingStart = useCallback(
    (id, type = "private") => {
      if (type === "room") {
        socket?.emit(SOCKET_EVENTS.TYPING.START, { roomId: id });
      } else {
        socket?.emit(SOCKET_EVENTS.TYPING.START, { receiverId: id });
      }
    },
    [socket],
  );

  const emitTypingStop = useCallback(
    (id, type = "private") => {
      if (type === "room") {
        socket?.emit(SOCKET_EVENTS.TYPING.STOP, { roomId: id });
      } else {
        socket?.emit(SOCKET_EVENTS.TYPING.STOP, { receiverId: id });
      }
    },
    [socket],
  );

  // ─── Add room to list ─────────────────────────────────────────────────────
  const addRoom = useCallback((room) => {
    setRooms((prev) => mergeRoomIntoList(prev, room));
  }, []);

  // ─── Remove room from list ────────────────────────────────────────────────
  const removeRoom = useCallback((roomId) => {
    setRooms((prev) => prev.filter((r) => r.id !== roomId));
  }, []);

  return (
    <ChatContext.Provider
      value={{
        activeChat,
        messages,
        rooms,
        unreadCounts,
        typingUsers,
        loadingMessages,
        openChat,
        closeChat,
        sendMessage,
        sendRoomMessage,
        sendBroadcast,
        emitTypingStart,
        emitTypingStop,
        addRoom,
        removeRoom,
        setRooms,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
};

export default ChatProvider;
