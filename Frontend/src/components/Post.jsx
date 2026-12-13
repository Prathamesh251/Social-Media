import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import MediaCarousel from "./MediaCarousel.jsx";
import {
  FiHeart,
  FiThumbsDown,
  FiMessageSquare,
  FiBookmark,
  FiShare2,
  FiTrash2,
  FiEdit2,
  FiEye,
  FiHash,
  FiCheck,
  FiFlag,
  FiUsers,
} from "react-icons/fi";
import { REPORTS_API_URL } from "../config/env.js";
import {
  deletePost,
  postActions,
  reactToPost,
  toggleBookmarkPost,
} from "../store/PostSlice";
import { uiActions } from "../store/uiSlice";
import ConfirmDialog from "./ConfirmDialog";
import LikesModal from "./LikesModal";

const formatRelativeTime = (isoString) => {
  if (!isoString) return "Recently";
  const diffMs = Date.now() - new Date(isoString).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  const days = Math.floor(hrs / 24);
  return `${days}d`;
};

const Post = ({ post, tintIndex = null, onPostUpdated, onPostDeleted }) => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [likesOpen, setLikesOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [submittingReport, setSubmittingReport] = useState(false);
  const selectedTag = useSelector((state) => state.posts.selectedTag);
  const currentUser = useSelector((state) => state.auth.user);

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
      : `@creator_${post.userId || 1}`;
  const initials = authorName
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const handleConfirmDelete = async () => {
    setConfirmOpen(false);
    try {
      await dispatch(deletePost(post.id)).unwrap();
      onPostDeleted?.(post.id);
      dispatch(
        uiActions.addToast({
          message: "Post deleted.",
          type: "success",
        })
      );
    } catch {
      dispatch(
        uiActions.addToast({
          message: "Could not delete post.",
          type: "danger",
        })
      );
    }
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/posts/${post.id}`;
    try {
      await navigator.clipboard.writeText(url);
      dispatch(
        uiActions.addToast({
          message: "Link copied!",
          type: "success",
        })
      );
    } catch {
      dispatch(
        uiActions.addToast({
          message: `Share: /posts/${post.id}`,
          type: "success",
        })
      );
    }
  };

  const tags = (post.tags || []).filter(Boolean);
  const likesCount = post.reactions?.likes ?? 0;
  const dislikesCount = post.reactions?.dislikes ?? 0;
  const commentsCount = post.comments?.length ?? 0;

  const isAuthenticated = Boolean(currentUser?.isAuthenticated);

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
      const updated = await dispatch(reactToPost({ id: post.id, type: "LIKE" })).unwrap();
      if (updated) onPostUpdated?.(updated);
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
      const updated = await dispatch(reactToPost({ id: post.id, type: "DISLIKE" })).unwrap();
      if (updated) onPostUpdated?.(updated);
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
      onPostUpdated?.({ ...post, bookmarked: result.bookmarked });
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

  return (
    <>
      <article
        className={`surface-card post-card animate-fade-up p-3 p-md-4 mb-3 ${
          tintIndex !== null ? `feed-card-tint-${tintIndex % 4}` : ""
        }`}
      >
        {/* Card Header: Author + Verified Badge + Actions */}
        <div className="d-flex align-items-start justify-content-between gap-2 mb-3">
          <div className="d-flex align-items-center gap-2">
            {post.author?.avatarUrl ? (
              <img
                src={post.author.avatarUrl}
                alt={authorName}
                className="rounded-circle object-fit-cover flex-shrink-0"
                style={{ width: 42, height: 42, border: "1.5px solid rgba(255,255,255,0.22)" }}
              />
            ) : (
              <span className="avatar-circle">{initials}</span>
            )}
            <div>
              <div className="d-flex align-items-center gap-1 flex-wrap">
                {post.author?.username ? (
                  <Link
                    to={`/profile/${post.author.username}`}
                    className="fw-bold text-decoration-none"
                    style={{ color: "inherit" }}
                  >
                    {authorName}
                  </Link>
                ) : (
                  <span className="fw-bold">{authorName}</span>
                )}
                <span
                  className="d-inline-flex align-items-center justify-content-center rounded-circle"
                  style={{
                    width: "16px",
                    height: "16px",
                    backgroundColor: "var(--app-pill-bg)",
                    color: "var(--app-pill-text)",
                  }}
                  title="Verified creator"
                >
                  <FiCheck size={10} />
                </span>
                <span className="text-secondary small ms-1">
                  {authorHandle} · {formatRelativeTime(post.createdAt)}
                </span>
                {post.community?.slug && (
                  <Link
                    to={`/communities/${post.community.slug}`}
                    className="badge rounded-pill bg-primary-subtle text-primary text-decoration-none ms-1 d-inline-flex align-items-center gap-1 px-2 py-1"
                    onClick={(e) => e.stopPropagation()}
                    title={`Posted in ${post.community.name || post.community.slug}`}
                  >
                    <FiUsers size={11} />
                    <span>
                      Posted in {post.community.name || post.community.slug}
                    </span>
                  </Link>
                )}
              </div>
            </div>
          </div>

          {isOwnPost && (
            <div className="d-flex align-items-center gap-1">
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary border-0 rounded-circle p-2"
                title="Edit post"
                aria-label="Edit post"
                onClick={() => navigate(`/edit-post/${post.id}`)}
              >
                <FiEdit2 size={14} />
              </button>
              <button
                type="button"
                className="btn btn-sm btn-outline-danger border-0 rounded-circle p-2"
                title="Delete post"
                aria-label="Delete post"
                onClick={() => setConfirmOpen(true)}
              >
                <FiTrash2 size={14} />
              </button>
            </div>
          )}
        </div>

        {/* Post Title & Body */}
        <Link
          to={`/posts/${post.id}`}
          className="text-decoration-none d-block mb-3"
          style={{ color: "inherit" }}
        >
          <h3 className="h5 fw-bold mb-2" style={{ letterSpacing: "-0.02em" }}>
            {post.title}
          </h3>
          <p className="mb-0 text-secondary" style={{ lineHeight: 1.65 }}>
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
              <div className="mt-3">
                <MediaCarousel
                  mediaList={mediaList}
                  title={post.title}
                  maxHeight={380}
                />
              </div>
            );
          })()}
        </Link>

        {/* Tags */}
        {tags.length > 0 && (
          <div className="d-flex flex-wrap gap-2 mb-3">
            {tags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => dispatch(postActions.setSelectedTag(tag))}
                className={`tag-pill ${selectedTag === tag ? "active" : ""}`}
              >
                <FiHash size={11} />
                <span>{tag}</span>
              </button>
            ))}
          </div>
        )}

        {/* Action Bar */}
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 pt-2">
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <button
              type="button"
              className={`action-btn ${post.likedByMe ? "liked" : ""}`}
              onClick={handleToggleLike}
              aria-pressed={Boolean(post.likedByMe)}
              aria-label={`Like post (${likesCount})`}
            >
              <FiHeart size={15} />
              <span>{likesCount}</span>
            </button>
            {likesCount > 0 && (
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
              aria-pressed={Boolean(post.dislikedByMe)}
              aria-label={`Dislike post (${dislikesCount})`}
            >
              <FiThumbsDown size={14} />
              <span>{dislikesCount}</span>
            </button>

            <Link
              to={`/posts/${post.id}`}
              className="action-btn text-decoration-none"
              aria-label="View comments and details"
            >
              <FiMessageSquare size={15} />
              <span>{commentsCount > 0 ? commentsCount : "Discuss"}</span>
            </Link>

            <span
              className="action-btn"
              style={{ cursor: "default" }}
              title="Views"
            >
              <FiEye size={14} />
              <span>{post.views ?? 0}</span>
            </span>

            {isAuthenticated && !isOwnPost && (
              <button
                type="button"
                className="action-btn"
                title="Report post"
                onClick={() => {
                  setReportReason("");
                  setReportOpen(true);
                }}
              >
                <FiFlag size={14} />
              </button>
            )}
          </div>

          <div className="d-flex align-items-center gap-2">
            <button
              type="button"
              className={`action-btn ${post.bookmarked ? "bookmarked" : ""}`}
              onClick={handleToggleBookmark}
              aria-pressed={Boolean(post.bookmarked)}
              aria-label={post.bookmarked ? "Remove bookmark" : "Bookmark post"}
              title={post.bookmarked ? "Saved" : "Save post"}
            >
              <FiBookmark size={15} />
            </button>

            <button
              type="button"
              className="action-btn"
              onClick={handleShare}
              aria-label="Share post link"
              title="Copy link"
            >
              <FiShare2 size={15} />
            </button>
          </div>
        </div>
      </article>

      <ConfirmDialog
        open={confirmOpen}
        title="Delete this post?"
        message={`"${post.title}" will be removed from your feed.`}
        confirmLabel="Delete Post"
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmOpen(false)}
      />

      <LikesModal
        postId={post.id}
        open={likesOpen}
        onClose={() => setLikesOpen(false)}
      />

      {reportOpen && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
          style={{ backgroundColor: "rgba(0,0,0,0.6)", zIndex: 1060 }}
          onClick={() => !submittingReport && setReportOpen(false)}
        >
          <div
            className="surface-card p-4 shadow-lg"
            style={{ width: "92%", maxWidth: 420 }}
            onClick={(e) => e.stopPropagation()}
          >
            <h6 className="fw-bold mb-1 d-flex align-items-center gap-2">
              <FiFlag size={16} className="text-danger" />
              <span>Report Post</span>
            </h6>
            <p className="text-secondary small mb-3">
              Help moderators understand what&apos;s wrong with this post.
            </p>
            <div className="d-flex flex-wrap gap-2 mb-3">
              {["Spam", "Harassment", "Inappropriate content", "Off-topic"].map(
                (preset) => (
                  <button
                    key={preset}
                    type="button"
                    className={`btn btn-sm rounded-pill px-3 ${
                      reportReason === preset
                        ? "btn-accent"
                        : "btn-outline-secondary"
                    }`}
                    onClick={() => setReportReason(preset)}
                  >
                    {preset}
                  </button>
                )
              )}
            </div>
            <textarea
              className="form-control mb-3"
              rows={3}
              placeholder="Write a reason (min 3 characters)..."
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
            />
            <div className="d-flex justify-content-end gap-2">
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary rounded-pill px-3"
                disabled={submittingReport}
                onClick={() => setReportOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-sm btn-danger rounded-pill px-3"
                disabled={submittingReport || reportReason.trim().length < 3}
                onClick={async () => {
                  setSubmittingReport(true);
                  try {
                    const res = await fetch(REPORTS_API_URL, {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      credentials: "include",
                      body: JSON.stringify({
                        postId: post.id,
                        reason: reportReason.trim(),
                      }),
                    });
                    if (!res.ok) throw new Error("Failed to submit report");
                    setReportOpen(false);
                    dispatch(
                      uiActions.addToast({
                        message: "Report submitted to moderators",
                        type: "success",
                      })
                    );
                  } catch {
                    dispatch(
                      uiActions.addToast({
                        message: "Could not submit report",
                        type: "error",
                      })
                    );
                  } finally {
                    setSubmittingReport(false);
                  }
                }}
              >
                {submittingReport ? "Submitting..." : "Submit Report"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Post;
