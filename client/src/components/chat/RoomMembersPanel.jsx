import { removeMemberApi } from "../../api/room.api";
import useSocket from "../../hooks/useSocket";
import useAuth from "../../hooks/useAuth";
import useChat from "../../hooks/useChat";
import { useState } from "react";
import { FiUserMinus } from "react-icons/fi";
import toast from "react-hot-toast";
import styles from "./RoomMembersPanel.module.css";

// members: [{ user: { id, username }, joinedAt }]
// isCreator: bool — whether current user is room admin
// roomId: number
// onMemberRemoved: (userId, memberCount) => void

const RoomMembersPanel = ({ members, isCreator, roomId, onMemberRemoved }) => {
  const { onlineUserIds } = useSocket();
  const { user } = useAuth();
  const { setRooms } = useChat();
  const [removing, setRemoving] = useState(null);

  const handleRemove = async (targetUserId, username) => {
    if (!window.confirm(`Remove ${username} from the room?`)) return;
    setRemoving(targetUserId);
    try {
      const res = await removeMemberApi(roomId, targetUserId);
      const { memberCount } = res.data.data;
      // update sidebar count
      setRooms((prev) =>
        prev.map((r) =>
          r.id === roomId
            ? { ...r, _count: { ...r._count, members: memberCount } }
            : r
        )
      );
      onMemberRemoved(targetUserId, memberCount);
      toast.success(`${username} removed`);
    } catch (err) {
      toast.error(err?.response?.data?.message ?? "Failed to remove member");
    } finally {
      setRemoving(null);
    }
  };

  return (
    <div className={styles.panel}>
      <div className={styles.panelHeader}>
        <span className={styles.panelTitle}>Members</span>
        <span className={styles.panelCount}>{members.length}</span>
      </div>

      <ul className={styles.list}>
        {members.map(({ user: member }) => {
          const isOnline = onlineUserIds.includes(member.id);
          const isSelf = member.id === user?.id;

          return (
            <li key={member.id} className={styles.item}>
              <div className={styles.avatarWrapper}>
                <div className={styles.avatar}>
                  {member.username[0].toUpperCase()}
                </div>
                <span className={`${styles.dot} ${isOnline ? styles.online : styles.offline}`} />
              </div>

              <div className={styles.info}>
                <span className={styles.name}>
                  {member.username}
                  {isSelf && <span className={styles.you}> (you)</span>}
                </span>
                <span className={styles.status}>
                  {isOnline ? "Online" : "Offline"}
                </span>
              </div>

              {/* admin can remove anyone except themselves */}
              {isCreator && !isSelf && (
                <button
                  className={styles.removeBtn}
                  onClick={() => handleRemove(member.id, member.username)}
                  disabled={removing === member.id}
                  title={`Remove ${member.username}`}
                >
                  <FiUserMinus size={15} />
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export default RoomMembersPanel;
