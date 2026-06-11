import { useEffect, useRef, useMemo } from "react";
import useChat from "../../hooks/useChat";
import useAuth from "../../hooks/useAuth";
import { formatMessageTime, formatDateDivider } from "../../utils/formatDate";
import styles from "./MessageList.module.css";

const MessageList = () => {
  const { messages, typingUsers, activeChat } = useChat();
  const { user } = useAuth();
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typingUsers]);

  // ─── Pre-process messages with date divider flags ─────────────────────────
  const processedMessages = useMemo(() => {
    return messages.reduce((acc, msg) => {
      const dateLabel = formatDateDivider(msg.createdAt);
      const lastLabel = acc.length > 0 ? acc[acc.length - 1].dateLabel : null;
      acc.push({ ...msg, dateLabel, showDivider: dateLabel !== lastLabel });
      return acc;
    }, []);
  }, [messages]);

  if (!messages.length) {
    return (
      <div className={styles.empty}>
        No messages yet. Say something!
      </div>
    );
  }

  return (
    <div className={styles.list}>
      {processedMessages.map((msg) => {
        const isOwn = msg.senderId === user?.id;

        return (
          <div key={msg.id}>
            {msg.showDivider && (
              <div className={styles.divider}>
                <span>{msg.dateLabel}</span>
              </div>
            )}
            <div
              className={`${styles.msgRow} ${isOwn ? styles.own : styles.other}`}
            >
              {!isOwn && (
                <div className={styles.avatar}>
                  {msg.sender?.username?.[0]?.toUpperCase()}
                </div>
              )}
              <div className={styles.bubble}>
                {!isOwn && (
                  <span className={styles.senderName}>
                    {msg.sender?.username}
                  </span>
                )}
                <p className={styles.content}>{msg.content}</p>
                <div className={styles.meta}>
                  <span className={styles.time}>
                    {formatMessageTime(msg.createdAt)}
                  </span>
                  {isOwn && msg.status && (
                    <span className={styles.status}>
                      {msg.status === "SEEN" ? "✓✓"
                        : msg.status === "DELIVERED" ? "✓✓"
                          : "✓"}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })}

      {/* ─── Typing indicators ─── */}
      {typingUsers.length > 0 && activeChat?.type === "private" && (
        // private: just dots animation — you know who it is
        <div className={`${styles.msgRow} ${styles.other}`}>
          <div className={styles.avatar}>...</div>
          <div className={`${styles.bubble} ${styles.typing}`}>
            <span className={styles.typingDots}>
              <span /><span /><span />
            </span>
          </div>
        </div>
      )}

      {typingUsers.length > 0 && activeChat?.type === "room" && (
        // room: one row per typer with their name
        <div className={styles.roomTypingList}>
          {typingUsers.map(({ userId, username }) => (
            <div key={userId} className={styles.roomTypingRow}>
              <div className={styles.avatar}>...</div>
              <span className={styles.roomTypingText}>
                <strong>{username}</strong> is typing
                <span className={styles.typingDots}>
                  <span /><span /><span />
                </span>
              </span>
            </div>
          ))}
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  );
};

export default MessageList;