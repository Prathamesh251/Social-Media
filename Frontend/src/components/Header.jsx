import { useDispatch, useSelector } from "react-redux";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  FiMenu,
  FiSearch,
  FiX,
  FiSun,
  FiMoon,
  FiPlus,
  FiLogOut,
} from "react-icons/fi";
import { postActions } from "../store/PostSlice";
import { uiActions } from "../store/uiSlice";
import { authActions } from "../store/AuthSlice";

const Header = ({ onToggleSidebar }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const searchQuery = useSelector((state) => state.posts.searchQuery);
  const theme = useSelector((state) => state.ui.theme);
  const user = useSelector((state) => state.auth.user);

  const handleSearchChange = (e) => {
    const value = e.target.value;
    dispatch(postActions.setSearchQuery(value));
    if (location.pathname !== "/" && value.trim().length > 0) {
      navigate("/");
    }
  };

  const initials = (user?.name || "Guest")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="AppHeader px-3 py-2">
      <div className="d-flex align-items-center justify-content-between gap-2 gap-md-3">
        {/* Left: Mobile menu button + Search */}
        <div className="d-flex align-items-center gap-2 flex-grow-1" style={{ maxWidth: "460px" }}>
          <button
            type="button"
            className="btn btn-outline-secondary d-lg-none p-2 d-inline-flex align-items-center"
            onClick={onToggleSidebar}
            aria-label="Toggle navigation menu"
          >
            <FiMenu size={18} />
          </button>

          <div className="position-relative flex-grow-1">
            <FiSearch
              size={16}
              className="position-absolute top-50 translate-middle-y text-secondary"
              style={{ left: "12px", pointerEvents: "none" }}
            />
            <input
              type="search"
              className="form-control form-control-sm ps-5 pe-4 rounded-pill"
              placeholder="Search posts, topics, or tags..."
              aria-label="Search posts"
              value={searchQuery}
              onChange={handleSearchChange}
            />
            {searchQuery && (
              <button
                type="button"
                className="btn btn-link btn-sm p-0 position-absolute top-50 translate-middle-y text-secondary"
                style={{ right: "10px" }}
                aria-label="Clear search"
                onClick={() => dispatch(postActions.setSearchQuery(""))}
              >
                <FiX size={15} />
              </button>
            )}
          </div>
        </div>

        {/* Right: Actions */}
        <div className="d-flex align-items-center gap-2">
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm rounded-circle p-2 d-inline-flex align-items-center justify-content-center"
            onClick={() => dispatch(uiActions.toggleTheme())}
            aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
            title={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
          >
            {theme === "light" ? <FiMoon size={16} /> : <FiSun size={16} />}
          </button>

          <Link
            to="/create-post"
            className="btn btn-accent btn-sm rounded-pill px-3 d-inline-flex align-items-center gap-1 fw-medium"
          >
            <FiPlus size={16} />
            <span className="d-none d-sm-inline">Create Post</span>
          </Link>

          {user?.isAuthenticated ? (
            <div className="d-flex align-items-center gap-2 ms-1">
              <Link
                to="/profile"
                className="d-flex align-items-center gap-2 text-decoration-none"
                title="View profile"
              >
                <span className="avatar-circle avatar-circle-sm">{initials}</span>
                <span className="d-none d-md-inline fw-medium small" style={{ color: "var(--app-text)" }}>
                  {user.name}
                </span>
              </Link>
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm rounded-circle p-2 d-inline-flex align-items-center"
                onClick={() => {
                  dispatch(authActions.logout());
                  dispatch(
                    uiActions.addToast({
                      message: "You have been signed out.",
                      type: "success",
                    })
                  );
                }}
                aria-label="Sign out"
                title="Sign out"
              >
                <FiLogOut size={15} />
              </button>
            </div>
          ) : (
            <div className="d-flex align-items-center gap-2 ms-1">
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm rounded-pill px-3"
                onClick={() => dispatch(uiActions.openAuthModal("login"))}
              >
                Log in
              </button>
              <button
                type="button"
                className="btn btn-dark btn-sm rounded-pill px-3 d-none d-sm-inline-block"
                onClick={() => dispatch(uiActions.openAuthModal("signup"))}
              >
                Sign up
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
