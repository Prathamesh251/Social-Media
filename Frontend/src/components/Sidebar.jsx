import { useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  FiHome,
  FiBookmark,
  FiPlusCircle,
  FiUser,
  FiHash,
  FiZap,
  FiX,
} from "react-icons/fi";
import { postActions } from "../store/PostSlice";

const Sidebar = ({ isOpen, onClose }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const posts = useSelector((state) => state.posts.posts);
  const selectedTag = useSelector((state) => state.posts.selectedTag);
  const feedFilter = useSelector((state) => state.posts.feedFilter);
  const user = useSelector((state) => state.auth.user);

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
        <div className="d-flex align-items-center justify-content-between mb-4 px-1">
          <Link
            to="/"
            onClick={() => handleNavClick("all")}
            className="d-flex align-items-center gap-2 text-decoration-none"
            style={{ color: "var(--app-text)" }}
          >
            <span
              className="d-inline-flex align-items-center justify-content-center rounded-3 text-white"
              style={{
                width: "34px",
                height: "34px",
                background: "linear-gradient(135deg, var(--app-accent), #ec4899)",
              }}
            >
              <FiZap size={18} />
            </span>
            <span className="fs-5 fw-bold tracking-tight">Pulse</span>
          </Link>

          <button
            type="button"
            className="btn btn-sm btn-outline-secondary d-lg-none p-1"
            onClick={onClose}
            aria-label="Close navigation menu"
          >
            <FiX size={18} />
          </button>
        </div>

        <nav className="d-flex flex-column gap-1 mb-4" aria-label="Main navigation">
          <NavLink
            to="/"
            end
            onClick={() => handleNavClick("all")}
            className={({ isActive }) =>
              `sidebar-link ${isActive && feedFilter === "all" ? "active" : ""}`
            }
          >
            <FiHome size={18} />
            <span>Home Feed</span>
          </NavLink>

          <Link
            to="/"
            onClick={() => handleNavClick("saved")}
            className={`sidebar-link justify-content-between ${
              feedFilter === "saved" ? "active" : ""
            }`}
          >
            <span className="d-flex align-items-center gap-3">
              <FiBookmark size={18} />
              <span>Saved Posts</span>
            </span>
            {savedCount > 0 && (
              <span className="badge rounded-pill text-bg-secondary">
                {savedCount}
              </span>
            )}
          </Link>

          <NavLink
            to="/create-post"
            onClick={() => onClose?.()}
            className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}
          >
            <FiPlusCircle size={18} />
            <span>Create Post</span>
          </NavLink>

          <NavLink
            to="/profile"
            onClick={() => onClose?.()}
            className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}
          >
            <FiUser size={18} />
            <span>Profile</span>
          </NavLink>
        </nav>

        {/* Trending Topics */}
        {trendingTags.length > 0 && (
          <div className="mb-auto px-1">
            <div className="text-uppercase small fw-semibold text-secondary mb-2" style={{ fontSize: "0.72rem", letterSpacing: "0.06em" }}>
              Trending Topics
            </div>
            <div className="d-flex flex-wrap gap-2">
              {trendingTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => handleTagClick(tag)}
                  className={`tag-pill ${selectedTag === tag ? "active" : ""}`}
                >
                  <FiHash size={12} />
                  <span>{tag}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <hr className="my-3" />

        {/* Current User Footer */}
        <Link
          to="/profile"
          onClick={() => onClose?.()}
          className="d-flex align-items-center gap-2 p-2 rounded-3 text-decoration-none"
          style={{ color: "var(--app-text)" }}
        >
          <span className="avatar-circle avatar-circle-sm">{initials}</span>
          <div className="min-w-0">
            <div className="fw-semibold small text-truncate">
              {user?.isAuthenticated ? user.name : "Guest Explorer"}
            </div>
            <div className="text-secondary text-truncate" style={{ fontSize: "0.75rem" }}>
              @{user?.isAuthenticated ? user.username : "guest"}
            </div>
          </div>
        </Link>
      </aside>
    </>
  );
};

export default Sidebar;
