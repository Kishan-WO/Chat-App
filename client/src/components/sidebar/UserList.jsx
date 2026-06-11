import { useEffect, useState } from "react";
import { getAllUsersApi } from "../../api/user.api";
import useSocket from "../../hooks/useSocket";
import useChat from "../../hooks/useChat";
import toast from "react-hot-toast";
import styles from "./UserList.module.css";

const UserList = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const { onlineUserIds } = useSocket();
  const { openChat, activeChat, unreadCounts } = useChat();

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const res = await getAllUsersApi();
        setUsers(res.data.data);
      } catch {
        toast.error("Failed to load users");
      } finally {
        setLoading(false);
      }
    };
    fetchUsers();
  }, []);

  if (loading) return <p className={styles.info}>Loading users...</p>;
  if (!users.length) return <p className={styles.info}>No users found</p>;

  return (
    <ul className={styles.list}>
      {users.map((user) => {
        const isOnline = onlineUserIds.includes(user.id);
        const unread = unreadCounts[user.id] ?? 0;
        const isActive =
          activeChat?.type === "private" && activeChat?.id === user.id;

        return (
          <li
            key={user.id}
            className={`${styles.item} ${isActive ? styles.active : ""}`}
            onClick={() => openChat("private", user.id)}
          >
            <div className={styles.avatarWrapper}>
              <div className={styles.avatar}>
                {user.username[0].toUpperCase()}
              </div>
              <span
                className={`${styles.dot} ${isOnline ? styles.online : styles.offline}`}
              />
            </div>
            <div className={styles.info}>
              <span className={styles.name}>{user.username}</span>
              <span className={styles.status}>
                {isOnline ? "Online" : "Offline"}
              </span>
            </div>
            {unread > 0 && (
              <span className={styles.badge}>{unread}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
};

export default UserList;