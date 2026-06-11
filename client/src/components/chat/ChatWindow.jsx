import { useState } from "react";
import useChat from "../../hooks/useChat";
import MessageList from "./MessageList";
import MessageInput from "./MessageInput";
import ChatHeader from "./ChatHeader";
import RoomMembersPanel from "./RoomMembersPanel";
import styles from "./ChatWindow.module.css";

const ChatWindow = () => {
  const { activeChat, loadingMessages } = useChat();
  const [showMembers, setShowMembers] = useState(false);
  const [roomMembersData, setRoomMembersData] = useState({
    members: [],
    isCreator: false,
  });

  // called by ChatHeader when room info is loaded or members panel toggled
  const handleMembersToggle = (membersInfo) => {
    if (membersInfo) {
      setRoomMembersData(membersInfo);
    }
    setShowMembers((v) => !v);
  };

  // close panel when chat changes
  const handleChatChange = () => setShowMembers(false);

  // called when a member is removed from inside the panel
  const handleMemberRemoved = (userId, memberCount) => {
    setRoomMembersData((prev) => ({
      ...prev,
      members: prev.members.filter((m) => m.user.id !== userId),
      memberCount,
    }));
  };

  return (
    <div className={styles.window}>
      <ChatHeader
        showMembers={showMembers}
        onMembersToggle={handleMembersToggle}
        onChatChange={handleChatChange}
      />
      <div className={styles.body}>
        <div className={styles.chatArea}>
          {loadingMessages ? (
            <div className={styles.loading}>Loading messages...</div>
          ) : (
            <MessageList />
          )}
          <MessageInput />
        </div>

        {/* Members panel — only for room chats */}
        {activeChat?.type === "room" && showMembers && (
          <RoomMembersPanel
            members={roomMembersData.members}
            isCreator={roomMembersData.isCreator}
            roomId={activeChat.id}
            onMemberRemoved={handleMemberRemoved}
          />
        )}
      </div>
    </div>
  );
};

export default ChatWindow;
