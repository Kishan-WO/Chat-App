import useChat from "../../hooks/useChat";
import useSocket from "../../hooks/useSocket";
import useAuth from "../../hooks/useAuth";
import { getAllUsersApi } from "../../api/user.api";
import { getRoomByIdApi, addMemberApi, deleteRoomApi, leaveRoomApi } from "../../api/room.api";
import { useEffect, useState, useRef } from "react";
import { FiX, FiUserPlus, FiTrash2, FiLogOut, FiUsers } from "react-icons/fi";
import toast from "react-hot-toast";
import styles from "./ChatHeader.module.css";

const ChatHeader = ({ showMembers, onMembersToggle, onChatChange }) => {
  const { activeChat, closeChat, setRooms, removeRoom } = useChat();
  const { onlineUserIds } = useSocket();
  const { user } = useAuth();

  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [isCreator, setIsCreator] = useState(false);
  // full member objects [{ user: { id, username }, joinedAt }]
  const [memberObjects, setMemberObjects] = useState([]);
  // just ids for the add-member picker
  const [roomMemberIds, setRoomMemberIds] = useState([]);

  // add member UI state
  const [showPicker, setShowPicker] = useState(false);
  const [allUsers, setAllUsers] = useState([]);
  const [adding, setAdding] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const pickerRef = useRef(null);

  useEffect(() => {
    if (!activeChat) {
      // reset is handled by initialising state from activeChat directly
      return;
    }

    const fetchInfo = async () => {
      try {
        if (activeChat.type === "private") {
          const res = await getAllUsersApi();
          const u = res.data.data.find((u) => u.id === activeChat.id);
          if (u) {
            setTitle(u.username);
            setSubtitle(onlineUserIds.includes(u.id) ? "Online" : "Offline");
          }
          setIsCreator(false);
          setMemberObjects([]);
          setRoomMemberIds([]);
          onChatChange?.();
        } else if (activeChat.type === "room") {
          const res = await getRoomByIdApi(activeChat.id);
          const room = res.data.data;
          const members = room.members ?? [];
          const creator = room.createdById === user?.id;

          setTitle(`# ${room.name}`);
          setSubtitle(`${room._count?.members ?? 0} members`);
          setIsCreator(creator);
          setMemberObjects(members);
          setRoomMemberIds(members.map((m) => m.user.id));
          onChatChange?.();
        } else if (activeChat.type === "broadcast") {
          setTitle("📢 Broadcast");
          setSubtitle("Sending to everyone");
          setIsCreator(false);
          setMemberObjects([]);
          setRoomMemberIds([]);
          onChatChange?.();
        }
      } catch {
        // silent
      }
    };

    fetchInfo();
  }, [activeChat, onlineUserIds, user]); // eslint-disable-line react-hooks/exhaustive-deps

  // reset all header state when no chat is active
  const resolvedTitle = activeChat ? title : "";
  const resolvedSubtitle = activeChat ? subtitle : "";

  // load all users when picker opens
  useEffect(() => {
    if (!showPicker) return;
    getAllUsersApi()
      .then((res) => setAllUsers(res.data.data))
      .catch(() => toast.error("Failed to load users"));
  }, [showPicker]);

  // close picker on outside click
  useEffect(() => {
    if (!showPicker) return;
    const handleClick = (e) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target)) {
        setShowPicker(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [showPicker]);

  const handleAddMember = async (targetUserId) => {
    setAdding(targetUserId);
    try {
      const res = await addMemberApi(activeChat.id, targetUserId);
      const { memberCount, addedUser } = res.data.data;

      const newMember = { user: addedUser, joinedAt: new Date().toISOString() };
      const updatedMembers = [...memberObjects, newMember];

      setSubtitle(`${memberCount} members`);
      setMemberObjects(updatedMembers);
      setRoomMemberIds((prev) => [...prev, targetUserId]);

      // keep members panel in sync if open
      onMembersToggle?.({ members: updatedMembers, isCreator });

      setRooms((prev) =>
        prev.map((r) =>
          r.id === activeChat.id
            ? { ...r, _count: { ...r._count, members: memberCount } }
            : r
        )
      );
      toast.success("Member added");
    } catch (err) {
      toast.error(err?.response?.data?.message ?? "Failed to add member");
    } finally {
      setAdding(null);
    }
  };

  const nonMembers = allUsers.filter((u) => !roomMemberIds.includes(u.id));

  const handleToggleMembers = () => {
    // pass current data so panel always has fresh list
    onMembersToggle?.({ members: memberObjects, isCreator });
  };

  const handleDeleteRoom = async () => {
    if (!window.confirm(`Delete room "${title}"? This cannot be undone.`)) return;
    setDeleting(true);
    try {
      await deleteRoomApi(activeChat.id);
      removeRoom(activeChat.id);
      closeChat();
      toast.success("Room deleted");
    } catch (err) {
      toast.error(err?.response?.data?.message ?? "Failed to delete room");
    } finally {
      setDeleting(false);
    }
  };

  const handleLeaveRoom = async () => {
    if (!window.confirm(`Leave room "${title}"?`)) return;
    setLeaving(true);
    try {
      await leaveRoomApi(activeChat.id);
      removeRoom(activeChat.id);
      closeChat();
      toast.success("Left room");
    } catch (err) {
      toast.error(err?.response?.data?.message ?? "Failed to leave room");
    } finally {
      setLeaving(false);
    }
  };

  return (
    <div className={styles.header}>
      <div className={styles.info}>
        <span className={styles.title}>{resolvedTitle}</span>
        <span className={styles.subtitle}>{resolvedSubtitle}</span>
      </div>

      <div className={styles.actions}>

        {/* View Members button — all room participants */}
        {activeChat?.type === "room" && (
          <button
            className={`${styles.membersBtn} ${showMembers ? styles.membersBtnActive : ""}`}
            onClick={handleToggleMembers}
            title="View members"
          >
            <FiUsers size={17} />
          </button>
        )}

        {/* Add Member button — only for room creator */}
        {activeChat?.type === "room" && isCreator && (
          <div className={styles.pickerWrapper} ref={pickerRef}>
            <button
              className={styles.addBtn}
              onClick={() => setShowPicker((v) => !v)}
              title="Add member"
            >
              <FiUserPlus size={18} />
            </button>

            {showPicker && (
              <div className={styles.picker}>
                <p className={styles.pickerTitle}>Add member</p>
                {nonMembers.length === 0 ? (
                  <p className={styles.pickerEmpty}>All users are already members</p>
                ) : (
                  <ul className={styles.pickerList}>
                    {nonMembers.map((u) => (
                      <li key={u.id} className={styles.pickerItem}>
                        <span className={styles.pickerName}>{u.username}</span>
                        <button
                          className={styles.pickerAddBtn}
                          onClick={() => handleAddMember(u.id)}
                          disabled={adding === u.id}
                        >
                          {adding === u.id ? "Adding..." : "Add"}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        )}

        {/* Delete Room button — only for room creator */}
        {activeChat?.type === "room" && isCreator && (
          <button
            className={styles.deleteBtn}
            onClick={handleDeleteRoom}
            disabled={deleting}
            title="Delete room"
          >
            <FiTrash2 size={17} />
          </button>
        )}

        {/* Leave Room button — for members who are not the creator */}
        {activeChat?.type === "room" && !isCreator && (
          <button
            className={styles.leaveBtn}
            onClick={handleLeaveRoom}
            disabled={leaving}
            title="Leave room"
          >
            <FiLogOut size={17} />
          </button>
        )}

        <button className={styles.closeBtn} onClick={closeChat} title="Close">
          <FiX size={20} />
        </button>
      </div>
    </div>
  );
};

export default ChatHeader;
