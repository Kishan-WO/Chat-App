import { useState, useCallback, useRef } from "react";
import useChat from "../../hooks/useChat";
import useAuth from "../../hooks/useAuth";
import { FiSend } from "react-icons/fi";
import styles from "./MessageInput.module.css";

const TYPING_DEBOUNCE = 1000;

const MessageInput = () => {
  const {
    activeChat,
    sendMessage,
    sendRoomMessage,
    sendBroadcast,
    emitTypingStart,
    emitTypingStop,
  } = useChat();
  const { user } = useAuth();

  const [text, setText] = useState("");
  const typingTimeout = useRef(null);
  const isTyping = useRef(false);

  const handleTyping = useCallback(() => {
    if (activeChat?.type !== "private" && activeChat?.type !== "room") return;

    if (!isTyping.current) {
      isTyping.current = true;
      emitTypingStart(activeChat.id, activeChat.type);
    }

    clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(() => {
      isTyping.current = false;
      emitTypingStop(activeChat.id, activeChat.type);
    }, TYPING_DEBOUNCE);
  }, [activeChat, emitTypingStart, emitTypingStop]);

  const handleSend = useCallback(() => {
    if (!text.trim() || !activeChat) return;

    if (activeChat.type === "private") {
      sendMessage(activeChat.id, text);
    } else if (activeChat.type === "room") {
      sendRoomMessage(activeChat.id, text);
    } else if (activeChat.type === "broadcast") {
      sendBroadcast(text);
    }

    // stop typing indicator
    if (typingTimeout.current) {
      clearTimeout(typingTimeout.current);
      isTyping.current = false;
      if (activeChat.type === "private" || activeChat.type === "room") {
        emitTypingStop(activeChat.id, activeChat.type);
      }
    }

    setText("");
  }, [
    text,
    activeChat,
    sendMessage,
    sendRoomMessage,
    sendBroadcast,
    emitTypingStop,
  ]);

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className={styles.container}>
      <textarea
        className={styles.input}
        placeholder={
          activeChat?.type === "broadcast"
            ? "Send announcement to everyone..."
            : "Type a message..."
        }
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          handleTyping();
        }}
        onKeyDown={handleKeyDown}
        rows={1}
      />
      <button
        className={styles.sendBtn}
        onClick={handleSend}
        disabled={!text.trim()}
        title="Send"
      >
        <FiSend size={18} />
      </button>
    </div>
  );
};

export default MessageInput;