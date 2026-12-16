import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { io } from "socket.io-client";
import { BsBell } from "react-icons/bs";
import { API_BASE_URL, NOTIFICATIONS_API_URL } from "../config/env.js";

export default function NotificationBell({ currentUser }) {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifPage, setNotifPage] = useState(1);
  const [hasMoreNotifs, setHasMoreNotifs] = useState(false);
  const [loadingMoreNotifs, setLoadingMoreNotifs] = useState(false);
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();

  // Fetch persisted notifications on mount / user change
  useEffect(() => {
    if (!currentUser) {
      setNotifications([]);
      setUnreadCount(0);
      setNotifPage(1);
      setHasMoreNotifs(false);
      return;
    }

    let cancelled = false;
    fetch(`${NOTIFICATIONS_API_URL}?page=1&limit=8`, { credentials: "include" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data) {
          setNotifications(data.notifications || []);
          setUnreadCount(data.unreadCount || 0);
          setNotifPage(1);
          setHasMoreNotifs(Boolean(data.hasMore));
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [currentUser]);

  const loadMoreNotifications = async () => {
    if (loadingMoreNotifs || !hasMoreNotifs) return;
    setLoadingMoreNotifs(true);
    try {
      const nextPage = notifPage + 1;
      const res = await fetch(`${NOTIFICATIONS_API_URL}?page=${nextPage}&limit=8`, {
        credentials: "include",
      });
      if (res.ok) {
        const data = await res.json();
        setNotifications((prev) => {
          const seen = new Set(prev.map((n) => n.id));
          const extra = (data.notifications || []).filter((n) => !seen.has(n.id));
          return [...prev, ...extra];
        });
        setNotifPage(nextPage);
        setHasMoreNotifs(Boolean(data.hasMore));
      }
    } finally {
      setLoadingMoreNotifs(false);
    }
  };

  // Connect Socket.IO for real-time notifications
  useEffect(() => {
    if (!currentUser) return;

    const socket = io(API_BASE_URL || "/", {
      withCredentials: true,
    });

    socket.on("notification:new", (notification) => {
      setNotifications((prev) => [notification, ...prev]);
      setUnreadCount((prev) => prev + 1);
    });

    return () => {
      socket.disconnect();
    };
  }, [currentUser]);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  if (!currentUser) return null;

  const markAsRead = async (id) => {
    try {
      const res = await fetch(`${NOTIFICATIONS_API_URL}/${id}/read`, {
        method: "PATCH",
        credentials: "include",
      });
      if (res.ok) {
        setNotifications((prev) =>
          prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }
    } catch {
      // ignore
    }
  };

  const markAllRead = async () => {
    try {
      const res = await fetch(`${NOTIFICATIONS_API_URL}/read-all`, {
        method: "PATCH",
        credentials: "include",
      });
      if (res.ok) {
        setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
        setUnreadCount(0);
      }
    } catch {
      // ignore
    }
  };

  const formatMessage = (n) => {
    const actor = n.sender?.name || n.sender?.username || "Someone";
    const postLabel = n.post?.title ? `"${n.post.title}" post` : "post";
    if (n.type === "COMMENT") {
      if (n.comment?.body) {
        return `${actor} commented: "${n.comment.body}" on your ${postLabel}`;
      }
      return `${actor} commented on your ${postLabel}`;
    }
    if (n.type === "LIKE") return `${actor} liked your ${postLabel}`;
    if (n.type === "FOLLOW") return `${actor} started following you`;
    if (n.type === "REPORT") return `${actor} reported a post in your community`;
    return `${actor} interacted with your ${postLabel}`;
  };

  return (
    <div className="position-relative" ref={dropdownRef}>
      <button
        type="button"
        className="btn btn-outline-secondary rounded-circle position-relative d-flex align-items-center justify-content-center"
        style={{ width: 38, height: 38 }}
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Notifications"
      >
        <BsBell size={16} />
        {unreadCount > 0 && (
          <span
            className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger"
            style={{ fontSize: "0.65rem" }}
          >
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          className="card shadow-lg position-absolute end-0 mt-2"
          style={{ width: 320, maxHeight: 400, zIndex: 1050 }}
        >
          <div className="card-header d-flex justify-content-between align-items-center py-2">
            <span className="fw-semibold small">Notifications</span>
            {unreadCount > 0 && (
              <button
                type="button"
                className="btn btn-link btn-sm p-0 text-decoration-none"
                onClick={markAllRead}
              >
                Mark all read
              </button>
            )}
          </div>
          <div className="list-group list-group-flush overflow-auto">
            {notifications.length === 0 ? (
              <div className="p-3 text-center text-muted small">
                No notifications yet
              </div>
            ) : (
              notifications.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => {
                    if (!n.isRead) markAsRead(n.id);
                    setOpen(false);
                    if (n.postId) {
                      navigate(`/posts/${n.postId}`, {
                        state: {
                          highlight: n.type,
                          senderId: n.sender?.id,
                          commentId: n.commentId,
                        },
                      });
                    } else if (n.type === "FOLLOW" && n.sender?.username) {
                      navigate(`/profile/${n.sender.username}`);
                    }
                  }}
                  className={`list-group-item list-group-item-action text-start small text-body border-bottom ${
                    !n.isRead ? "fw-semibold" : ""
                  }`}
                  style={{
                    backgroundColor: !n.isRead
                      ? "rgba(13, 110, 253, 0.14)"
                      : "transparent",
                  }}
                >
                  <div className="d-flex align-items-start gap-2">
                    {!n.isRead && (
                      <span
                        className="rounded-circle bg-primary flex-shrink-0 mt-1"
                        style={{ width: 7, height: 7 }}
                      />
                    )}
                    <div className="flex-grow-1">
                      <div>{formatMessage(n)}</div>
                      <div
                        className="text-secondary mt-1"
                        style={{ fontSize: "0.72rem" }}
                      >
                        {new Date(n.createdAt).toLocaleString()}
                      </div>
                    </div>
                  </div>
                </button>
              ))
            )}
            {hasMoreNotifs && (
              <div className="p-2 text-center border-top">
                <button
                  type="button"
                  onClick={loadMoreNotifications}
                  disabled={loadingMoreNotifs}
                  className="btn btn-sm btn-outline-secondary rounded-pill px-3 w-100"
                  style={{ fontSize: "0.75rem" }}
                >
                  {loadingMoreNotifs ? "Loading..." : "Load more notifications"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
