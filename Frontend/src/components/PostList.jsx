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
} from "react-icons/fi";
import Post from "./Post";
import WelcomeMessage from "./WelcomeMessage";
import LoadingSpinner from "./LoadingSpinner";
import { fetchPosts, postActions } from "../store/PostSlice";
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
  }, [posts, isSavedRoute, selectedTag, searchQuery, sortBy]);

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
    Boolean(searchQuery.trim()) || Boolean(selectedTag) || isSavedRoute;

  const clearAllFilters = () => {
    dispatch(postActions.setSearchQuery(""));
    dispatch(postActions.clearSelectedTag());
    dispatch(postActions.setFeedFilter("all"));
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
        {/* Main Full-Width Feed Column */}
        <div className="col-12 col-xl-8">
          {/* Feed Header & Inline Sort Pills (Inspired by Image 1) */}
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3 px-1">
            <h4 className="fw-bold mb-0" style={{ letterSpacing: "-0.02em" }}>
              {isSavedRoute ? "Saved Posts" : "Feeds"}
            </h4>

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

          {/* Quick Composer Bar (Inspired by Image 1) */}
          {!isSavedRoute && currentUser?.isAuthenticated && (
            <div
              role="button"
              tabIndex={0}
              onClick={() => navigate("/create-post")}
              onKeyDown={(e) => {
                if (e.key === "Enter") navigate("/create-post");
              }}
              className="surface-card p-3 mb-4 animate-fade-up"
              style={{ cursor: "pointer" }}
            >
              <div className="d-flex align-items-center gap-3 pb-3 border-bottom" style={{ borderColor: "var(--app-border)" }}>
                {currentUser.avatarUrl ? (
                  <img
                    src={currentUser.avatarUrl}
                    alt={currentUser.name}
                    className="rounded-circle object-fit-cover flex-shrink-0"
                    style={{ width: 40, height: 40 }}
                  />
                ) : (
                  <span className="avatar-circle avatar-circle-sm flex-shrink-0">
                    {(currentUser.name || currentUser.username || "U")
                      .slice(0, 2)
                      .toUpperCase()}
                  </span>
                )}
                <span className="text-secondary small">
                  Share something with the community...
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
                <span className="btn btn-accent btn-sm rounded-pill px-3 d-inline-flex align-items-center gap-1">
                  <FiSend size={13} />
                  <span>Post</span>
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

        {/* Right Discovery Panel (Inspired by Image 1) */}
        <aside className="col-xl-4 d-none d-xl-flex flex-column gap-3 position-sticky" style={{ top: 82 }}>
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
