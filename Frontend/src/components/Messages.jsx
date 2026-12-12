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
  const { user: currentUser, isAuthenticated } = useSelector(
    (state) => state.auth
  );
  const [conversations, setConversations] = useState([]);
  const [activeConv, setActiveConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [isTyping, setIsTyping] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const bottomRef = useRef(null);
  const socketRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  // Load conversations
  useEffect(() => {
    if (!isAuthenticated) return;
    fetch(CONVERSATIONS_API_URL, { credentials: "include" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.conversations) {
          setConversations(data.conversations);
        }
      })
      .catch(() => {});
  }, [isAuthenticated]);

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
          window.dispatchEvent(new Event("dm:refresh"));
        }
      })
      .catch(() => {});
  }, [activeConv?.id]);

  // Auto-scroll to bottom
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Real-time incoming messages, presence & typing indicators
  useEffect(() => {
    if (!isAuthenticated) return;
    setIsTyping(false);
    const socket = io(API_BASE_URL || "/", { withCredentials: true });
    socketRef.current = socket;

    socket.emit("presence:get");

    socket.on("presence:list", ({ userIds }) => {
      setOnlineUsers(Array.isArray(userIds) ? userIds.map(Number) : []);
    });

    socket.on("user:online", ({ userId }) => {
      setOnlineUsers((prev) =>
        prev.includes(Number(userId)) ? prev : [...prev, Number(userId)]
      );
    });

    socket.on("user:offline", ({ userId }) => {
      setOnlineUsers((prev) => prev.filter((id) => id !== Number(userId)));
    });

    socket.on("typing:start", ({ conversationId }) => {
      if (Number(activeConv?.id) === Number(conversationId)) {
        setIsTyping(true);
      }
    });

    socket.on("typing:stop", ({ conversationId }) => {
      if (Number(activeConv?.id) === Number(conversationId)) {
        setIsTyping(false);
      }
    });

    socket.on("message:new", (msg) => {
      if (Number(activeConv?.id) === Number(msg.conversationId)) {
        setIsTyping(false);
      }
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
  }, [isAuthenticated, activeConv?.id]);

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
        if (socketRef.current && activeConv?.otherUser?.id) {
          clearTimeout(typingTimeoutRef.current);
          socketRef.current.emit("typing:stop", {
            recipientId: activeConv.otherUser.id,
            conversationId: activeConv.id,
          });
        }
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
                      <span className="fw-semibold small d-flex align-items-center gap-2">
                        <span>
                          {c.otherUser?.name || c.otherUser?.username || "User"}
                        </span>
                        {c.otherUser?.id &&
                          onlineUsers.includes(Number(c.otherUser.id)) && (
                            <span
                              className="rounded-circle bg-success d-inline-block"
                              style={{ width: 8, height: 8 }}
                              title="Active now"
                            />
                          )}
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
                {activeConv.otherUser?.id &&
                  onlineUsers.includes(Number(activeConv.otherUser.id)) && (
                    <span className="badge rounded-pill bg-success-subtle text-success small d-inline-flex align-items-center gap-1">
                      <span
                        className="rounded-circle bg-success d-inline-block"
                        style={{ width: 6, height: 6 }}
                      />
                      Active now
                    </span>
                  )}
                {isTyping && (
                  <span className="badge rounded-pill bg-primary-subtle text-primary ms-auto">
                    typing...
                  </span>
                )}
              </div>

              <div className="flex-grow-1 overflow-auto p-3 d-flex flex-column gap-2">
                {messages.map((m) => {
                  const isMine = Number(m.senderId) === Number(currentUser?.id);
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
                  onChange={(e) => {
                    setText(e.target.value);
                    if (socketRef.current && activeConv?.otherUser?.id) {
                      socketRef.current.emit("typing:start", {
                        recipientId: activeConv.otherUser.id,
                        conversationId: activeConv.id,
                      });
                      clearTimeout(typingTimeoutRef.current);
                      typingTimeoutRef.current = setTimeout(() => {
                        socketRef.current?.emit("typing:stop", {
                          recipientId: activeConv.otherUser.id,
                          conversationId: activeConv.id,
                        });
                      }, 1500);
                    }
                  }}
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
