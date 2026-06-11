import { useContext } from "react";
import { ChatContext } from "../context/Chat/ChatContext";

const useChat = () => {
  const context = useContext(ChatContext);
  if (!context) throw new Error("useChat must be used inside ChatProvider");
  return context;
};

export default useChat;
