import { useEffect, useMemo, useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  FiHash,
  FiX,
  FiRefreshCw,
  FiImage,
  FiSend,
  FiUsers,
  FiCompass,
  FiPlus,
  FiTrendingUp,
  FiMessageSquare,
} from "react-icons/fi";
import Post from "./Post";
import WelcomeMessage from "./WelcomeMessage";
import LoadingSpinner from "./LoadingSpinner";
import { fetchPosts, postActions } from "../store/PostSlice";
import { uiActions } from "../store/uiSlice";
import { COMMUNITIES_API_URL } from "../config/env.js";

const PostList = () => {
  const dispatch = useDispatch();
  const location = useLocation();
  const navigate = useNavigate();
  const {
    posts,
    hasFetched,
    fetching,
    loadingMore,
    hasMore,
    nextCursor,
    error,
    searchQuery,
    selectedTag,
    sortBy,
  } = useSelector((state) => state.posts);
  const currentUser = useSelector((state) => state.auth.user);
  const [communities, setCommunities] = useState([]);
  const [feedScope, setFeedScope] = useState("all");

  const isSavedRoute = location.pathname === "/saved";

  useEffect(() => {
    if (!hasFetched && !fetching && !error) {
      dispatch(fetchPosts());
    }
  }, [dispatch, hasFetched, fetching, error]);

  useEffect(() => {
    if (!hasFetched) return;
    const timer = setTimeout(() => {
      dispatch(
        fetchPosts({
          q: searchQuery,
          tag: selectedTag || "",
        })
      );
    }, 300);
    return () => clearTimeout(timer);
  }, [dispatch, searchQuery, selectedTag, hasFetched]);

  useEffect(() => {
    fetch(COMMUNITIES_API_URL, { credentials: "include" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.communities) setCommunities(data.communities.slice(0, 4));
      })
      .catch(() => {});
  }, []);

  const filteredPosts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const list = posts.filter((post) => {
      if (isSavedRoute && !post.bookmarked) return false;
      if (!isSavedRoute && feedScope === "media") {
        const hasMedia =
          Boolean(post.imageUrl) ||
          (Array.isArray(post.mediaUrls) && post.mediaUrls.length > 0);
        if (!hasMedia) return false;
      }
      if (!isSavedRoute && feedScope === "communities" && !post.community) {
        return false;
      }
      if (selectedTag && !(post.tags || []).includes(selectedTag)) {
        return false;
      }

      if (query) {
        const cleanQuery = query.startsWith("#") ? query.slice(1) : query;
        const handleQuery = query.startsWith("@") ? query.slice(1) : query;
        const inTitle = post.title?.toLowerCase().includes(query);
        const inBody = post.body?.toLowerCase().includes(query);
        const inTags = (post.tags || []).some((t) =>
          t.toLowerCase().includes(cleanQuery)
        );
        const inAuthorName = post.author?.name?.toLowerCase().includes(query);
        const inAuthorUsername = post.author?.username
          ?.toLowerCase()
          .includes(handleQuery);
        if (
          !inTitle &&
          !inBody &&
          !inTags &&
          !inAuthorName &&
          !inAuthorUsername
        ) {
          return false;
        }
      }

      return true;
    });

    const sorted = [...list];
    if (sortBy === "likes") {
      sorted.sort(
        (a, b) => (b.reactions?.likes || 0) - (a.reactions?.likes || 0)
      );
    } else if (sortBy === "views") {
      sorted.sort((a, b) => (b.views || 0) - (a.views || 0));
    } else {
      sorted.sort(
        (a, b) =>
          new Date(b.createdAt || 0).getTime() -
          new Date(a.createdAt || 0).getTime()
      );
    }

    return sorted;
  }, [posts, isSavedRoute, feedScope, selectedTag, searchQuery, sortBy]);

  const trendingTags = useMemo(() => {
    const counts = {};
    for (const p of posts) {
      for (const tag of p.tags || []) {
        if (!tag) continue;
        counts[tag] = (counts[tag] || 0) + 1;
      }
    }
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([tag, count]) => ({ tag, count }));
  }, [posts]);

  const suggestedCreators = useMemo(() => {
    const map = new Map();
    for (const p of posts) {
      if (
        p.author?.username &&
        String(p.author.id) !== String(currentUser?.id) &&
        !map.has(p.author.username)
      ) {
        map.set(p.author.username, p.author);
      }
      if (map.size >= 4) break;
    }
    return Array.from(map.values());
  }, [posts, currentUser?.id]);

  const hasFilters =
    Boolean(searchQuery.trim()) ||
    Boolean(selectedTag) ||
    isSavedRoute ||
    feedScope !== "all";

  const clearAllFilters = () => {
    dispatch(postActions.setSearchQuery(""));
    dispatch(postActions.clearSelectedTag());
    dispatch(postActions.setFeedFilter("all"));
    setFeedScope("all");
    if (isSavedRoute) {
      navigate("/");
    }
  };

  if (fetching && !hasFetched) {
    return <LoadingSpinner />;
  }

  if (error && posts.length === 0) {
    return (
      <div className="surface-card p-5 text-center my-3">
        <p className="text-danger fw-medium mb-3">{error}</p>
        <button
          type="button"
          className="btn btn-accent rounded-pill px-4 d-inline-flex align-items-center gap-2"
          onClick={() => dispatch(fetchPosts())}
        >
          <FiRefreshCw size={16} />
          <span>Retry</span>
        </button>
      </div>
    );
  }

  return (
    <section aria-label="Social media feed">
      <div className="row g-4 align-items-start">
        {/* Main Feed Column */}
        <div className="col-12 col-xl-8">
          {/* Qonvo Spotlight Hero Banner */}
          {!isSavedRoute && !selectedTag && !searchQuery.trim() && (
            <div className="qonvo-spotlight p-3 p-md-4 mb-4 animate-fade-up">
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
                <div>
                  <img
                    src="/qonvo-logo.svg"
                    alt="Qonvo"
                    style={{ height: 30, width: "auto" }}
                    className="mb-2"
                  />
                  <p className="small mb-0" style={{ color: "#B8C2DF" }}>
                    Say more. Scroll less. Jump into live conversations, media drops, and communities.
                  </p>
                </div>

                <div className="d-flex align-items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      currentUser?.isAuthenticated
                        ? navigate("/create-post")
                        : dispatch(uiActions.openAuthModal("signup"))
                    }
                    className="qonvo-create-btn btn-sm px-3 py-2"
                  >
                    <FiPlus size={15} />
                    <span>{currentUser?.isAuthenticated ? "Start a Qonvo" : "Join Qonvo"}</span>
                  </button>
                  <Link
                    to="/communities"
                    className="btn btn-sm rounded-pill px-3 py-2 text-white"
                    style={{
                      background: "rgba(255, 255, 255, 0.08)",
                      border: "1px solid rgba(255, 255, 255, 0.16)",
                    }}
                  >
                    Explore
                  </Link>
                </div>
              </div>

              <div
                className="d-flex flex-wrap gap-3 mt-3 pt-3 small"
                style={{ borderTop: "1px solid rgba(143, 154, 183, 0.16)", color: "#DCE2F1" }}
              >
                <span className="d-inline-flex align-items-center gap-1">
                  <FiMessageSquare size={14} style={{ color: "#8A72FF" }} />
                  <strong>{posts.length}</strong> Conversations
                </span>
                <span className="d-inline-flex align-items-center gap-1">
                  <FiUsers size={14} style={{ color: "#8A72FF" }} />
                  <strong>{communities.length}</strong> Active Communities
                </span>
                <span className="d-inline-flex align-items-center gap-1">
                  <FiTrendingUp size={14} style={{ color: "#8A72FF" }} />
                  <strong>{trendingTags.length}</strong> Trending Topics
                </span>
              </div>
            </div>
          )}

          {/* Active Voices / Creators Strip */}
          {!isSavedRoute && (
            <div className="surface-card p-3 mb-4 animate-fade-up">
              <div className="d-flex align-items-center justify-content-between mb-2 px-1">
                <span className="small fw-bold">Active Voices</span>
                <Link
                  to="/communities"
                  className="small text-decoration-none text-secondary"
                >
                  Discover more
                </Link>
              </div>
              <div className="qonvo-story-strip">
                <button
                  type="button"
                  onClick={() =>
                    currentUser?.isAuthenticated
                      ? navigate("/create-post")
                      : dispatch(uiActions.openAuthModal("signup"))
                  }
                  className="qonvo-story-item border-0 bg-transparent p-0"
                >
                  <span className="qonvo-story-ring">
                    <span className="qonvo-story-inner">
                      <FiPlus size={20} style={{ color: "var(--app-accent)" }} />
                    </span>
                  </span>
                  <span className="text-truncate w-100 text-center" style={{ fontSize: "0.73rem" }}>
                    Share
                  </span>
                </button>

                {suggestedCreators.map((creator) => {
                  const initials = (creator.name || creator.username || "U")
                    .split(" ")
                    .map((n) => n[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase();
                  return (
                    <Link
                      key={creator.username}
                      to={`/profile/${creator.username}`}
                      className="qonvo-story-item"
                    >
                      <span className="qonvo-story-ring">
                        <span className="qonvo-story-inner">
                          {creator.avatarUrl ? (
                            <img
                              src={creator.avatarUrl}
                              alt={creator.name}
                              className="w-100 h-100 object-fit-cover"
                            />
                          ) : (
                            <span className="fw-bold small">{initials}</span>
                          )}
                        </span>
                      </span>
                      <span
                        className="text-truncate w-100 text-center text-secondary"
                        style={{ fontSize: "0.73rem" }}
                      >
                        @{creator.username}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}

          {/* Feed Header, Category Tabs & Sort Pills */}
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3 px-1">
            <div className="d-flex align-items-center gap-2 flex-wrap">
              <h4 className="fw-bold mb-0 me-2" style={{ letterSpacing: "-0.02em" }}>
                {isSavedRoute ? "Saved Posts" : "Home Feed"}
              </h4>
              {!isSavedRoute && (
                <div className="d-flex align-items-center gap-1">
                  {[
                    { key: "all", label: "For You" },
                    { key: "media", label: "Media" },
                    { key: "communities", label: "Communities" },
                  ].map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setFeedScope(tab.key)}
                      className={`tag-pill ${feedScope === tab.key ? "active" : ""}`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="d-flex align-items-center gap-1">
              {[
                { key: "latest", label: "Recents" },
                { key: "likes", label: "Popular" },
                { key: "views", label: "Top" },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => dispatch(postActions.setSortBy(opt.key))}
                  className={`btn btn-sm rounded-pill px-3 ${
                    sortBy === opt.key
                      ? "btn-accent"
                      : "btn-link text-decoration-none text-secondary"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Quick Composer Bar */}
          {!isSavedRoute && (
            <div
              role="button"
              tabIndex={0}
              onClick={() =>
                currentUser?.isAuthenticated
                  ? navigate("/create-post")
                  : dispatch(uiActions.openAuthModal("signup"))
              }
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  if (currentUser?.isAuthenticated) {
                    navigate("/create-post");
                  } else {
                    dispatch(uiActions.openAuthModal("signup"));
                  }
                }
              }}
              className="surface-card p-3 mb-4 animate-fade-up"
              style={{ cursor: "pointer" }}
            >
              <div className="d-flex align-items-center gap-3 pb-3 border-bottom" style={{ borderColor: "var(--app-border)" }}>
                {currentUser?.avatarUrl ? (
                  <img
                    src={currentUser.avatarUrl}
                    alt={currentUser.name}
                    className="rounded-circle object-fit-cover flex-shrink-0"
                    style={{ width: 40, height: 40 }}
                  />
                ) : (
                  <img
                    src="/qonvo-app-icon.svg"
                    alt="Qonvo"
                    className="rounded-circle flex-shrink-0"
                    style={{ width: 40, height: 40 }}
                  />
                )}
                <span className="text-secondary small">
                  {currentUser?.isAuthenticated
                    ? "What's on your mind? Start a Qonvo..."
                    : "Join Qonvo to share posts, photos, and join communities..."}
                </span>
              </div>
              <div className="d-flex align-items-center justify-content-between pt-2">
                <div className="d-flex align-items-center gap-3 text-secondary small">
                  <span className="d-inline-flex align-items-center gap-1">
                    <FiImage size={15} />
                    <span>Photo / Video</span>
                  </span>
                  <span className="d-inline-flex align-items-center gap-1">
                    <FiHash size={15} />
                    <span>Tags</span>
                  </span>
                </div>
                <span className="qonvo-create-btn btn-sm px-3 py-1 d-inline-flex align-items-center gap-1">
                  <FiSend size={13} />
                  <span>{currentUser?.isAuthenticated ? "Post" : "Sign In"}</span>
                </span>
              </div>
            </div>
          )}

          {/* Active Tag / Search Chips */}
          {(selectedTag || searchQuery.trim()) && (
            <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
              {selectedTag && (
                <span className="tag-pill active">
                  <FiHash size={12} />
                  <span>{selectedTag}</span>
                  <button
                    type="button"
                    className="btn btn-link btn-sm p-0 ms-1 text-reset d-inline-flex"
                    aria-label={`Remove ${selectedTag} filter`}
                    onClick={() => dispatch(postActions.clearSelectedTag())}
                  >
                    <FiX size={13} />
                  </button>
                </span>
              )}
              {searchQuery.trim() && (
                <span className="tag-pill active">
                  <span>&ldquo;{searchQuery.trim()}&rdquo;</span>
                  <button
                    type="button"
                    className="btn btn-link btn-sm p-0 ms-1 text-reset d-inline-flex"
                    aria-label="Clear search"
                    onClick={() => dispatch(postActions.setSearchQuery(""))}
                  >
                    <FiX size={13} />
                  </button>
                </span>
              )}
              <span className="small text-secondary ms-auto">
                {filteredPosts.length}{" "}
                {filteredPosts.length === 1 ? "post" : "posts"}
              </span>
            </div>
          )}

          {filteredPosts.length === 0 ? (
            <WelcomeMessage
              hasFilters={hasFilters}
              onClearFilters={clearAllFilters}
            />
          ) : (
            <>
              {filteredPosts.map((post, idx) => (
                <Post key={post.id} post={post} tintIndex={idx} />
              ))}
              {hasMore && (
                <div className="text-center my-4">
                  <button
                    type="button"
                    className="btn btn-outline-secondary rounded-pill px-4"
                    disabled={loadingMore}
                    onClick={() => dispatch(fetchPosts({ cursor: nextCursor }))}
                  >
                    {loadingMore ? "Loading more..." : "Load More"}
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {/* Right Discovery Rail */}
        <aside className="col-xl-4 d-none d-xl-flex flex-column gap-3 position-sticky" style={{ top: 82 }}>
          {/* Trending Topics */}
          {trendingTags.length > 0 && (
            <div className="surface-card p-3 p-md-4 animate-fade-up">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h6 className="fw-bold mb-0">Trending on Qonvo</h6>
                <FiTrendingUp size={15} className="text-secondary" />
              </div>
              <div className="d-flex flex-column gap-2">
                {trendingTags.map(({ tag, count }) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => {
                      dispatch(postActions.setSelectedTag(tag));
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="d-flex align-items-center justify-content-between p-2 rounded-3 border-0 text-start w-100"
                    style={{
                      background:
                        selectedTag === tag
                          ? "var(--app-accent-soft)"
                          : "var(--app-surface-muted)",
                      color: "var(--app-text)",
                    }}
                  >
                    <span className="fw-semibold small d-inline-flex align-items-center gap-1">
                      <FiHash size={13} style={{ color: "var(--app-accent)" }} />
                      {tag}
                    </span>
                    <span className="small text-secondary">
                      {count} {count === 1 ? "post" : "posts"}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Suggested Creators */}
          {suggestedCreators.length > 0 && (
            <div className="surface-card p-3 p-md-4 animate-fade-up">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h6 className="fw-bold mb-0">Suggestions</h6>
                <span className="small text-secondary">Creators</span>
              </div>
              <div className="d-flex flex-column gap-3">
                {suggestedCreators.map((creator) => {
                  const initials = (creator.name || creator.username || "U")
                    .split(" ")
                    .map((n) => n[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase();
                  return (
                    <div
                      key={creator.username}
                      className="d-flex align-items-center justify-content-between gap-2"
                    >
                      <Link
                        to={`/profile/${creator.username}`}
                        className="d-flex align-items-center gap-2 text-decoration-none text-body min-w-0"
                      >
                        {creator.avatarUrl ? (
                          <img
                            src={creator.avatarUrl}
                            alt={creator.name}
                            className="rounded-circle object-fit-cover flex-shrink-0"
                            style={{ width: 38, height: 38 }}
                          />
                        ) : (
                          <span className="avatar-circle avatar-circle-sm">
                            {initials}
                          </span>
                        )}
                        <div className="min-w-0">
                          <div className="fw-semibold small text-truncate">
                            {creator.name || creator.username}
                          </div>
                          <div
                            className="text-secondary text-truncate"
                            style={{ fontSize: "0.74rem" }}
                          >
                            @{creator.username}
                          </div>
                        </div>
                      </Link>
                      <Link
                        to={`/profile/${creator.username}`}
                        className="btn btn-accent btn-sm rounded-pill px-3 flex-shrink-0"
                      >
                        View
                      </Link>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Recommended Communities */}
          <div className="surface-card p-3 p-md-4 animate-fade-up">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h6 className="fw-bold mb-0">Recommendations</h6>
              <Link
                to="/communities"
                className="small text-decoration-none text-secondary"
              >
                See all
              </Link>
            </div>
            {communities.length === 0 ? (
              <Link
                to="/communities"
                className="rec-tile rec-tile-0 text-decoration-none"
              >
                <FiCompass size={22} />
                <span>Explore Communities</span>
              </Link>
            ) : (
              <div className="row g-2">
                {communities.map((c, idx) => (
                  <div key={c.id} className="col-6">
                    <Link
                      to={`/communities/${c.slug}`}
                      className={`rec-tile rec-tile-${idx % 4} h-100`}
                    >
                      {c.avatarUrl ? (
                        <img
                          src={c.avatarUrl}
                          alt={c.name}
                          className="rounded-circle object-fit-cover"
                          style={{ width: 36, height: 36 }}
                        />
                      ) : (
                        <FiUsers size={20} />
                      )}
                      <span className="text-truncate w-100 text-center">
                        {c.name}
                      </span>
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
};

export default PostList;
