import useChat from "../../hooks/useChat";
import { FiRadio } from "react-icons/fi";
import styles from "./BroadcastTab.module.css";

const BroadcastTab = () => {
  const { openChat, activeChat } = useChat();
  const isActive = activeChat?.type === "broadcast";

  return (
    <div className={styles.wrapper}>
      <div
        className={`${styles.item} ${isActive ? styles.active : ""}`}
        onClick={() => openChat("broadcast")}
      >
        <div className={styles.icon}>
          <FiRadio size={18} />
        </div>
        <div className={styles.info}>
          <span className={styles.name}>Broadcast</span>
          <span className={styles.sub}>Send to everyone</span>
        </div>
      </div>
    </div>
  );
};

export default BroadcastTab;