import { useEffect, useMemo, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { io } from "socket.io-client";
import {
  FiSend,
  FiSearch,
  FiMessageCircle,
  FiPaperclip,
  FiSidebar,
  FiUser,
  FiImage,
  FiLink,
  FiX,
  FiTrash2,
} from "react-icons/fi";
import ConfirmDialog from "./ConfirmDialog";
import {
  API_BASE_URL,
  CONVERSATIONS_API_URL,
  UPLOAD_API_URL,
  USERS_API_URL,
} from "../config/env.js";

function extractUrls(text = "") {
  return text.match(/https?:\/\/[^\s]+/gi) || [];
}

function AvatarBadge({ user, size = 40, online = false }) {
  const initials = (user?.name || user?.username || "U")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="position-relative flex-shrink-0" style={{ width: size, height: size }}>
      {user?.avatarUrl ? (
        <img
          src={user.avatarUrl}
          alt={user.name || user.username}
          className="rounded-circle object-fit-cover w-100 h-100"
          style={{ border: "1.5px solid rgba(255,255,255,0.18)" }}
        />
      ) : (
        <span
          className="avatar-circle w-100 h-100"
          style={{ fontSize: size <= 32 ? "0.72rem" : "0.85rem" }}
        >
          {initials}
        </span>
      )}
      {online && (
        <span
          className="position-absolute bottom-0 end-0 rounded-circle bg-success"
          style={{
            width: 10,
            height: 10,
            border: "2px solid var(--app-surface-solid)",
          }}
          title="Active now"
        />
      )}
    </div>
  );
}

export default function Messages() {
  const { user: currentUser, isAuthenticated } = useSelector(
    (state) => state.auth
  );
  const [conversations, setConversations] = useState([]);
  const [activeConv, setActiveConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [showDetails, setShowDetails] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [isTyping, setIsTyping] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [showAllMedia, setShowAllMedia] = useState(false);
  const [previewMediaUrl, setPreviewMediaUrl] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deletingMessage, setDeletingMessage] = useState(false);
  const [hasMoreMessages, setHasMoreMessages] = useState(false);
  const [nextBefore, setNextBefore] = useState(null);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [convPage, setConvPage] = useState(1);
  const [hasMoreConvs, setHasMoreConvs] = useState(false);
  const [loadingMoreConvs, setLoadingMoreConvs] = useState(false);
  const skipNextScrollRef = useRef(false);
  const bottomRef = useRef(null);
  const socketRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  useEffect(() => {
    if (!isAuthenticated) return;
    fetch(`${CONVERSATIONS_API_URL}?page=1&limit=10`, { credentials: "include" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.conversations) {
          setConversations(data.conversations);
          setConvPage(1);
          setHasMoreConvs(Boolean(data.hasMore));
        }
      })
      .catch(() => {});
  }, [isAuthenticated]);

  useEffect(() => {
    setShowAllMedia(false);
    setHasMoreMessages(false);
    setNextBefore(null);
    if (!activeConv?.id) {
      setMessages([]);
      return;
    }
    fetch(`${CONVERSATIONS_API_URL}/${activeConv.id}/messages?limit=8`, {
      credentials: "include",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.messages) {
          setMessages(data.messages);
          setHasMoreMessages(Boolean(data.hasMore));
          setNextBefore(data.nextBefore || null);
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

  const loadOlderMessages = async () => {
    if (!activeConv?.id || !nextBefore || loadingOlder) return;
    setLoadingOlder(true);
    try {
      const res = await fetch(
        `${CONVERSATIONS_API_URL}/${activeConv.id}/messages?limit=8&before=${nextBefore}`,
        { credentials: "include" }
      );
      if (res.ok) {
        const data = await res.json();
        skipNextScrollRef.current = true;
        setMessages((prev) => [...(data.messages || []), ...prev]);
        setHasMoreMessages(Boolean(data.hasMore));
        setNextBefore(data.nextBefore || null);
      }
    } finally {
      setLoadingOlder(false);
    }
  };

  const loadMoreConversations = async () => {
    if (loadingMoreConvs || !hasMoreConvs) return;
    setLoadingMoreConvs(true);
    try {
      const nextPage = convPage + 1;
      const res = await fetch(
        `${CONVERSATIONS_API_URL}?page=${nextPage}&limit=10`,
        { credentials: "include" }
      );
      if (res.ok) {
        const data = await res.json();
        setConversations((prev) => {
          const seen = new Set(prev.map((c) => c.id));
          const extra = (data.conversations || []).filter((c) => !seen.has(c.id));
          return [...prev, ...extra];
        });
        setConvPage(nextPage);
        setHasMoreConvs(Boolean(data.hasMore));
      }
    } finally {
      setLoadingMoreConvs(false);
    }
  };

  useEffect(() => {
    if (skipNextScrollRef.current) {
      skipNextScrollRef.current = false;
      return;
    }
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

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

    socket.on("message:deleted", ({ id, conversationId }) => {
      if (Number(activeConv?.id) === Number(conversationId)) {
        setMessages((prev) => prev.filter((m) => Number(m.id) !== Number(id)));
      }
      setConversations((prev) =>
        prev.map((c) => {
          if (Number(c.id) !== Number(conversationId)) return c;
          if (Number(c.lastMessage?.id) === Number(id)) {
            return {
              ...c,
              lastMessage: { ...c.lastMessage, body: "Message deleted", mediaUrl: null },
            };
          }
          return c;
        })
      );
    });

    return () => socket.disconnect();
  }, [isAuthenticated, activeConv?.id]);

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

  const sendPayload = async ({ body = "", mediaUrl = null }) => {
    if ((!body && !mediaUrl) || !activeConv?.id || sending) return;
    setSending(true);
    try {
      const res = await fetch(
        `${CONVERSATIONS_API_URL}/${activeConv.id}/messages`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ body, mediaUrl }),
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
        if (body) setText("");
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

  const handleSend = async (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    await sendPayload({ body: trimmed });
  };

  const handleAttachMedia = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !activeConv?.id) return;
    setUploadingMedia(true);
    try {
      const formData = new FormData();
      formData.append("media", file);
      const res = await fetch(`${UPLOAD_API_URL}/multiple`, {
        method: "POST",
        credentials: "include",
        body: formData,
      });
      const data = await res.json();
      if (res.ok && data.urls?.[0]) {
        await sendPayload({ body: text.trim(), mediaUrl: data.urls[0] });
      }
    } finally {
      setUploadingMedia(false);
      e.target.value = "";
    }
  };

  const handleDeleteMessage = async () => {
    if (!deleteTarget || !activeConv?.id || deletingMessage) return;
    setDeletingMessage(true);
    try {
      const res = await fetch(
        `${CONVERSATIONS_API_URL}/${activeConv.id}/messages/${deleteTarget.id}`,
        {
          method: "DELETE",
          credentials: "include",
        }
      );
      if (res.ok) {
        const remaining = messages.filter(
          (m) => Number(m.id) !== Number(deleteTarget.id)
        );
        setMessages(remaining);
        const latest = remaining[remaining.length - 1] || null;
        setConversations((prev) =>
          prev.map((c) =>
            c.id === activeConv.id ? { ...c, lastMessage: latest } : c
          )
        );
        setDeleteTarget(null);
      }
    } finally {
      setDeletingMessage(false);
    }
  };

  const sharedMedia = useMemo(
    () => messages.filter((m) => m.mediaUrl).reverse(),
    [messages]
  );

  const sharedLinks = useMemo(() => {
    const urls = [];
    for (const m of messages) {
      for (const u of extractUrls(m.body)) {
        if (!urls.includes(u)) urls.push(u);
      }
    }
    return urls;
  }, [messages]);

  return (
    <div className="animate-fade-up">
      <div className="chat-workspace d-flex">
        {/* Left: Conversations & Search */}
        <div
          className="border-end d-flex flex-column"
          style={{ width: 310, minWidth: 250, borderColor: "var(--app-border)" }}
        >
          <div className="p-3">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold mb-0">Messages</h5>
              <span
                className="badge rounded-pill qonvo-badge-violet px-2 py-1"
                style={{ fontSize: "0.72rem" }}
              >
                {conversations.length}{" "}
                {conversations.length === 1 ? "chat" : "chats"}
              </span>
            </div>
            <div className="position-relative">
              <FiSearch
                size={14}
                className="position-absolute top-50 translate-middle-y text-secondary"
                style={{ left: 12 }}
              />
              <input
                type="text"
                className="form-control form-control-sm rounded-pill ps-5"
                placeholder="Search users to chat..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          <div className="overflow-auto flex-grow-1 px-2 pb-2">
            {searchResults.length > 0 ? (
              <div className="d-flex flex-column gap-1">
                {searchResults.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => startChatWithUser(u)}
                    className="chat-conv-item w-100 text-start p-2 d-flex align-items-center gap-2"
                  >
                    <AvatarBadge
                      user={u}
                      size={36}
                      online={onlineUsers.includes(Number(u.id))}
                    />
                    <div className="min-w-0">
                      <div className="fw-semibold small text-truncate">{u.name}</div>
                      <div className="text-secondary text-truncate" style={{ fontSize: "0.74rem" }}>
                        @{u.username}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            ) : conversations.length === 0 ? (
              <div className="p-4 text-center text-secondary small">
                No conversations yet. Search a user above to start chatting!
              </div>
            ) : (
              conversations.map((c) => {
                const isOnline =
                  c.otherUser?.id &&
                  onlineUsers.includes(Number(c.otherUser.id));
                const isActive = activeConv?.id === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setActiveConv(c)}
                    className={`chat-conv-item w-100 text-start p-2 px-3 d-flex align-items-center gap-3 ${
                      isActive ? "active" : ""
                    }`}
                  >
                    <AvatarBadge user={c.otherUser} size={42} online={isOnline} />
                    <div className="flex-grow-1 min-w-0">
                      <div className="d-flex justify-content-between align-items-center">
                        <span className="fw-semibold small text-truncate">
                          {c.otherUser?.name || c.otherUser?.username || "User"}
                        </span>
                        {c.lastMessage?.createdAt && (
                          <span className="text-secondary" style={{ fontSize: "0.68rem" }}>
                            {new Date(c.lastMessage.createdAt).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        )}
                      </div>
                      <div className="d-flex justify-content-between align-items-center gap-2 mt-1">
                        <span
                          className="text-secondary text-truncate"
                          style={{ fontSize: "0.77rem" }}
                        >
                          {c.lastMessage?.body ||
                            (c.lastMessage?.mediaUrl ? "Sent an attachment" : "Start chatting")}
                        </span>
                        {c.unreadCount > 0 && (
                          <span
                            className="badge rounded-pill qonvo-badge-violet"
                            style={{ fontSize: "0.68rem" }}
                          >
                            {c.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
            {!searchResults.length && hasMoreConvs && (
              <div className="pt-2 px-1">
                <button
                  type="button"
                  onClick={loadMoreConversations}
                  disabled={loadingMoreConvs}
                  className="btn btn-sm btn-outline-secondary rounded-pill w-100"
                  style={{ fontSize: "0.75rem" }}
                >
                  {loadingMoreConvs ? "Loading..." : "Load more chats"}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Center: Active Chat Thread */}
        <div className="flex-grow-1 d-flex flex-column min-w-0">
          {!activeConv ? (
            <div className="flex-grow-1 d-flex flex-column align-items-center justify-content-center text-secondary p-4">
              <div
                className="rounded-circle d-flex align-items-center justify-content-center mb-3"
                style={{
                  width: 72,
                  height: 72,
                  background: "rgba(99, 102, 241, 0.12)",
                  color: "#818cf8",
                }}
              >
                <FiMessageCircle size={32} />
              </div>
              <h6 className="fw-bold text-body mb-1">Your Workspace Messages</h6>
              <div className="small text-secondary">
                Select a conversation on the left or search a user to start chatting
              </div>
            </div>
          ) : (
            <>
              <div
                className="p-3 border-bottom d-flex align-items-center justify-content-between gap-2"
                style={{ borderColor: "var(--app-border)" }}
              >
                <div className="d-flex align-items-center gap-3 min-w-0">
                  <AvatarBadge
                    user={activeConv.otherUser}
                    size={40}
                    online={
                      activeConv.otherUser?.id &&
                      onlineUsers.includes(Number(activeConv.otherUser.id))
                    }
                  />
                  <div className="min-w-0">
                    <div className="fw-bold small text-truncate">
                      {activeConv.otherUser?.name ||
                        activeConv.otherUser?.username ||
                        "Chat"}
                    </div>
                    <div className="d-flex align-items-center gap-2">
                      {isTyping ? (
                        <span className="small text-primary fw-semibold">
                          typing...
                        </span>
                      ) : activeConv.otherUser?.id &&
                        onlineUsers.includes(Number(activeConv.otherUser.id)) ? (
                        <span className="small text-success">Active now</span>
                      ) : (
                        <span className="small text-secondary">
                          @{activeConv.otherUser?.username}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="d-flex align-items-center gap-2">
                  {activeConv.otherUser?.username && (
                    <Link
                      to={`/profile/${activeConv.otherUser.username}`}
                      className="btn btn-sm btn-outline-secondary rounded-pill px-3 d-none d-sm-inline-flex align-items-center gap-1"
                    >
                      <FiUser size={13} />
                      <span>Profile</span>
                    </Link>
                  )}
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary rounded-circle p-2 d-none d-lg-inline-flex"
                    onClick={() => setShowDetails((prev) => !prev)}
                    title="Toggle chat details"
                  >
                    <FiSidebar size={15} />
                  </button>
                </div>
              </div>

              <div className="flex-grow-1 overflow-auto p-3 p-md-4 d-flex flex-column gap-3">
                {hasMoreMessages && (
                  <div className="text-center">
                    <button
                      type="button"
                      onClick={loadOlderMessages}
                      disabled={loadingOlder}
                      className="btn btn-sm btn-outline-secondary rounded-pill px-3"
                      style={{ fontSize: "0.75rem" }}
                    >
                      {loadingOlder ? "Loading older..." : "Load older messages"}
                    </button>
                  </div>
                )}
                {messages.map((m) => {
                  const isMine = Number(m.senderId) === Number(currentUser?.id);
                  const isVideo =
                    m.mediaUrl &&
                    (/\/video\/upload\//i.test(m.mediaUrl) ||
                      /\.(mp4|webm|mov)(\?|$)/i.test(m.mediaUrl));
                  return (
                    <div
                      key={m.id}
                      className={`d-flex align-items-end gap-2 ${
                        isMine ? "justify-content-end" : "justify-content-start"
                      }`}
                    >
                      {!isMine && (
                        <AvatarBadge user={activeConv.otherUser} size={28} />
                      )}
                      <div
                        className={`px-3 py-2 small ${
                          isMine ? "chat-bubble-mine" : "chat-bubble-theirs"
                        }`}
                        style={{ maxWidth: "70%" }}
                      >
                        {m.mediaUrl && (
                          <div className="mb-2">
                            {isVideo ? (
                              <video
                                src={m.mediaUrl}
                                controls
                                className="rounded-3 w-100"
                                style={{ maxHeight: 240 }}
                              />
                            ) : (
                              <img
                                src={m.mediaUrl}
                                alt="Attachment"
                                className="rounded-3 img-fluid"
                                style={{ maxHeight: 260, objectFit: "cover" }}
                              />
                            )}
                          </div>
                        )}
                        {m.body && <div>{m.body}</div>}
                        <div
                          className="mt-1 opacity-75 d-flex align-items-center justify-content-end gap-2"
                          style={{ fontSize: "0.66rem" }}
                        >
                          <span>
                            {new Date(m.createdAt).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                          {isMine && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(m)}
                              className="btn btn-link btn-sm p-0 text-reset opacity-75"
                              aria-label="Delete message"
                              title="Delete message"
                              style={{ lineHeight: 1 }}
                            >
                              <FiTrash2 size={12} />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </div>

              <form
                onSubmit={handleSend}
                className="p-3 border-top d-flex align-items-center gap-2"
                style={{ borderColor: "var(--app-border)" }}
              >
                <label
                  htmlFor="chat-media-input"
                  className="btn btn-outline-secondary rounded-circle p-2 d-inline-flex align-items-center justify-content-center mb-0"
                  style={{ width: 38, height: 38, cursor: uploadingMedia ? "wait" : "pointer" }}
                  title="Attach image or video"
                >
                  <FiPaperclip size={16} />
                </label>
                <input
                  id="chat-media-input"
                  type="file"
                  accept="image/*,video/*"
                  className="d-none"
                  onChange={handleAttachMedia}
                  disabled={uploadingMedia}
                />
                <input
                  type="text"
                  className="form-control rounded-pill px-3"
                  placeholder={
                    uploadingMedia ? "Uploading attachment..." : "Your message..."
                  }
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
                  className="btn rounded-pill px-3 text-white d-inline-flex align-items-center gap-1"
                  style={{
                    background: "linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)",
                    border: "none",
                  }}
                  disabled={(!text.trim() && !uploadingMedia) || sending}
                >
                  <FiSend size={15} />
                  <span className="d-none d-sm-inline">Send</span>
                </button>
              </form>
            </>
          )}
        </div>

        {/* Right: Chat Details (Inspired by Image 2) */}
        {activeConv && showDetails && (
          <div
            className="border-start d-none d-lg-flex flex-column p-3 overflow-auto"
            style={{
              width: 270,
              minWidth: 250,
              borderColor: "var(--app-border)",
              backgroundColor: "var(--app-surface-muted)",
            }}
          >
            <div className="d-flex justify-content-between align-items-center mb-3">
              <span className="fw-bold small">Chat Details</span>
              <button
                type="button"
                className="btn btn-sm btn-link text-secondary p-0"
                onClick={() => setShowDetails(false)}
              >
                <FiX size={16} />
              </button>
            </div>

            <div
              className="p-3 rounded-4 border text-center mb-3"
              style={{
                backgroundColor: "var(--app-surface)",
                borderColor: "var(--app-border)",
              }}
            >
              <div className="d-flex justify-content-center mb-2">
                <AvatarBadge
                  user={activeConv.otherUser}
                  size={56}
                  online={
                    activeConv.otherUser?.id &&
                    onlineUsers.includes(Number(activeConv.otherUser.id))
                  }
                />
              </div>
              <div className="fw-bold small">
                {activeConv.otherUser?.name || activeConv.otherUser?.username}
              </div>
              <div className="text-secondary" style={{ fontSize: "0.75rem" }}>
                @{activeConv.otherUser?.username}
              </div>
            </div>

            <div className="d-flex justify-content-center gap-2 mb-4">
              {activeConv.otherUser?.username && (
                <Link
                  to={`/profile/${activeConv.otherUser.username}`}
                  className="chat-detail-action text-decoration-none"
                  title="View Profile"
                >
                  <FiUser size={16} />
                </Link>
              )}
              <span className="chat-detail-action" title="Photos & Videos">
                <FiImage size={16} />
              </span>
              <span className="chat-detail-action" title="Shared Links">
                <FiLink size={16} />
              </span>
            </div>

            <div className="fw-semibold small mb-2 d-flex justify-content-between">
              <span>Photos and Videos</span>
              <span className="text-secondary">{sharedMedia.length}</span>
            </div>
            {sharedMedia.length === 0 ? (
              <div className="small text-secondary opacity-75 mb-4">
                No photos or videos shared yet.
              </div>
            ) : (
              <div className="mb-4">
                <div className="row g-2">
                  {(showAllMedia ? sharedMedia : sharedMedia.slice(0, 4)).map((m) => {
                    const isVideo =
                      /\/video\/upload\//i.test(m.mediaUrl) ||
                      /\.(mp4|webm|mov)(\?|$)/i.test(m.mediaUrl);
                    return (
                      <div key={m.id} className="col-6">
                        <button
                          type="button"
                          onClick={() => setPreviewMediaUrl(m.mediaUrl)}
                          className="p-0 border-0 bg-transparent w-100 rounded-3 overflow-hidden"
                          style={{ display: "block" }}
                          title="Tap to view"
                        >
                          {isVideo ? (
                            <video
                              src={m.mediaUrl}
                              muted
                              className="rounded-3 w-100 object-fit-cover border"
                              style={{ height: 76 }}
                            />
                          ) : (
                            <img
                              src={m.mediaUrl}
                              alt="Shared media"
                              className="rounded-3 w-100 object-fit-cover border"
                              style={{ height: 76 }}
                            />
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
                {sharedMedia.length > 4 && (
                  <button
                    type="button"
                    onClick={() => setShowAllMedia((prev) => !prev)}
                    className="btn btn-sm btn-outline-secondary rounded-pill w-100 mt-2"
                    style={{ fontSize: "0.75rem" }}
                  >
                    {showAllMedia
                      ? "Show recent 4"
                      : `View ${sharedMedia.length - 4} more`}
                  </button>
                )}
              </div>
            )}

            <div className="fw-semibold small mb-2 d-flex justify-content-between">
              <span>Shared Links</span>
              <span className="text-secondary">{sharedLinks.length}</span>
            </div>
            {sharedLinks.length === 0 ? (
              <div className="small text-secondary opacity-75">
                No links shared yet.
              </div>
            ) : (
              <div className="d-flex flex-column gap-2">
                {sharedLinks.slice(0, 5).map((url) => (
                  <a
                    key={url}
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className="p-2 rounded-3 border text-decoration-none text-truncate small"
                    style={{
                      backgroundColor: "var(--app-surface)",
                      borderColor: "var(--app-border)",
                      color: "var(--app-accent)",
                    }}
                  >
                    {url}
                  </a>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {previewMediaUrl && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewMediaUrl(null)}
          className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center p-3"
          style={{ background: "rgba(8, 11, 20, 0.86)", zIndex: 1090 }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="position-relative"
            style={{ maxWidth: "90vw", maxHeight: "88vh" }}
          >
            <button
              type="button"
              onClick={() => setPreviewMediaUrl(null)}
              className="btn btn-light btn-sm rounded-circle position-absolute top-0 end-0 m-2"
              aria-label="Close media preview"
              style={{ zIndex: 2 }}
            >
              <FiX size={16} />
            </button>
            {/\/video\/upload\//i.test(previewMediaUrl) ||
            /\.(mp4|webm|mov)(\?|$)/i.test(previewMediaUrl) ? (
              <video
                src={previewMediaUrl}
                controls
                autoPlay
                className="rounded-4 shadow-lg"
                style={{ maxWidth: "90vw", maxHeight: "85vh" }}
              />
            ) : (
              <img
                src={previewMediaUrl}
                alt="Media preview"
                className="rounded-4 shadow-lg img-fluid"
                style={{ maxWidth: "90vw", maxHeight: "85vh", objectFit: "contain" }}
              />
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete message?"
        message="This message will be permanently removed for everyone in this chat."
        confirmLabel={deletingMessage ? "Deleting..." : "Delete"}
        onConfirm={handleDeleteMessage}
        onCancel={() => {
          if (!deletingMessage) setDeleteTarget(null);
        }}
      />
    </div>
  );
}
