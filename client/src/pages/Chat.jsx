import styles from "./Chat.module.css";
import Sidebar from "../components/sidebar/Sidebar";
import ChatWindow from "../components/chat/ChatWindow";
import useChat from "../hooks/useChat";

const Chat = () => {
  const { activeChat } = useChat();

  return (
    <div className={styles.layout}>
      <Sidebar />
      <main className={styles.main}>
        {activeChat ? (
          <ChatWindow />
        ) : (
          <div className={styles.empty}>
            <p>Select a user, room, or broadcast to start chatting</p>
          </div>
        )}
      </main>
    </div>
  );
};

export default Chat;