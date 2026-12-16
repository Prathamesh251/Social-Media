import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { io } from "socket.io-client";
import { API_BASE_URL, CONVERSATIONS_API_URL } from "../config/env.js";
import {
  FiHome,
  FiBookmark,
  FiPlus,
  FiHash,
  FiCompass,
  FiMessageCircle,
  FiUser,
  FiSettings,
  FiX,
} from "react-icons/fi";
import { postActions } from "../store/PostSlice";

const Sidebar = ({ isOpen, onClose }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const posts = useSelector((state) => state.posts.posts);
  const selectedTag = useSelector((state) => state.posts.selectedTag);
  const user = useSelector((state) => state.auth.user);
  const [unreadMessagesCount, setUnreadMessagesCount] = useState(0);
  const [dmPopup, setDmPopup] = useState(null);

  useEffect(() => {
    if (!user?.id) {
      setUnreadMessagesCount(0);
      return;
    }

    const fetchUnreadCount = () => {
      fetch(CONVERSATIONS_API_URL, { credentials: "include" })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data?.conversations) {
            const total = data.conversations.filter(
              (c) => (c.unreadCount || 0) > 0
            ).length;
            setUnreadMessagesCount(total);
          }
        })
        .catch(() => {});
    };

    fetchUnreadCount();
    window.addEventListener("dm:refresh", fetchUnreadCount);

    const socket = io(API_BASE_URL || "/", { withCredentials: true });
    let popupTimer = null;
    socket.on("message:new", (msg) => {
      fetchUnreadCount();
      if (msg && Number(msg.senderId) !== Number(user?.id)) {
        setDmPopup({
          id: msg.id,
          senderName: msg.sender?.name || msg.sender?.username || "New message",
          senderUsername: msg.sender?.username || "",
          body: msg.body || (msg.mediaUrl ? "Sent an attachment" : "New message"),
        });
        clearTimeout(popupTimer);
        popupTimer = setTimeout(() => setDmPopup(null), 5000);
      }
    });

    return () => {
      clearTimeout(popupTimer);
      window.removeEventListener("dm:refresh", fetchUnreadCount);
      socket.disconnect();
    };
  }, [user?.id]);

  const trendingTags = useMemo(() => {
    const counts = {};
    posts.forEach((p) => {
      (p.tags || []).forEach((tag) => {
        if (!tag) return;
        counts[tag] = (counts[tag] || 0) + 1;
      });
    });
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([tag]) => tag);
  }, [posts]);

  const savedCount = useMemo(
    () => posts.filter((p) => p.bookmarked).length,
    [posts]
  );

  const handleNavClick = (filter) => {
    if (filter) {
      dispatch(postActions.setFeedFilter(filter));
    }
    onClose?.();
  };

  const handleTagClick = (tag) => {
    dispatch(postActions.setFeedFilter("all"));
    dispatch(postActions.setSelectedTag(tag));
    navigate("/");
    onClose?.();
  };

  const initials = (user?.name || "Guest")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <>
      {isOpen && (
        <div
          className="sidebar-backdrop d-lg-none"
          onClick={onClose}
          aria-hidden="true"
        />
      )}
      <aside className={`AppSidebar d-flex flex-column p-3 ${isOpen ? "open" : ""}`}>
        <div className="d-flex align-items-center justify-content-between mb-3 px-2 pt-1">
          <Link
            to="/"
            onClick={() => handleNavClick("all")}
            className="d-flex align-items-center gap-2 text-decoration-none"
            style={{ color: "var(--app-text)" }}
          >
            <img
              src="/qonvo-app-icon.svg"
              alt="Qonvo"
              width={36}
              height={36}
              className="rounded-3 flex-shrink-0 shadow-sm"
            />
            <div className="lh-1">
              <div className="fs-5 fw-bold" style={{ letterSpacing: "-0.03em" }}>
                Qonvo
              </div>
              <div
                className="text-secondary"
                style={{ fontSize: "0.66rem", letterSpacing: "0.02em" }}
              >
                Say more. Scroll less.
              </div>
            </div>
          </Link>

          <button
            type="button"
            className="btn btn-sm btn-outline-secondary rounded-circle d-lg-none p-1"
            onClick={onClose}
            aria-label="Close navigation menu"
          >
            <FiX size={16} />
          </button>
        </div>

        <Link
          to="/create-post"
          onClick={() => onClose?.()}
          className="qonvo-create-btn w-100 py-2 px-3 mb-3 text-decoration-none"
        >
          <FiPlus size={17} />
          <span>New Qonvo</span>
        </Link>

        <nav className="d-flex flex-column gap-1 mb-4" aria-label="Main navigation">
          <NavLink
            to="/"
            end
            onClick={() => handleNavClick("all")}
            className={({ isActive }) =>
              `sidebar-link ${isActive ? "active" : ""}`
            }
          >
            <FiHome size={17} />
            <span>Home</span>
          </NavLink>

          <NavLink
            to="/communities"
            onClick={() => onClose?.()}
            className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}
          >
            <FiCompass size={17} />
            <span>Explore</span>
          </NavLink>

          <NavLink
            to="/messages"
            onClick={() => onClose?.()}
            className={({ isActive }) =>
              `sidebar-link justify-content-between ${isActive ? "active" : ""}`
            }
          >
            <span className="d-flex align-items-center gap-3">
              <FiMessageCircle size={17} />
              <span>Messages</span>
            </span>
            {unreadMessagesCount > 0 && (
              <span className="badge rounded-pill qonvo-badge-violet">
                {unreadMessagesCount > 99 ? "99+" : unreadMessagesCount}
              </span>
            )}
          </NavLink>

          <NavLink
            to="/saved"
            onClick={() => handleNavClick("saved")}
            className={({ isActive }) =>
              `sidebar-link justify-content-between ${isActive ? "active" : ""}`
            }
          >
            <span className="d-flex align-items-center gap-3">
              <FiBookmark size={17} />
              <span>Saved</span>
            </span>
            {savedCount > 0 && (
              <span className="badge rounded-pill text-bg-secondary">
                {savedCount}
              </span>
            )}
          </NavLink>

          <NavLink
            to="/profile"
            onClick={() => onClose?.()}
            className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}
          >
            <FiUser size={17} />
            <span>Profile</span>
          </NavLink>

          <NavLink
            to="/settings"
            onClick={() => onClose?.()}
            className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}
          >
            <FiSettings size={17} />
            <span>Settings</span>
          </NavLink>
        </nav>

        {/* Trending Topics */}
        <div className="mb-auto px-2">
          {trendingTags.length > 0 && (
            <>
              <div
                className="text-uppercase small fw-semibold text-secondary mb-2"
                style={{ fontSize: "0.7rem", letterSpacing: "0.08em" }}
              >
                Trending
              </div>
              <div className="d-flex flex-wrap gap-2">
                {trendingTags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => handleTagClick(tag)}
                    className={`tag-pill ${selectedTag === tag ? "active" : ""}`}
                  >
                    <FiHash size={11} />
                    <span>{tag}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Current User Profile Card pinned at bottom */}
        <Link
          to="/profile"
          onClick={() => onClose?.()}
          className="bento-dark-card d-flex align-items-center gap-2 p-2 px-3 text-decoration-none mt-3"
        >
          {user?.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt={user.name}
              className="rounded-circle object-fit-cover flex-shrink-0"
              style={{ width: 34, height: 34, border: "1.5px solid rgba(255,255,255,0.25)" }}
            />
          ) : (
            <span className="avatar-circle avatar-circle-sm">{initials}</span>
          )}
          <div className="min-w-0">
            <div className="fw-semibold small text-truncate text-white">
              {user?.isAuthenticated ? user.name : "Guest Explorer"}
            </div>
            <div
              className="text-truncate"
              style={{ fontSize: "0.73rem", color: "#a1a1aa" }}
            >
              @{user?.isAuthenticated ? user.username : "guest"}
            </div>
          </div>
        </Link>
      </aside>

      {dmPopup && (
        <div
          role="button"
          tabIndex={0}
          onClick={() => {
            setDmPopup(null);
            navigate("/messages");
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              setDmPopup(null);
              navigate("/messages");
            }
          }}
          className="surface-card shadow-lg position-fixed bottom-0 end-0 m-3 p-3 border border-primary"
          style={{
            width: 320,
            maxWidth: "calc(100vw - 2rem)",
            zIndex: 1080,
            cursor: "pointer",
          }}
        >
          <div className="d-flex justify-content-between align-items-center mb-1">
            <div className="d-flex align-items-center gap-2 small fw-bold text-primary">
              <FiMessageCircle size={15} />
              <span>{dmPopup.senderName}</span>
            </div>
            <button
              type="button"
              className="btn-close btn-sm"
              aria-label="Close"
              onClick={(e) => {
                e.stopPropagation();
                setDmPopup(null);
              }}
            />
          </div>
          <div className="small text-body text-truncate">
            {dmPopup.body}
          </div>
        </div>
      )}
    </>
  );
};

export default Sidebar;
