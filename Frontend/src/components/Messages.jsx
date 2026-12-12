import { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { io } from "socket.io-client";
import { FiSend, FiSearch, FiMessageCircle } from "react-icons/fi";
import {
  API_BASE_URL,
  CONVERSATIONS_API_URL,
  USERS_API_URL,
} from "../config/env.js";

export default function Messages() {
  const currentUser = useSelector((state) => state.user);
  const [conversations, setConversations] = useState([]);
  const [activeConv, setActiveConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const bottomRef = useRef(null);

  // Load conversations
  useEffect(() => {
    if (!currentUser?.isAuthenticated) return;
    fetch(CONVERSATIONS_API_URL, { credentials: "include" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.conversations) {
          setConversations(data.conversations);
        }
      })
      .catch(() => {});
  }, [currentUser?.isAuthenticated]);

  // Load messages for active conversation
  useEffect(() => {
    if (!activeConv?.id) {
      setMessages([]);
      return;
    }
    fetch(`${CONVERSATIONS_API_URL}/${activeConv.id}/messages`, {
      credentials: "include",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.messages) {
          setMessages(data.messages);
          setConversations((prev) =>
            prev.map((c) =>
              c.id === activeConv.id ? { ...c, unreadCount: 0 } : c
            )
          );
        }
      })
      .catch(() => {});
  }, [activeConv?.id]);

  // Auto-scroll to bottom
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Real-time incoming messages
  useEffect(() => {
    if (!currentUser?.isAuthenticated) return;
    const socket = io(API_BASE_URL || "/", { withCredentials: true });

    socket.on("message:new", (msg) => {
      if (activeConv?.id === msg.conversationId) {
        setMessages((prev) => [...prev, msg]);
      }
      setConversations((prev) => {
        const exists = prev.some((c) => c.id === msg.conversationId);
        if (!exists) {
          return [
            {
              id: msg.conversationId,
              otherUser: msg.sender,
              lastMessage: msg,
              unreadCount: activeConv?.id === msg.conversationId ? 0 : 1,
            },
            ...prev,
          ];
        }
        return prev.map((c) =>
          c.id === msg.conversationId
            ? {
                ...c,
                lastMessage: msg,
                unreadCount:
                  activeConv?.id === msg.conversationId
                    ? 0
                    : (c.unreadCount || 0) + 1,
              }
            : c
        );
      });
    });

    return () => socket.disconnect();
  }, [currentUser?.isAuthenticated, activeConv?.id]);

  // Search users to start a new chat
  useEffect(() => {
    const q = searchQuery.trim();
    if (!q) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(() => {
      fetch(`${USERS_API_URL}/search?q=${encodeURIComponent(q)}`, {
        credentials: "include",
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data?.users) {
            setSearchResults(
              data.users.filter((u) => u.id !== currentUser?.id)
            );
          }
        })
        .catch(() => {});
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery, currentUser?.id]);

  const startChatWithUser = async (user) => {
    try {
      const res = await fetch(CONVERSATIONS_API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ recipientId: user.id }),
      });
      const data = await res.json();
      if (res.ok && data.conversation) {
        setActiveConv(data.conversation);
        setSearchQuery("");
        setSearchResults([]);
        setConversations((prev) =>
          prev.some((c) => c.id === data.conversation.id)
            ? prev
            : [data.conversation, ...prev]
        );
      }
    } catch {
      // ignore
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || !activeConv?.id || sending) return;

    setSending(true);
    try {
      const res = await fetch(
        `${CONVERSATIONS_API_URL}/${activeConv.id}/messages`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ body: trimmed }),
        }
      );
      const data = await res.json();
      if (res.ok && data.message) {
        setMessages((prev) => [...prev, data.message]);
        setConversations((prev) =>
          prev.map((c) =>
            c.id === activeConv.id ? { ...c, lastMessage: data.message } : c
          )
        );
        setText("");
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="container-fluid py-3" style={{ maxWidth: 1000 }}>
      <div
        className="surface-card overflow-hidden d-flex"
        style={{ height: "75vh", minHeight: 460 }}
      >
        {/* Left: Conversations & Search */}
        <div
          className="border-end d-flex flex-column"
          style={{ width: 300, minWidth: 260 }}
        >
          <div className="p-3 border-bottom">
            <h5 className="fw-bold mb-2">Messages</h5>
            <div className="input-group input-group-sm">
              <span className="input-group-text bg-transparent">
                <FiSearch size={14} />
              </span>
              <input
                type="text"
                className="form-control"
                placeholder="Search users to chat..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          <div className="overflow-auto flex-grow-1">
            {searchResults.length > 0 ? (
              <div className="list-group list-group-flush">
                {searchResults.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => startChatWithUser(u)}
                    className="list-group-item list-group-item-action text-start py-2"
                  >
                    <div className="fw-semibold small">{u.name}</div>
                    <div className="text-secondary" style={{ fontSize: "0.75rem" }}>
                      @{u.username}
                    </div>
                  </button>
                ))}
              </div>
            ) : conversations.length === 0 ? (
              <div className="p-4 text-center text-secondary small">
                No conversations yet. Search a user above to start chatting!
              </div>
            ) : (
              <div className="list-group list-group-flush">
                {conversations.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setActiveConv(c)}
                    className={`list-group-item list-group-item-action text-start py-3 ${
                      activeConv?.id === c.id ? "active" : ""
                    }`}
                  >
                    <div className="d-flex justify-content-between align-items-center">
                      <span className="fw-semibold small">
                        {c.otherUser?.name || c.otherUser?.username || "User"}
                      </span>
                      {c.unreadCount > 0 && (
                        <span className="badge rounded-pill bg-primary">
                          {c.unreadCount}
                        </span>
                      )}
                    </div>
                    {c.lastMessage && (
                      <div
                        className="text-truncate mt-1"
                        style={{ fontSize: "0.78rem", opacity: 0.8 }}
                      >
                        {c.lastMessage.body}
                      </div>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Active Chat Thread */}
        <div className="flex-grow-1 d-flex flex-column">
          {!activeConv ? (
            <div className="flex-grow-1 d-flex flex-column align-items-center justify-content-center text-secondary">
              <FiMessageCircle size={40} className="mb-2 opacity-50" />
              <div className="small">Select a conversation to start messaging</div>
            </div>
          ) : (
            <>
              <div className="p-3 border-bottom d-flex align-items-center gap-2">
                <div className="fw-bold">
                  {activeConv.otherUser?.name ||
                    activeConv.otherUser?.username ||
                    "Chat"}
                </div>
                {activeConv.otherUser?.username && (
                  <span className="text-secondary small">
                    @{activeConv.otherUser.username}
                  </span>
                )}
              </div>

              <div className="flex-grow-1 overflow-auto p-3 d-flex flex-column gap-2">
                {messages.map((m) => {
                  const isMine = m.senderId === currentUser?.id;
                  return (
                    <div
                      key={m.id}
                      className={`d-flex ${
                        isMine ? "justify-content-end" : "justify-content-start"
                      }`}
                    >
                      <div
                        className={`px-3 py-2 rounded-3 small ${
                          isMine
                            ? "bg-primary text-white"
                            : "bg-body-secondary text-body"
                        }`}
                        style={{ maxWidth: "70%" }}
                      >
                        <div>{m.body}</div>
                        <div
                          className="mt-1 opacity-75"
                          style={{ fontSize: "0.68rem" }}
                        >
                          {new Date(m.createdAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </div>

              <form
                onSubmit={handleSend}
                className="p-3 border-top d-flex gap-2"
              >
                <input
                  type="text"
                  className="form-control rounded-pill"
                  placeholder="Type a message..."
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                />
                <button
                  type="submit"
                  className="btn btn-primary rounded-pill px-3 d-inline-flex align-items-center gap-1"
                  disabled={!text.trim() || sending}
                >
                  <FiSend size={15} />
                  <span>Send</span>
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
