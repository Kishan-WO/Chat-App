import { useState } from "react";
import useChat from "../../hooks/useChat";
import useAuth from "../../hooks/useAuth";
import { createRoomApi } from "../../api/room.api";
import toast from "react-hot-toast";
import { FiPlus } from "react-icons/fi";
import styles from "./RoomList.module.css";

const RoomList = () => {
  const { rooms, activeChat, openChat, addRoom } = useChat();
  const { user } = useAuth();
  const [showForm, setShowForm] = useState(false);
  const [roomName, setRoomName] = useState("");
  const [creating, setCreating] = useState(false);

  const handleCreateRoom = async (e) => {
    e.preventDefault();
    if (!roomName.trim()) return;
    setCreating(true);
    try {
      const res = await createRoomApi({ name: roomName.trim() });
      addRoom(res.data.data);
      toast.success(`Room "${roomName}" created`);
      setRoomName("");
      setShowForm(false);
    } catch (err) {
      toast.error(err?.response?.data?.message ?? "Failed to create room");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className={styles.wrapper}>
      {/* ─── Create Room Button ─── */}
      <div className={styles.createRow}>
        <button
          className={styles.createBtn}
          onClick={() => setShowForm((v) => !v)}
        >
          <FiPlus size={15} /> New Room
        </button>
      </div>

      {/* ─── Create Room Form ─── */}
      {showForm && (
        <form onSubmit={handleCreateRoom} className={styles.form}>
          <input
            type="text"
            placeholder="room-name"
            value={roomName}
            onChange={(e) => setRoomName(e.target.value)}
            className={styles.input}
            autoFocus
          />
          <button type="submit" className={styles.submitBtn} disabled={creating}>
            {creating ? "Creating..." : "Create"}
          </button>
        </form>
      )}

      {/* ─── Room List ─── */}
      {!rooms.length ? (
        <p className={styles.info}>No rooms yet</p>
      ) : (
        <ul className={styles.list}>
          {rooms.map((room) => {
            const isActive =
              activeChat?.type === "room" && activeChat?.id === room.id;
            const isCreator = room.createdById === user?.id;
            return (
              <li
                key={room.id}
                className={`${styles.item} ${isActive ? styles.active : ""}`}
                onClick={() => openChat("room", room.id)}
              >
                <span className={styles.hash}>#</span>
                <div className={styles.info}>
                  <span className={styles.name}>
                    {room.name}
                    {isCreator && <span className={styles.adminBadge}> admin</span>}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default RoomList;
