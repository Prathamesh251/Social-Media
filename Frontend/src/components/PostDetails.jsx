import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  useLoaderData,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";
import MediaCarousel from "./MediaCarousel.jsx";
import {
  FiArrowLeft,
  FiHeart,
  FiThumbsDown,
  FiBookmark,
  FiShare2,
  FiEdit2,
  FiTrash2,
  FiEye,
  FiSend,
  FiHash,
} from "react-icons/fi";
import {
  addComment,
  deleteComment,
  deletePost,
  postActions,
  reactToPost,
  syncPostStats,
  toggleBookmarkPost,
} from "../store/PostSlice";
import { uiActions } from "../store/uiSlice";
import ConfirmDialog from "./ConfirmDialog";
import LikesModal from "./LikesModal";

const PostDetails = () => {
  const { postId } = useParams();
  const location = useLocation();
  const [highlightedCommentId, setHighlightedCommentId] = useState(null);
  const loaderPost = useLoaderData();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const storePost = useSelector((state) =>
    state.posts.posts.find((p) => String(p.id) === String(postId))
  );
  const currentUser = useSelector((state) => state.auth.user);

  const post = storePost || loaderPost;
  const [commentText, setCommentText] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [likesOpen, setLikesOpen] = useState(false);

  const hasStorePost = Boolean(storePost);
  const isAuthenticated = Boolean(currentUser?.isAuthenticated);

  useEffect(() => {
    if (hasStorePost && isAuthenticated) {
      dispatch(postActions.incrementViews(postId));
      dispatch(
        syncPostStats({
          id: postId,
          updates: { views: (storePost.views || 0) + 1 },
        })
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch, postId, hasStorePost, isAuthenticated]);

  if (!post) {
    return (
      <div className="surface-card p-5 text-center my-3">
        <h2 className="h4 fw-bold mb-2">Post not found</h2>
        <p className="text-secondary mb-4">
          This post may have been deleted or does not exist.
        </p>
        <button
          type="button"
          className="btn btn-accent rounded-pill px-4"
          onClick={() => navigate("/")}
        >
          Back to Feed
        </button>
      </div>
    );
  }

  const handleAddComment = async (e) => {
    e.preventDefault();
    const trimmed = commentText.trim();
    if (!trimmed) return;

    try {
      await dispatch(
        addComment({
          postId: post.id,
          body: trimmed,
          user: currentUser,
        })
      ).unwrap();
      setCommentText("");
      dispatch(
        uiActions.addToast({
          message: "Comment posted!",
          type: "success",
        })
      );
    } catch {
      dispatch(
        uiActions.addToast({
          message: "Failed to post comment.",
          type: "danger",
        })
      );
    }
  };

  const handleDelete = async () => {
    setConfirmOpen(false);
    await dispatch(deletePost(post.id));
    dispatch(
      uiActions.addToast({
        message: "Post deleted.",
        type: "success",
      })
    );
    navigate("/");
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      dispatch(
        uiActions.addToast({
          message: "Link copied to clipboard!",
          type: "success",
        })
      );
    } catch {
      dispatch(
        uiActions.addToast({
          message: "Copy failed — use the browser URL bar.",
          type: "danger",
        })
      );
    }
  };

  const requireLoginPrompt = () => {
    dispatch(uiActions.openAuthModal("login"));
    dispatch(
      uiActions.addToast({
        message: "Please sign in to like, save, or comment on posts.",
        type: "danger",
      })
    );
  };

  const handleToggleLike = async () => {
    if (!isAuthenticated) {
      requireLoginPrompt();
      return;
    }
    try {
      await dispatch(reactToPost({ id: post.id, type: "LIKE" })).unwrap();
    } catch {
      dispatch(
        uiActions.addToast({
          message: "Could not update reaction.",
          type: "danger",
        })
      );
    }
  };

  const handleToggleDislike = async () => {
    if (!isAuthenticated) {
      requireLoginPrompt();
      return;
    }
    try {
      await dispatch(reactToPost({ id: post.id, type: "DISLIKE" })).unwrap();
    } catch {
      dispatch(
        uiActions.addToast({
          message: "Could not update reaction.",
          type: "danger",
        })
      );
    }
  };

  const handleToggleBookmark = async () => {
    if (!isAuthenticated) {
      requireLoginPrompt();
      return;
    }
    try {
      const result = await dispatch(toggleBookmarkPost(post.id)).unwrap();
      dispatch(
        uiActions.addToast({
          message: result.bookmarked
            ? "Saved to collection."
            : "Removed from saved.",
          type: "success",
        })
      );
    } catch {
      dispatch(
        uiActions.addToast({
          message: "Could not update bookmark.",
          type: "danger",
        })
      );
    }
  };

  const handleDeleteComment = async (commentId) => {
    try {
      await dispatch(
        deleteComment({ postId: post.id, commentId })
      ).unwrap();
      dispatch(
        uiActions.addToast({
          message: "Comment deleted.",
          type: "success",
        })
      );
    } catch {
      dispatch(
        uiActions.addToast({
          message: "Could not delete comment.",
          type: "danger",
        })
      );
    }
  };

  const isOwnPost =
    currentUser?.isAuthenticated &&
    String(post.userId) === String(currentUser.id);
  const authorName = isOwnPost
    ? currentUser.name
    : post.author?.name || `Creator #${post.userId || 1}`;
  const authorHandle = isOwnPost
    ? `@${currentUser.username}`
    : post.author?.username
      ? `@${post.author.username}`
      : `@user${post.userId || 1}`;
  const authorInitials = authorName
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const comments = post.comments || [];

  useEffect(() => {
    const hl = location.state?.highlight;
    const senderId = location.state?.senderId;
    const commentId = location.state?.commentId;
    if (hl !== "COMMENT" || !comments.length) return;

    const matching = commentId
      ? comments.find((c) => Number(c.id) === Number(commentId))
      : [...comments]
          .reverse()
          .find((c) => String(c.user?.id ?? c.userId) === String(senderId));
    if (!matching) return;

    setHighlightedCommentId(matching.id);
    setTimeout(() => {
      document
        .getElementById(`comment-${matching.id}`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 50);

    const timer = setTimeout(() => setHighlightedCommentId(null), 3000);
    return () => clearTimeout(timer);
  }, [location.state, comments]);
  const tags = (post.tags || []).filter(Boolean);

  return (
    <div style={{ maxWidth: 780, margin: "0 auto" }}>
      <button
        type="button"
        className="btn btn-link text-decoration-none px-0 mb-3 d-inline-flex align-items-center gap-2 text-secondary"
        onClick={() => navigate(-1)}
      >
        <FiArrowLeft size={16} />
        <span>Back</span>
      </button>

      <article className="surface-card p-4 mb-4">
        <div className="d-flex align-items-start justify-content-between gap-2 mb-3">
          <div className="d-flex align-items-center gap-2">
            <span className="avatar-circle">{authorInitials}</span>
            <div>
              <div className="fw-semibold">{authorName}</div>
              <div className="text-secondary small">{authorHandle}</div>
            </div>
          </div>

          {isOwnPost && (
            <div className="d-flex align-items-center gap-1">
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary rounded-pill px-3 d-inline-flex align-items-center gap-1"
                onClick={() => navigate(`/edit-post/${post.id}`)}
              >
                <FiEdit2 size={14} />
                <span>Edit</span>
              </button>
              <button
                type="button"
                className="btn btn-sm btn-outline-danger rounded-pill px-3 d-inline-flex align-items-center gap-1"
                onClick={() => setConfirmOpen(true)}
              >
                <FiTrash2 size={14} />
                <span>Delete</span>
              </button>
            </div>
          )}
        </div>

        <h1 className="h3 fw-bold mb-3">{post.title}</h1>
        <p className="fs-6 mb-4" style={{ lineHeight: 1.7 }}>
          {post.body}
        </p>
        {(() => {
          const mediaList =
            post.mediaUrls?.length > 0
              ? post.mediaUrls
              : post.imageUrl
                ? [post.imageUrl]
                : [];
          if (mediaList.length === 0) return null;
          return (
            <div className="mb-4">
              <MediaCarousel
                mediaList={mediaList}
                title={post.title}
                maxHeight={480}
              />
            </div>
          );
        })()}

        {tags.length > 0 && (
          <div className="d-flex flex-wrap gap-2 mb-4">
            {tags.map((tag) => (
              <button
                key={tag}
                type="button"
                className="tag-pill"
                onClick={() => {
                  dispatch(postActions.setSelectedTag(tag));
                  navigate("/");
                }}
              >
                <FiHash size={12} />
                <span>{tag}</span>
              </button>
            ))}
          </div>
        )}

        <div
          className="d-flex align-items-center justify-content-between flex-wrap gap-2 pt-3 border-top"
          style={{ borderColor: "var(--app-border)" }}
        >
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <button
              type="button"
              className={`action-btn ${post.likedByMe ? "liked" : ""}`}
              onClick={handleToggleLike}
            >
              <FiHeart size={16} />
              <span>{post.reactions?.likes ?? 0}</span>
            </button>
            {(post.reactions?.likes ?? 0) > 0 && (
              <button
                type="button"
                className="btn btn-link btn-sm text-secondary text-decoration-none px-1"
                onClick={() => setLikesOpen(true)}
                title="View who liked this post"
              >
                Liked by
              </button>
            )}
            <button
              type="button"
              className={`action-btn ${post.dislikedByMe ? "disliked" : ""}`}
              onClick={handleToggleDislike}
            >
              <FiThumbsDown size={15} />
              <span>{post.reactions?.dislikes ?? 0}</span>
            </button>
            <span className="action-btn" style={{ cursor: "default" }}>
              <FiEye size={15} />
              <span>{post.views ?? 0} views</span>
            </span>
          </div>

          <div className="d-flex align-items-center gap-2">
            <button
              type="button"
              className={`action-btn ${post.bookmarked ? "bookmarked" : ""}`}
              onClick={handleToggleBookmark}
            >
              <FiBookmark size={16} />
              <span>{post.bookmarked ? "Saved" : "Save"}</span>
            </button>
            <button type="button" className="action-btn" onClick={handleShare}>
              <FiShare2 size={16} />
              <span>Share</span>
            </button>
          </div>
        </div>
      </article>

      {/* Comments Section */}
      <section id="comments" className="surface-card p-4" aria-label="Comments">
        <h2 className="h5 fw-bold mb-3">
          Comments ({comments.length})
        </h2>

        {isAuthenticated ? (
          <form onSubmit={handleAddComment} className="mb-4">
            <label htmlFor="new-comment" className="visually-hidden">
              Write a comment
            </label>
            <div className="d-flex gap-2">
              <input
                id="new-comment"
                type="text"
                className="form-control"
                placeholder="Write a thoughtful comment..."
                required
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
              />
              <button
                type="submit"
                className="btn btn-accent d-inline-flex align-items-center gap-1 px-3"
              >
                <FiSend size={15} />
                <span className="d-none d-sm-inline">Post</span>
              </button>
            </div>
          </form>
        ) : (
          <div
            className="p-3 rounded-3 mb-4 d-flex align-items-center justify-content-between flex-wrap gap-2"
            style={{ backgroundColor: "var(--app-surface-muted)" }}
          >
            <span className="small text-secondary">
              Sign in to like, save, or join the discussion.
            </span>
            <button
              type="button"
              className="btn btn-accent btn-sm rounded-pill px-3"
              onClick={() => dispatch(uiActions.openAuthModal("login"))}
            >
              Log in
            </button>
          </div>
        )}

        {comments.length === 0 ? (
          <p className="text-secondary small mb-0">
            No comments yet. Start the conversation!
          </p>
        ) : (
          <div className="d-flex flex-column gap-3">
            {comments.map((comment) => {
              const name =
                comment.user?.fullName || comment.user?.username || "User";
              const initials = name
                .split(" ")
                .map((n) => n[0])
                .join("")
                .slice(0, 2)
                .toUpperCase();
              const isOwnComment =
                isAuthenticated &&
                String(comment.user?.id) === String(currentUser?.id);
              return (
                <div
                  key={comment.id}
                  id={`comment-${comment.id}`}
                  className={`p-3 rounded-3 ${
                    highlightedCommentId === comment.id
                      ? "border border-2 border-primary shadow"
                      : ""
                  }`}
                  style={{
                    backgroundColor:
                      highlightedCommentId === comment.id
                        ? "rgba(13, 110, 253, 0.12)"
                        : "var(--app-surface-muted)",
                    transition: "background-color 0.3s ease",
                  }}
                >
                  <div className="d-flex align-items-center justify-content-between gap-2 mb-1">
                    <div className="d-flex align-items-center gap-2">
                      <span className="avatar-circle avatar-circle-sm">
                        {initials}
                      </span>
                      <span className="fw-semibold small">{name}</span>
                      <span
                        className="text-secondary"
                        style={{ fontSize: "0.75rem" }}
                      >
                        @{comment.user?.username || "user"}
                      </span>
                    </div>
                    {isOwnComment && (
                      <button
                        type="button"
                        className="btn btn-sm btn-link text-danger p-1"
                        title="Delete comment"
                        aria-label="Delete comment"
                        onClick={() => handleDeleteComment(comment.id)}
                      >
                        <FiTrash2 size={14} />
                      </button>
                    )}
                  </div>
                  <p className="mb-0 small" style={{ lineHeight: 1.5 }}>
                    {comment.body}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={confirmOpen}
        title="Delete this post?"
        message={`"${post.title}" will be permanently removed.`}
        confirmLabel="Delete Post"
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />

      <LikesModal
        postId={post.id}
        open={likesOpen}
        onClose={() => setLikesOpen(false)}
      />
    </div>
  );
};

export default PostDetails;
