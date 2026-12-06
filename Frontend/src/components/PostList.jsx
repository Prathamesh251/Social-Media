import { useEffect, useMemo } from "react";
import { useSelector, useDispatch } from "react-redux";
import { FiHash, FiX, FiRefreshCw } from "react-icons/fi";
import Post from "./Post";
import WelcomeMessage from "./WelcomeMessage";
import LoadingSpinner from "./LoadingSpinner";
import { fetchPosts, postActions } from "../store/PostSlice";

const PostList = () => {
  const dispatch = useDispatch();
  const {
    posts,
    hasFetched,
    fetching,
    error,
    searchQuery,
    selectedTag,
    sortBy,
    feedFilter,
  } = useSelector((state) => state.posts);
  const currentUser = useSelector((state) => state.auth.user);

  useEffect(() => {
    if (!hasFetched && !fetching) {
      dispatch(fetchPosts());
    }
  }, [dispatch, hasFetched, fetching]);

  const filteredPosts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const list = posts.filter((post) => {
      if (feedFilter === "saved" && !post.bookmarked) return false;
      if (
        feedFilter === "mine" &&
        String(post.userId) !== String(currentUser?.id)
      ) {
        return false;
      }

      if (selectedTag && !(post.tags || []).includes(selectedTag)) {
        return false;
      }

      if (query) {
        const inTitle = post.title?.toLowerCase().includes(query);
        const inBody = post.body?.toLowerCase().includes(query);
        const inTags = (post.tags || []).some((t) =>
          t.toLowerCase().includes(query)
        );
        if (!inTitle && !inBody && !inTags) return false;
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
  }, [posts, feedFilter, selectedTag, searchQuery, sortBy, currentUser?.id]);

  const hasFilters =
    Boolean(searchQuery.trim()) ||
    Boolean(selectedTag) ||
    feedFilter !== "all";

  const clearAllFilters = () => {
    dispatch(postActions.setSearchQuery(""));
    dispatch(postActions.clearSelectedTag());
    dispatch(postActions.setFeedFilter("all"));
  };

  if (fetching && !hasFetched) {
    return <LoadingSpinner />;
  }

  if (error && posts.length === 0) {
    return (
      <div className="surface-card p-4 text-center my-3">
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
      {/* Feed Filter & Sort Bar */}
      <div className="surface-card p-3 mb-3 d-flex flex-wrap align-items-center justify-content-between gap-2">
        <div className="btn-group btn-group-sm" role="group" aria-label="Feed filter">
          <button
            type="button"
            className={`btn ${
              feedFilter === "all" ? "btn-accent" : "btn-outline-secondary"
            }`}
            onClick={() => dispatch(postActions.setFeedFilter("all"))}
          >
            All Posts
          </button>
          <button
            type="button"
            className={`btn ${
              feedFilter === "saved" ? "btn-accent" : "btn-outline-secondary"
            }`}
            onClick={() => dispatch(postActions.setFeedFilter("saved"))}
          >
            Saved
          </button>
          <button
            type="button"
            className={`btn ${
              feedFilter === "mine" ? "btn-accent" : "btn-outline-secondary"
            }`}
            onClick={() => dispatch(postActions.setFeedFilter("mine"))}
          >
            My Posts
          </button>
        </div>

        <div className="d-flex align-items-center gap-2">
          <label htmlFor="feed-sort" className="small text-secondary mb-0">
            Sort:
          </label>
          <select
            id="feed-sort"
            className="form-select form-select-sm"
            style={{ width: "auto" }}
            value={sortBy}
            onChange={(e) => dispatch(postActions.setSortBy(e.target.value))}
          >
            <option value="latest">Latest</option>
            <option value="likes">Most Liked</option>
            <option value="views">Most Viewed</option>
          </select>
        </div>
      </div>

      {/* Active Tag / Search Banner */}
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
              <span>Search: &ldquo;{searchQuery.trim()}&rdquo;</span>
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
            {filteredPosts.length} {filteredPosts.length === 1 ? "post" : "posts"}
          </span>
        </div>
      )}

      {filteredPosts.length === 0 ? (
        <WelcomeMessage
          hasFilters={hasFilters}
          onClearFilters={clearAllFilters}
        />
      ) : (
        filteredPosts.map((post) => <Post key={post.id} post={post} />)
      )}
    </section>
  );
};

export default PostList;
