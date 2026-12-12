import { useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  FiHome,
  FiBookmark,
  FiPlus,
  FiUser,
  FiHash,
  FiStar,
  FiMessageCircle,
  FiUsers,
  FiX,
} from "react-icons/fi";
import { postActions } from "../store/PostSlice";

const Sidebar = ({ isOpen, onClose }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const posts = useSelector((state) => state.posts.posts);
  const selectedTag = useSelector((state) => state.posts.selectedTag);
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
        <div className="d-flex align-items-center justify-content-between mb-4 px-2 pt-1">
          <Link
            to="/"
            onClick={() => handleNavClick("all")}
            className="d-flex align-items-center gap-2 text-decoration-none"
            style={{ color: "var(--app-text)" }}
          >
            <span
              className="d-inline-flex align-items-center justify-content-center rounded-circle"
              style={{
                width: "34px",
                height: "34px",
                backgroundColor: "var(--app-pill-bg)",
                color: "var(--app-pill-text)",
              }}
            >
              <FiStar size={16} />
            </span>
            <span className="fs-5 fw-bold" style={{ letterSpacing: "-0.03em" }}>
              PULSE
            </span>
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
            <span>Feed</span>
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
            to="/create-post"
            onClick={() => onClose?.()}
            className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}
          >
            <FiPlus size={17} />
            <span>Create</span>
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
            to="/messages"
            onClick={() => onClose?.()}
            className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}
          >
            <FiMessageCircle size={17} />
            <span>Messages</span>
          </NavLink>

          <NavLink
            to="/communities"
            onClick={() => onClose?.()}
            className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}
          >
            <FiUsers size={17} />
            <span>Communities</span>
          </NavLink>
        </nav>

        {/* Trending Topics */}
        {trendingTags.length > 0 && (
          <div className="mb-auto px-2">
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
          </div>
        )}

        {/* Current User Bento Pill */}
        <Link
          to="/profile"
          onClick={() => onClose?.()}
          className="bento-dark-card d-flex align-items-center gap-2 p-2 px-3 text-decoration-none mt-3"
        >
          <span className="avatar-circle avatar-circle-sm">{initials}</span>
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
    </>
  );
};

export default Sidebar;
