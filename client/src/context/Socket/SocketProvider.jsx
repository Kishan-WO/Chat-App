import { useEffect, useRef, useState } from "react";
import { SocketContext } from "./SocketContext";
import { SOCKET_EVENTS } from "../../sockets/socket.events";
import useAuth from "../../hooks/useAuth";
import { io } from "socket.io-client";
import toast from "react-hot-toast";

const SocketProvider = ({ children }) => {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [onlineUserIds, setOnlineUserIds] = useState([]);
  const socketRef = useRef(null);

  useEffect(() => {
    // user logged out — tear down existing socket
    if (!user) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
        setSocket(null);
        setOnlineUserIds([]);
      }
      return;
    }

    // already have a live socket for this session — do nothing
    if (socketRef.current) return;

    // create a new socket instance for this session
    const s = io(import.meta.env.VITE_SOCKET_URL, {
      withCredentials: true,
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    socketRef.current = s;
    setSocket(s);

    // ─── Online users list ────────────────────────────────────────────────
    const handleUsersList = ({ userIds }) => {
      setOnlineUserIds(userIds);
    };

    // ─── User connected toast (skip own connection) ───────────────────────
    const handleUserConnected = ({ userId, username }) => {
      if (userId !== user.id) {
        toast.success(`${username ?? "Someone"} joined`);
      }
    };

    // ─── User disconnected toast ──────────────────────────────────────────
    const handleUserDisconnected = ({ username }) => {
      toast(`${username ?? "Someone"} left`, { icon: "👋" });
    };

    // ─── Socket error ─────────────────────────────────────────────────────
    const handleError = ({ message }) => {
      toast.error(message ?? "Socket error");
    };

    s.on(SOCKET_EVENTS.ONLINE.USERS_LIST, handleUsersList);
    s.on(SOCKET_EVENTS.ONLINE.USER_CONNECTED, handleUserConnected);
    s.on(SOCKET_EVENTS.ONLINE.USER_DISCONNECTED, handleUserDisconnected);
    s.on("error", handleError);

    return () => {
      s.off(SOCKET_EVENTS.ONLINE.USERS_LIST, handleUsersList);
      s.off(SOCKET_EVENTS.ONLINE.USER_CONNECTED, handleUserConnected);
      s.off(SOCKET_EVENTS.ONLINE.USER_DISCONNECTED, handleUserDisconnected);
      s.off("error", handleError);
      s.disconnect();
      socketRef.current = null;
      setSocket(null);
      setOnlineUserIds([]);
    };
  }, [user]);

  return (
    <SocketContext.Provider value={{ socket, onlineUserIds }}>
      {children}
    </SocketContext.Provider>
  );
};

export default SocketProvider;
