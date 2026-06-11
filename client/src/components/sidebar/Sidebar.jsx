import { useState } from "react";
import styles from "./Sidebar.module.css";
import UserList from "./UserList";
import RoomList from "./RoomList";
import BroadcastTab from "./BroadcastTab";
import useAuth from "../../hooks/useAuth";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { FiLogOut } from "react-icons/fi";

const TABS = ["Users", "Rooms", "Broadcast"];

const Sidebar = () => {
  const [activeTab, setActiveTab] = useState("Users");
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/login");
      toast.success("Logged out");
    } catch {
      toast.error("Logout failed");
    }
  };

  return (
    <aside className={styles.sidebar}>
      {/* ─── Header ─── */}
      <div className={styles.header}>
        <div className={styles.userInfo}>
          <div className={styles.avatar}>
            {user?.username?.[0]?.toUpperCase()}
          </div>
          <span className={styles.username}>{user?.username}</span>
        </div>
        <button className={styles.logoutBtn} onClick={handleLogout} title="Logout">
          <FiLogOut size={18} />
        </button>
      </div>

      {/* ─── Tabs ─── */}
      <div className={styles.tabs}>
        {TABS.map((tab) => (
          <button
            key={tab}
            className={`${styles.tab} ${activeTab === tab ? styles.activeTab : ""}`}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* ─── Tab Content ─── */}
      <div className={styles.content}>
        {activeTab === "Users" && <UserList />}
        {activeTab === "Rooms" && <RoomList />}
        {activeTab === "Broadcast" && <BroadcastTab />}
      </div>
    </aside>
  );
};

export default Sidebar;