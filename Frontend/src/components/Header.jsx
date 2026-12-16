import { useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useLocation, useNavigate } from "react-router-dom";
import NotificationBell from "./NotificationBell.jsx";
import {
  FiMenu,
  FiSearch,
  FiX,
  FiSun,
  FiMoon,
  FiLogOut,
  FiHash,
  FiUser,
  FiFileText,
  FiClock,
  FiSettings,
} from "react-icons/fi";
import { postActions } from "../store/PostSlice";
import { uiActions } from "../store/uiSlice";
import { logoutUser } from "../store/AuthSlice";
import { USERS_API_URL } from "../config/env";
import ConfirmDialog from "./ConfirmDialog.jsx";

const RECENT_SEARCHES_KEY = "pulse_recent_searches";

const loadRecentSearches = () => {
  try {
    const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

const Header = ({ onToggleSidebar }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const searchQuery = useSelector((state) => state.posts.searchQuery);
  const posts = useSelector((state) => state.posts.posts);
  const theme = useSelector((state) => state.ui.theme);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const user = useSelector((state) => state.auth.user);

  const [focused, setFocused] = useState(false);
  const [recentSearches, setRecentSearches] = useState(loadRecentSearches);
  const [searchedCreators, setSearchedCreators] = useState([]);
  const searchWrapRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    const q = searchQuery.trim();
    if (!q) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `${USERS_API_URL}/search?q=${encodeURIComponent(q)}`,
          { credentials: "include" }
        );
        const data = await res.json().catch(() => ({}));
        if (!cancelled) {
          setSearchedCreators(data.users || []);
        }
      } catch {
        if (!cancelled) setSearchedCreators([]);
      }
    }, 200);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
        setFocused(true);
      } else if (
        e.key === "/" &&
        !["INPUT", "TEXTAREA", "SELECT"].includes(
          document.activeElement?.tagName
        )
      ) {
        e.preventDefault();
        inputRef.current?.focus();
        setFocused(true);
      } else if (e.key === "Escape") {
        setFocused(false);
        inputRef.current?.blur();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const onClickOutside = (e) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target)) {
        setFocused(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const saveRecentSearch = (term) => {
    const clean = term.trim();
    if (!clean) return;
    const updated = [
      clean,
      ...recentSearches.filter((t) => t.toLowerCase() !== clean.toLowerCase()),
    ].slice(0, 5);
    setRecentSearches(updated);
    try {
      localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
    } catch {
      // ignore storage errors
    }
  };

  const handleSearchChange = (e) => {
    const value = e.target.value;
    dispatch(postActions.setSearchQuery(value));
    if (location.pathname !== "/" && value.trim().length > 0) {
      navigate("/");
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    saveRecentSearch(searchQuery);
    setFocused(false);
    if (location.pathname !== "/") {
      navigate("/");
    }
  };

  const suggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return { creators: [], tags: [], posts: [] };
    }
    const cleanQ = q.startsWith("#") ? q.slice(1) : q;
    const handleQ = q.startsWith("@") ? q.slice(1) : q;

    const creatorMap = new Map();
    const tagSet = new Set();
    const matchedPosts = [];

    for (const p of posts) {
      if (p.author?.username) {
        const matchName = p.author.name?.toLowerCase().includes(q);
        const matchUser = p.author.username.toLowerCase().includes(handleQ);
        if ((matchName || matchUser) && !creatorMap.has(p.author.username)) {
          creatorMap.set(p.author.username, p.author);
        }
      }
      for (const t of p.tags || []) {
        if (t.toLowerCase().includes(cleanQ)) {
          tagSet.add(t);
        }
      }
      if (
        matchedPosts.length < 4 &&
        (p.title?.toLowerCase().includes(q) ||
          p.body?.toLowerCase().includes(q))
      ) {
        matchedPosts.push(p);
      }
    }

    return {
      creators: q ? searchedCreators.slice(0, 4) : [],
      tags: Array.from(tagSet).slice(0, 5),
      posts: matchedPosts,
    };
  }, [searchQuery, posts, searchedCreators]);

  const showDropdown =
    focused &&
    (searchQuery.trim().length > 0 || recentSearches.length > 0);

  const initials = (user?.name || "Guest")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <>
    <header className="AppHeader px-3 py-2">
      <div className="d-flex align-items-center justify-content-between gap-2 gap-md-3">
        {/* Left: Mobile menu button + Enhanced Search */}
        <div
          className="d-flex align-items-center gap-2 flex-grow-1"
          style={{ maxWidth: "500px" }}
        >
          <button
            type="button"
            className="btn btn-outline-secondary rounded-circle d-lg-none p-2 d-inline-flex align-items-center"
            onClick={onToggleSidebar}
            aria-label="Toggle navigation menu"
          >
            <FiMenu size={17} />
          </button>

          <Link to="/" className="d-lg-none d-inline-flex align-items-center flex-shrink-0">
            <img
              src="/qonvo-app-icon.svg"
              alt="Qonvo"
              width={32}
              height={32}
              className="rounded-3"
            />
          </Link>

          <form
            ref={searchWrapRef}
            onSubmit={handleSearchSubmit}
            className="position-relative flex-grow-1"
          >
            <FiSearch
              size={15}
              className="position-absolute top-50 translate-middle-y text-secondary"
              style={{ left: "15px", pointerEvents: "none", zIndex: 2 }}
            />
            <input
              ref={inputRef}
              type="search"
              className="form-control form-control-sm search-input ps-5 rounded-pill"
              placeholder="Search Qonvo for people, posts, or #tags..."
              aria-label="Search posts"
              value={searchQuery}
              onFocus={() => setFocused(true)}
              onChange={handleSearchChange}
            />
            {searchQuery ? (
              <button
                type="button"
                className="btn btn-link btn-sm p-0 position-absolute top-50 translate-middle-y text-secondary"
                style={{ right: "12px", zIndex: 2 }}
                aria-label="Clear search"
                onClick={() => {
                  dispatch(postActions.setSearchQuery(""));
                  inputRef.current?.focus();
                }}
              >
                <FiX size={15} />
              </button>
            ) : (
              <kbd className="search-kbd d-none d-md-inline-flex">Ctrl K</kbd>
            )}

            {showDropdown && (
              <div className="search-dropdown shadow-lg">
                {searchQuery.trim().length === 0 ? (
                  <div className="p-2">
                    <div className="d-flex align-items-center justify-content-between px-2 py-1">
                      <span className="text-uppercase small fw-semibold text-secondary">
                        Recent searches
                      </span>
                      <button
                        type="button"
                        className="btn btn-link btn-sm p-0 text-secondary text-decoration-none"
                        onClick={() => {
                          setRecentSearches([]);
                          localStorage.removeItem(RECENT_SEARCHES_KEY);
                        }}
                      >
                        Clear
                      </button>
                    </div>
                    {recentSearches.map((term) => (
                      <button
                        key={term}
                        type="button"
                        className="search-result-item w-100 text-start"
                        onClick={() => {
                          dispatch(postActions.setSearchQuery(term));
                          setFocused(false);
                          if (location.pathname !== "/") navigate("/");
                        }}
                      >
                        <FiClock size={14} className="text-secondary" />
                        <span className="small">{term}</span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="p-2">
                    {suggestions.creators.length > 0 && (
                      <div className="mb-2">
                        <div className="px-2 py-1 text-uppercase small fw-semibold text-secondary">
                          Creators
                        </div>
                        {suggestions.creators.map((c) => (
                          <Link
                            key={c.username}
                            to={`/profile/${c.username}`}
                            className="search-result-item text-decoration-none"
                            onClick={() => {
                              saveRecentSearch(searchQuery);
                              setFocused(false);
                            }}
                          >
                            <FiUser size={14} className="text-secondary" />
                            <span className="small fw-semibold">{c.name}</span>
                            <span className="small text-secondary">
                              @{c.username}
                            </span>
                          </Link>
                        ))}
                      </div>
                    )}

                    {suggestions.tags.length > 0 && (
                      <div className="mb-2">
                        <div className="px-2 py-1 text-uppercase small fw-semibold text-secondary">
                          Tags
                        </div>
                        <div className="d-flex flex-wrap gap-1 px-2 py-1">
                          {suggestions.tags.map((tag) => (
                            <button
                              key={tag}
                              type="button"
                              className="tag-pill"
                              onClick={() => {
                                dispatch(postActions.setSearchQuery(""));
                                dispatch(postActions.setSelectedTag(tag));
                                setFocused(false);
                                if (location.pathname !== "/") navigate("/");
                              }}
                            >
                              <FiHash size={11} />
                              <span>{tag}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {suggestions.posts.length > 0 && (
                      <div className="mb-1">
                        <div className="px-2 py-1 text-uppercase small fw-semibold text-secondary">
                          Posts
                        </div>
                        {suggestions.posts.map((p) => (
                          <Link
                            key={p.id}
                            to={`/posts/${p.id}`}
                            className="search-result-item text-decoration-none"
                            onClick={() => {
                              saveRecentSearch(searchQuery);
                              setFocused(false);
                            }}
                          >
                            <FiFileText size={14} className="text-secondary" />
                            <span className="small text-truncate">
                              {p.title}
                            </span>
                          </Link>
                        ))}
                      </div>
                    )}

                    <button
                      type="submit"
                      className="search-result-item w-100 text-start border-top mt-1 pt-2"
                      style={{ borderColor: "var(--app-border)" }}
                    >
                      <FiSearch size={14} className="text-secondary" />
                      <span className="small fw-medium">
                        Search all posts for &ldquo;{searchQuery.trim()}&rdquo;
                      </span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </form>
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
            {theme === "light" ? <FiMoon size={15} /> : <FiSun size={15} />}
          </button>

          <NotificationBell
            currentUser={user?.isAuthenticated ? user : null}
          />

          {user?.isAuthenticated ? (
            <div className="d-flex align-items-center gap-2 ms-1">
              <Link
                to="/profile"
                className="d-flex align-items-center gap-2 text-decoration-none px-2 py-1 rounded-pill"
                style={{
                  backgroundColor: "var(--app-surface-muted)",
                  color: "var(--app-text)",
                }}
                title="View profile"
              >
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.name}
                    className="rounded-circle object-fit-cover"
                    style={{ width: 32, height: 32 }}
                  />
                ) : (
                  <span className="avatar-circle avatar-circle-sm">{initials}</span>
                )}
                <span className="d-none d-md-inline fw-semibold small pe-1">
                  @{user.username}
                </span>
              </Link>
              <Link
                to="/settings"
                className="btn btn-outline-secondary btn-sm rounded-circle p-2 d-inline-flex align-items-center"
                aria-label="Settings"
                title="Settings & Privacy"
              >
                <FiSettings size={14} />
              </Link>
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm rounded-circle p-2 d-inline-flex align-items-center"
                onClick={() => setLogoutConfirmOpen(true)}
                aria-label="Sign out"
                title="Sign out"
              >
                <FiLogOut size={14} />
              </button>
            </div>
          ) : (
            <div className="d-flex align-items-center gap-2 ms-1">
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm rounded-pill px-3 fw-medium"
                onClick={() => dispatch(uiActions.openAuthModal("login"))}
              >
                Log in
              </button>
              <button
                type="button"
                className="btn btn-accent btn-sm rounded-pill px-3 d-none d-sm-inline-block"
                onClick={() => dispatch(uiActions.openAuthModal("signup"))}
              >
                Sign up
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
    <ConfirmDialog
      open={logoutConfirmOpen}
      title="Sign out?"
      message="Are you sure you want to sign out of your account?"
      confirmLabel="Sign out"
      onConfirm={async () => {
        setLogoutConfirmOpen(false);
        await dispatch(logoutUser());
        dispatch(
          uiActions.addToast({
            message: "Signed out.",
            type: "success",
          })
        );
      }}
      onCancel={() => setLogoutConfirmOpen(false)}
    />
    </>
  );
};

export default Header;
