import { useCallback, useContext, useEffect, useRef, useState } from "react";
import { deleteMessage, getMessages, markChatRead, sendMessage } from "../api/chat.api.js";
import { context } from "../context/context.jsx";
import { socket } from "../services/socket.js";
import toast from "react-hot-toast";

const getId = (value) => {
  if (!value) return "";
  if (typeof value === "object") return String(value._id || value.id || "");
  return String(value);
};

const useChat = (otherUserId) => {
  const { refreshChatUnread } = useContext(context) || {};
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [deletingIds, setDeletingIds] = useState(() => new Set());

  // object / naya reference se effect loop nahi hoga
  const otherId = getId(otherUserId);
  const abortRef = useRef(null);

  const loadMessages = useCallback(async () => {
    if (!otherId) {
      setMessages([]);
      return;
    }

    if (abortRef.current) {
      abortRef.current.aborted = true;
    }
    const token = { aborted: false };
    abortRef.current = token;

    setLoading(true);
    try {
      const data = await getMessages(otherId);
      if (token.aborted) return;
      setMessages(Array.isArray(data) ? data : []);
      // getMessages unread messages ko read mark karta hai - sidebar badge refresh karo
      refreshChatUnread?.();
    } catch (error) {
      if (token.aborted) return;
      const status = error?.response?.status || error?.status;
      const msg =
        error?.response?.data?.message ||
        error?.message ||
        "Failed to load chat";
      if (status === 429) {
        console.warn("Chat rate limited:", msg);
      } else {
        toast.error(typeof msg === "string" ? msg : "Failed to load chat");
      }
      setMessages([]);
    } finally {
      if (!token.aborted) setLoading(false);
    }
  }, [otherId, refreshChatUnread]);

  useEffect(() => {
    const initialLoad = setTimeout(() => {
      void loadMessages();
    }, 0);

    return () => {
      clearTimeout(initialLoad);
      if (abortRef.current) abortRef.current.aborted = true;
    };
  }, [loadMessages]);

  // Live messages
  useEffect(() => {
    if (!otherId || !socket) return;

    const onMessage = (msg) => {
      if (!msg) return;
      const s = getId(msg.sender);
      const r = getId(msg.receiver);
      // sirf is conversation ka
      if (s !== otherId && r !== otherId) return;

      setMessages((prev) => {
        if (prev.some((m) => getId(m._id) === getId(msg._id))) return prev;
        return [...prev, msg];
      });

      // Chat khuli hui hai aur doosri taraf se naya message aaya:
      // usse read mark karo taake sidebar ka unread badge na barhe
      if (s === otherId) {
        markChatRead(otherId)
          .then(() => refreshChatUnread?.())
          .catch(() => {});
      }
    };

    // Doosri taraf ya khud koi message delete kare to list se hata do
    const onMessageDeleted = (data = {}) => {
      const id = getId(data.messageId || data._id || data.id);
      if (!id) return;

      setMessages((prev) => prev.filter((m) => getId(m._id) !== id));
    };

    socket.on("chat:message", onMessage);
    socket.on("chat:message_deleted", onMessageDeleted);
    return () => {
      socket.off("chat:message", onMessage);
      socket.off("chat:message_deleted", onMessageDeleted);
    };
  }, [otherId, refreshChatUnread]);

  const handleSendMessage = async (text, file = null) => {
    const clean = String(text || "").trim();

    // Text ya file, dono mein se kam az kam ek zaroori hai
    if ((!clean && !file) || !otherId) return;

    setSending(true);
    try {
      const msg = await sendMessage(otherId, clean, file);

      setMessages((prev) => {
        if (prev.some((m) => getId(m._id) === getId(msg._id))) return prev;
        return [...prev, msg];
      });
      return msg;
    } catch (error) {
      toast.error(
        error?.response?.data?.message || error?.message || "Failed to send"
      );
      return null; // ChatPanel ko pata chale ke send fail hua
    } finally {
      setSending(false);
    }
  };

  const handleDeleteMessage = async (messageId) => {
    const id = getId(messageId);
    if (!id) return false;

    setDeletingIds((prev) => new Set(prev).add(id));

    try {
      await deleteMessage(id);
      setMessages((prev) => prev.filter((m) => getId(m._id) !== id));
      return true;
    } catch (error) {
      toast.error(
        error?.response?.data?.message ||
          error?.message ||
          "Failed to delete message"
      );
      return false;
    } finally {
      setDeletingIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  return {
    messages,
    loading,
    sending,
    handleSendMessage,
    handleDeleteMessage,
    deletingIds,
    reload: loadMessages,
  };
};

export default useChat;