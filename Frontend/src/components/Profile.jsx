import { useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useParams } from "react-router-dom";
import {
  FiEdit3,
  FiCheck,
  FiLogIn,
  FiStar,
  FiMail,
  FiHash,
  FiArrowRight,
  FiTrash2,
  FiMessageSquare,
  FiHeart,
} from "react-icons/fi";
import { authActions, updateUserProfile } from "../store/AuthSlice";
import { deleteComment } from "../store/PostSlice";
import { uiActions } from "../store/uiSlice";
import {
  USERS_API_URL,
  NOTIFICATIONS_API_URL,
  UPLOAD_API_URL,
  POSTS_API_URL,
} from "../config/env";
import Post from "./Post";
import WelcomeMessage from "./WelcomeMessage";
import LoadingSpinner from "./LoadingSpinner";

const Profile = () => {
  const { username: routeUsername } = useParams();
  const dispatch = useDispatch();
  const currentUser = useSelector((state) => state.auth.user);
  const posts = useSelector((state) => state.posts.posts);

  const isOwnProfile =
    !routeUsername ||
    (currentUser?.isAuthenticated &&
      routeUsername.toLowerCase() === currentUser.username?.toLowerCase());

  const [profileData, setProfileData] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [tab, setTab] = useState("mine"); // mine | saved | activity

  const [activity, setActivity] = useState({
    comments: [],
    likedPosts: [],
    notifications: [],
  });
  const [loadingActivity, setLoadingActivity] = useState(false);

  const [listModal, setListModal] = useState({
    open: false,
    type: "followers", // followers | following
    users: [],
    loading: false,
  });
  const listDialogRef = useRef(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [pendingAvatarUrl, setPendingAvatarUrl] = useState(null);
  const [avatarZoom, setAvatarZoom] = useState(1);
  const [savingAvatar, setSavingAvatar] = useState(false);
  const [avatarLightboxOpen, setAvatarLightboxOpen] = useState(false);
  const [profilePosts, setProfilePosts] = useState(null);

  const targetUsername = routeUsername || currentUser?.username;

  useEffect(() => {
    if (!targetUsername) return;
    let cancelled = false;

    const loadProfile = async () => {
      setLoadingProfile(true);
      try {
        const res = await fetch(`${USERS_API_URL}/${targetUsername}`, {
          credentials: "include",
        });
        if (res.ok) {
          const data = await res.json();
          if (!cancelled) {
            setProfileData(data.user);
          }
        }
      } catch {
        // fallback to Redux currentUser if own profile
      } finally {
        if (!cancelled) setLoadingProfile(false);
      }
    };

    loadProfile();
    return () => {
      cancelled = true;
    };
  }, [targetUsername, currentUser?.id]);

  useEffect(() => {
    if (!isOwnProfile || tab !== "activity") return;
    let cancelled = false;

    const loadActivity = async () => {
      setLoadingActivity(true);
      try {
        const [actRes, notifRes] = await Promise.all([
          fetch(`${USERS_API_URL}/me/activity`, { credentials: "include" }),
          fetch(NOTIFICATIONS_API_URL, { credentials: "include" }),
        ]);
        const data = actRes.ok ? await actRes.json() : {};
        const notifData = notifRes.ok ? await notifRes.json() : {};
        if (!cancelled) {
          setActivity({
            comments: data.comments || [],
            likedPosts: data.likedPosts || [],
            notifications: notifData.notifications || [],
          });
        }
      } catch {
        // ignore network error
      } finally {
        if (!cancelled) setLoadingActivity(false);
      }
    };

    loadActivity();
    return () => {
      cancelled = true;
    };
  }, [isOwnProfile, tab]);

  useEffect(() => {
    const dialog = listDialogRef.current;
    if (!dialog) return;
    if (listModal.open && !dialog.open) {
      dialog.showModal();
    } else if (!listModal.open && dialog.open) {
      dialog.close();
    }
  }, [listModal.open]);

  const displayedUser = isOwnProfile
    ? {
        ...currentUser,
        followersCount:
          profileData?.followersCount ?? currentUser?.followersCount ?? 0,
        followingCount:
          profileData?.followingCount ?? currentUser?.followingCount ?? 0,
      }
    : profileData;

  const displayedUserId = displayedUser?.id;

  useEffect(() => {
    if (!displayedUserId) {
      setProfilePosts(null);
      return;
    }
    let cancelled = false;
    fetch(`${POSTS_API_URL}?userId=${displayedUserId}&limit=50`, {
      credentials: "include",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.posts) {
          setProfilePosts(data.posts);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [displayedUserId]);

  const userPosts = useMemo(() => {
    if (profilePosts) return profilePosts;
    if (!displayedUserId) return [];
    return posts.filter((p) => String(p.userId) === String(displayedUserId));
  }, [profilePosts, posts, displayedUserId]);

  const savedPosts = useMemo(
    () => posts.filter((p) => p.bookmarked),
    [posts]
  );

  const totalLikes = useMemo(
    () => userPosts.reduce((sum, p) => sum + (p.reactions?.likes || 0), 0),
    [userPosts]
  );

  if (!isOwnProfile && loadingProfile && !profileData) {
    return <LoadingSpinner />;
  }

  if (!isOwnProfile && !loadingProfile && !profileData) {
    return (
      <div className="surface-card p-5 text-center my-3">
        <h2 className="h4 fw-bold mb-2">User not found</h2>
        <p className="text-secondary mb-4">
          We couldn&apos;t find a profile for @{routeUsername}.
        </p>
        <Link to="/" className="btn btn-accent rounded-pill px-4">
          Back to Feed
        </Link>
      </div>
    );
  }

  const initials = (displayedUser?.name || "User")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const openConnectionsModal = async (type) => {
    if (!displayedUser?.username) return;
    setListModal({ open: true, type, users: [], loading: true });
    try {
      const res = await fetch(
        `${USERS_API_URL}/${displayedUser.username}/${type}`,
        { credentials: "include" }
      );
      const data = await res.json().catch(() => ({}));
      setListModal({
        open: true,
        type,
        users: data[type] || [],
        loading: false,
      });
    } catch {
      setListModal((prev) => ({ ...prev, loading: false }));
    }
  };

  const closeConnectionsModal = () => {
    setListModal((prev) => ({ ...prev, open: false }));
  };

  const handleAvatarChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const MAX_AVATAR_BYTES = 3 * 1024 * 1024; // 3 MB
    if (!file.type.startsWith("image/")) {
      dispatch(
        uiActions.addToast({
          message: "Profile picture must be an image file.",
          type: "error",
        })
      );
      event.target.value = "";
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      dispatch(
        uiActions.addToast({
          message: "Profile picture must be 3 MB or smaller.",
          type: "error",
        })
      );
      event.target.value = "";
      return;
    }

    setUploadingAvatar(true);
    try {
      const formData = new FormData();
      formData.append("image", file);
      const uploadRes = await fetch(`${UPLOAD_API_URL}/avatar`, {
        method: "POST",
        credentials: "include",
        body: formData,
      });
      const uploadData = await uploadRes.json();
      if (!uploadRes.ok) {
        throw new Error(uploadData.message || "Avatar upload failed");
      }
      setPendingAvatarUrl(uploadData.url);
      setAvatarZoom(1);
    } catch (err) {
      dispatch(
        uiActions.addToast({
          message: err.message || "Could not upload profile picture",
          type: "error",
        })
      );
    } finally {
      setUploadingAvatar(false);
      event.target.value = "";
    }
  };

  const handleSaveAvatar = async () => {
    if (!pendingAvatarUrl) return;
    setSavingAvatar(true);
    try {
      const updateRes = await fetch(`${USERS_API_URL}/me`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ avatarUrl: pendingAvatarUrl }),
      });
      if (!updateRes.ok) {
        throw new Error("Failed to save profile picture");
      }
      setProfileData((prev) =>
        prev ? { ...prev, avatarUrl: pendingAvatarUrl } : prev
      );
      dispatch(authActions.updateProfile({ avatarUrl: pendingAvatarUrl }));
      setPendingAvatarUrl(null);
      dispatch(
        uiActions.addToast({
          message: "Profile picture updated!",
          type: "success",
        })
      );
    } catch (err) {
      dispatch(
        uiActions.addToast({
          message: err.message || "Could not save profile picture",
          type: "error",
        })
      );
    } finally {
      setSavingAvatar(false);
    }
  };

  const handleDeleteActivityComment = async (postId, commentId) => {
    try {
      await dispatch(deleteComment({ postId, commentId })).unwrap();
      setActivity((prev) => ({
        ...prev,
        comments: prev.comments.filter(
          (c) => String(c.id) !== String(commentId)
        ),
      }));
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

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      const updated = await dispatch(
        updateUserProfile({
          name: name.trim() || currentUser.name,
          bio: bio.trim(),
        })
      ).unwrap();
      setProfileData((prev) => (prev ? { ...prev, ...updated } : updated));
      setEditing(false);
      dispatch(
        uiActions.addToast({
          message: "Profile updated!",
          type: "success",
        })
      );
    } catch (err) {
      dispatch(
        uiActions.addToast({
          message: typeof err === "string" ? err : "Failed to update profile.",
          type: "danger",
        })
      );
    }
  };

  const handleFollowToggle = async () => {
    if (!currentUser?.isAuthenticated) {
      dispatch(uiActions.openAuthModal("login"));
      dispatch(
        uiActions.addToast({
          message: "Please sign in to follow creators.",
          type: "danger",
        })
      );
      return;
    }
    if (!displayedUser?.id || followLoading) return;

    setFollowLoading(true);
    const isCurrentlyFollowing = Boolean(displayedUser.isFollowing);
    try {
      const res = await fetch(`${USERS_API_URL}/${displayedUser.id}/follow`, {
        method: isCurrentlyFollowing ? "DELETE" : "POST",
        credentials: "include",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || "Could not update follow status");
      }

      setProfileData((prev) => ({
        ...prev,
        isFollowing: data.following,
        followersCount: data.followersCount,
      }));
      dispatch(
        uiActions.addToast({
          message: data.following
            ? `Following @${displayedUser.username}!`
            : `Unfollowed @${displayedUser.username}.`,
          type: "success",
        })
      );
    } catch (err) {
      dispatch(
        uiActions.addToast({
          message: err.message || "Follow action failed.",
          type: "danger",
        })
      );
    } finally {
      setFollowLoading(false);
    }
  };

  const displayedPosts =
    isOwnProfile && tab === "saved" ? savedPosts : userPosts;
  const recentCreations = userPosts.slice(0, 6);

  return (
    <div>
      {/* Editorial Monochrome Bento Profile Card */}
      <div className="bento-dark-card p-4 p-md-5 mb-4">
        {/* Top Bar: Handle + Edit Profile Pill */}
        <div className="d-flex align-items-center justify-content-between mb-4">
          <span className="small fw-medium" style={{ color: "#a1a1aa" }}>
            @{displayedUser?.username || "guest"}
          </span>

          <div className="d-flex gap-2">
            {!currentUser?.isAuthenticated && (
              <button
                type="button"
                className="btn btn-iridescent btn-sm rounded-pill px-3 d-inline-flex align-items-center gap-1"
                onClick={() => dispatch(uiActions.openAuthModal("login"))}
              >
                <FiLogIn size={13} />
                <span>Sign In</span>
              </button>
            )}
            {isOwnProfile && (
              <button
                type="button"
                className="btn btn-light btn-sm rounded-pill px-3 fw-semibold d-inline-flex align-items-center gap-1"
                onClick={() => {
                  setName(displayedUser?.name || "");
                  setBio(displayedUser?.bio || "");
                  setEditing((prev) => !prev);
                }}
              >
                <FiEdit3 size={13} />
                <span>{editing ? "Close" : "Edit Profile"}</span>
              </button>
            )}
          </div>
        </div>

        {/* Center Avatar + Clickable Followers & Likes Row */}
        <div className="row align-items-center text-center g-3 mb-4">
          <div className="col-4">
            <button
              type="button"
              className="btn btn-link text-decoration-none p-0 text-white"
              onClick={() => openConnectionsModal("followers")}
              title="View followers"
            >
              <div className="h4 fw-bold mb-0">
                {displayedUser?.followersCount ?? 0}
              </div>
              <div className="small" style={{ color: "#a1a1aa" }}>
                followers
              </div>
            </button>
          </div>
          <div className="col-4 d-flex justify-content-center">
            <div className="position-relative d-inline-block">
              {profileData?.avatarUrl ? (
                <img
                  src={profileData.avatarUrl}
                  alt={profileData?.name || profileData?.username || "Profile"}
                  className="rounded-circle border border-2 border-white object-fit-cover"
                  style={{ width: 80, height: 80, cursor: "pointer" }}
                  onClick={() => setAvatarLightboxOpen(true)}
                  title="Click to view profile picture"
                />
              ) : (
                <span className="avatar-circle avatar-circle-lg">
                  {initials}
                </span>
              )}
              {isOwnProfile && (
                <>
                  <input
                    id="avatar-upload"
                    type="file"
                    accept="image/*"
                    className="d-none"
                    onChange={handleAvatarChange}
                    disabled={uploadingAvatar}
                  />
                  <label
                    htmlFor="avatar-upload"
                    className="btn btn-sm btn-light rounded-circle position-absolute bottom-0 end-0 shadow-sm d-flex align-items-center justify-content-center"
                    style={{
                      width: 28,
                      height: 28,
                      cursor: uploadingAvatar ? "wait" : "pointer",
                      fontSize: "0.75rem",
                    }}
                    title="Change profile picture"
                  >
                    📷
                  </label>
                </>
              )}
            </div>
          </div>

          {pendingAvatarUrl && (
            <div className="col-12 mt-3">
              <div className="p-3 rounded-3 bg-dark border border-secondary d-flex flex-column align-items-center gap-3">
                <div className="small text-light fw-semibold">
                  Profile Picture Preview
                </div>
                <div
                  className="rounded-circle border border-2 border-white overflow-hidden"
                  style={{ width: 96, height: 96 }}
                >
                  <img
                    src={pendingAvatarUrl}
                    alt="Avatar preview"
                    className="w-100 h-100 object-fit-cover"
                    style={{
                      transform: `scale(${avatarZoom})`,
                      transition: "transform 0.1s ease-out",
                    }}
                  />
                </div>
                <div className="d-flex align-items-center gap-2 w-100" style={{ maxWidth: 240 }}>
                  <span className="small text-secondary">Zoom</span>
                  <input
                    type="range"
                    min="1"
                    max="3"
                    step="0.05"
                    value={avatarZoom}
                    onChange={(e) => setAvatarZoom(Number(e.target.value))}
                    className="form-range mb-0"
                  />
                  <span className="small text-light" style={{ minWidth: 34 }}>
                    {avatarZoom.toFixed(1)}x
                  </span>
                </div>
                <div className="d-flex gap-2">
                  <button
                    type="button"
                    className="btn btn-sm btn-primary rounded-pill px-3"
                    onClick={handleSaveAvatar}
                    disabled={savingAvatar}
                  >
                    {savingAvatar ? "Saving..." : "Save"}
                  </button>
                  <label
                    htmlFor="avatar-upload"
                    className="btn btn-sm btn-outline-light rounded-pill px-3 mb-0"
                    style={{ cursor: "pointer" }}
                  >
                    Upload another
                  </label>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary rounded-pill px-3"
                    onClick={() => setPendingAvatarUrl(null)}
                    disabled={savingAvatar}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}
          <div className="col-4">
            <div className="h4 fw-bold mb-0 text-white">{totalLikes}</div>
            <div className="small" style={{ color: "#a1a1aa" }}>
              likes
            </div>
          </div>
        </div>

        {/* Name + Verified Badge + Bio */}
        <div className="text-center mb-4">
          <div className="d-inline-flex align-items-center gap-2 mb-1">
            <h1
              className="h3 fw-bold mb-0 text-white"
              style={{ letterSpacing: "-0.02em" }}
            >
              {displayedUser?.name || "Pulse Creator"}
            </h1>
            <span
              className="d-inline-flex align-items-center justify-content-center rounded-circle bg-white text-dark"
              style={{ width: "18px", height: "18px" }}
              title="Verified"
            >
              <FiCheck size={11} />
            </span>
          </div>
          {!editing && (
            <p
              className="small mx-auto mb-3"
              style={{ color: "#a1a1aa", maxWidth: "440px" }}
            >
              {displayedUser?.bio || "No bio yet."}
            </p>
          )}

          {/* Stats / Following Pill */}
          <div className="d-flex flex-wrap justify-content-center gap-2 mb-4">
            <button
              type="button"
              className="badge rounded-pill fw-normal px-3 py-2 btn"
              style={{
                backgroundColor: "rgba(255,255,255,0.09)",
                color: "#e4e4e7",
                border: "1px solid rgba(255,255,255,0.12)",
              }}
              onClick={() => openConnectionsModal("following")}
              title="View following"
            >
              {displayedUser?.followingCount ?? 0} following
            </button>
            <span
              className="badge rounded-pill fw-normal px-3 py-2"
              style={{
                backgroundColor: "rgba(255,255,255,0.09)",
                color: "#e4e4e7",
                border: "1px solid rgba(255,255,255,0.12)",
              }}
            >
              <FiHash size={10} className="me-1" />
              {userPosts.length} {userPosts.length === 1 ? "post" : "posts"}
            </span>
          </div>

          {/* Actions: Follow (for others) or New Post (for self) */}
          <div className="d-flex justify-content-center gap-2">
            {!isOwnProfile && (
              <button
                type="button"
                disabled={followLoading}
                className={`btn rounded-pill px-4 py-2 d-inline-flex align-items-center gap-2 ${
                  displayedUser?.isFollowing
                    ? "btn-iridescent"
                    : "btn-outline-light"
                }`}
                onClick={handleFollowToggle}
              >
                <FiStar size={15} />
                <span>
                  {displayedUser?.isFollowing ? "Following" : "Follow"}
                </span>
              </button>
            )}
            {isOwnProfile && (
              <Link
                to="/create-post"
                className="btn btn-outline-light rounded-pill px-4 py-2 d-inline-flex align-items-center gap-2"
              >
                <FiMail size={15} />
                <span>New Post</span>
              </Link>
            )}
          </div>
        </div>

        {/* Inline Edit Form */}
        {isOwnProfile && editing && (
          <form
            onSubmit={handleSaveProfile}
            className="p-3 rounded-4 mb-4"
            style={{
              backgroundColor: "rgba(255, 255, 255, 0.06)",
              border: "1px solid rgba(255, 255, 255, 0.12)",
            }}
          >
            <div className="mb-2">
              <label
                htmlFor="profile-name"
                className="form-label small text-light"
              >
                Display Name
              </label>
              <input
                id="profile-name"
                type="text"
                className="form-control form-control-sm bg-dark text-white border-secondary"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="mb-3">
              <label
                htmlFor="profile-bio"
                className="form-label small text-light"
              >
                Bio
              </label>
              <textarea
                id="profile-bio"
                rows={2}
                className="form-control form-control-sm bg-dark text-white border-secondary"
                maxLength={300}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
              />
            </div>
            <button
              type="submit"
              className="btn btn-light btn-sm rounded-pill px-4 fw-semibold d-inline-flex align-items-center gap-1"
            >
              <FiCheck size={14} />
              <span>Save</span>
            </button>
          </form>
        )}

        {/* Horizontal Bento Creations Strip */}
        {recentCreations.length > 0 && (
          <div
            className="pt-3 border-top"
            style={{ borderColor: "rgba(255,255,255,0.1)" }}
          >
            <div className="d-flex align-items-center justify-content-between mb-2">
              <span className="small fw-semibold" style={{ color: "#a1a1aa" }}>
                Recent Creations ({userPosts.length} posts
                {isOwnProfile ? ` · ${savedPosts.length} saved` : ""})
              </span>
            </div>
            <div className="bento-strip">
              {recentCreations.map((item) => (
                <Link
                  key={item.id}
                  to={`/posts/${item.id}`}
                  className="bento-tile"
                >
                  <span
                    className="small fw-semibold text-truncate"
                    style={{ maxWidth: "100px" }}
                  >
                    {item.title}
                  </span>
                  <span
                    className="d-flex align-items-center justify-content-between"
                    style={{ fontSize: "0.72rem", color: "#a1a1aa" }}
                  >
                    <span>♥ {item.reactions?.likes ?? 0}</span>
                    <FiArrowRight size={12} />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Monochrome Tabs */}
      <div className="d-flex flex-wrap gap-2 mb-3">
        <button
          type="button"
          className={`btn btn-sm rounded-pill px-4 ${
            tab === "mine" ? "btn-accent" : "btn-outline-secondary"
          }`}
          onClick={() => setTab("mine")}
        >
          {isOwnProfile ? "My Posts" : "Posts"} ({userPosts.length})
        </button>
        {isOwnProfile && (
          <>
            <button
              type="button"
              className={`btn btn-sm rounded-pill px-4 ${
                tab === "saved" ? "btn-accent" : "btn-outline-secondary"
              }`}
              onClick={() => setTab("saved")}
            >
              Saved ({savedPosts.length})
            </button>
            <button
              type="button"
              className={`btn btn-sm rounded-pill px-4 ${
                tab === "activity" ? "btn-accent" : "btn-outline-secondary"
              }`}
              onClick={() => setTab("activity")}
            >
              Activity &amp; Comments
            </button>
          </>
        )}
      </div>

      {/* Tab Content */}
      {isOwnProfile && tab === "activity" ? (
        loadingActivity ? (
          <LoadingSpinner />
        ) : (
          <div className="d-flex flex-column gap-4">
            <section className="surface-card p-4">
              <h2 className="h6 fw-bold mb-3 d-flex align-items-center gap-2">
                <span>Notifications ({activity.notifications.length})</span>
              </h2>
              {activity.notifications.length === 0 ? (
                <p className="text-secondary small mb-0">
                  No notifications yet.
                </p>
              ) : (
                <div className="d-flex flex-column gap-2">
                  {activity.notifications.map((n) => {
                    const actor =
                      n.sender?.name || n.sender?.username || "Someone";
                    const postLabel = n.post?.title
                      ? `"${n.post.title}"`
                      : "your post";
                    const badgeClass =
                      n.type === "COMMENT"
                        ? "bg-primary-subtle text-primary"
                        : n.type === "LIKE"
                          ? "bg-danger-subtle text-danger"
                          : "bg-success-subtle text-success";
                    const msg =
                      n.type === "COMMENT"
                        ? n.comment?.body
                          ? `${actor} commented: "${n.comment.body}" on ${postLabel}`
                          : `${actor} commented on ${postLabel}`
                        : n.type === "LIKE"
                          ? `${actor} liked ${postLabel}`
                          : n.type === "FOLLOW"
                            ? `${actor} started following you`
                            : `${actor} interacted with ${postLabel}`;
                    return (
                      <div
                        key={n.id}
                        className="p-3 rounded-3 border d-flex justify-content-between align-items-center gap-3"
                        style={{
                          backgroundColor: !n.isRead
                            ? "var(--app-surface-muted)"
                            : "transparent",
                        }}
                      >
                        <div className="small">
                          <div className="d-flex align-items-center gap-2 mb-1">
                            <span
                              className={`badge rounded-pill ${badgeClass}`}
                              style={{ fontSize: "0.7rem" }}
                            >
                              {n.type}
                            </span>
                            {!n.isRead && (
                              <span
                                className="badge rounded-pill bg-primary"
                                style={{ fontSize: "0.65rem" }}
                              >
                                New
                              </span>
                            )}
                          </div>
                          <div className={!n.isRead ? "fw-semibold" : ""}>
                            {msg}
                          </div>
                          <div
                            className="text-secondary mt-1"
                            style={{ fontSize: "0.75rem" }}
                          >
                            {new Date(n.createdAt).toLocaleString()}
                          </div>
                        </div>
                        {n.postId && (
                          <Link
                            to={`/posts/${n.postId}`}
                            state={{
                              highlight: n.type,
                              senderId: n.sender?.id,
                              commentId: n.commentId,
                            }}
                            className="btn btn-sm btn-outline-secondary rounded-pill px-3 flex-shrink-0"
                          >
                            View
                          </Link>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="surface-card p-4">
              <h2 className="h6 fw-bold mb-3 d-flex align-items-center gap-2">
                <FiMessageSquare size={16} />
                <span>My Comments ({activity.comments.length})</span>
              </h2>
              {activity.comments.length === 0 ? (
                <p className="text-secondary small mb-0">
                  You haven&apos;t commented on any posts yet.
                </p>
              ) : (
                <div className="d-flex flex-column gap-2">
                  {activity.comments.map((c) => (
                    <div
                      key={c.id}
                      className="p-3 rounded-3 d-flex align-items-start justify-content-between gap-2"
                      style={{ backgroundColor: "var(--app-surface-muted)" }}
                    >
                      <div>
                        <Link
                          to={`/posts/${c.postId}`}
                          className="small fw-semibold text-decoration-none d-block mb-1"
                        >
                          On: {c.postTitle}
                        </Link>
                        <p className="mb-0 small">{c.body}</p>
                      </div>
                      <button
                        type="button"
                        className="btn btn-sm btn-link text-danger p-1"
                        title="Delete comment"
                        aria-label="Delete comment"
                        onClick={() =>
                          handleDeleteActivityComment(c.postId, c.id)
                        }
                      >
                        <FiTrash2 size={15} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="surface-card p-4">
              <h2 className="h6 fw-bold mb-3 d-flex align-items-center gap-2">
                <FiHeart size={16} />
                <span>Liked Posts ({activity.likedPosts.length})</span>
              </h2>
              {activity.likedPosts.length === 0 ? (
                <p className="text-secondary small mb-0">
                  You haven&apos;t liked any posts yet.
                </p>
              ) : (
                <div className="d-flex flex-column gap-2">
                  {activity.likedPosts.map((p) => (
                    <Link
                      key={p.id}
                      to={`/posts/${p.id}`}
                      className="p-3 rounded-3 text-decoration-none d-flex align-items-center justify-content-between"
                      style={{
                        backgroundColor: "var(--app-surface-muted)",
                        color: "inherit",
                      }}
                    >
                      <span className="small fw-semibold">{p.title}</span>
                      <FiArrowRight size={14} className="text-secondary" />
                    </Link>
                  ))}
                </div>
              )}
            </section>
          </div>
        )
      ) : displayedPosts.length === 0 ? (
        isOwnProfile ? (
          <WelcomeMessage hasFilters={false} />
        ) : (
          <div className="surface-card p-5 text-center my-3">
            <h2 className="h5 fw-bold mb-1">No posts yet</h2>
            <p className="text-secondary small mb-0">
              @{displayedUser?.username} hasn&apos;t shared any posts yet.
            </p>
          </div>
        )
      ) : (
        displayedPosts.map((post) => <Post key={post.id} post={post} />)
      )}

      {/* Followers / Following Modal */}
      <dialog
        ref={listDialogRef}
        className="app-dialog"
        aria-labelledby="connections-dialog-title"
        onClose={closeConnectionsModal}
        {...{ closedby: "any" }}
      >
        <div className="p-4">
          <div className="d-flex align-items-center justify-content-between mb-3">
            <h2 id="connections-dialog-title" className="h5 mb-0 fw-bold">
              {listModal.type === "followers" ? "Followers" : "Following"}
            </h2>
            <button
              type="button"
              className="btn-close"
              aria-label="Close"
              onClick={closeConnectionsModal}
            />
          </div>

          {listModal.loading ? (
            <p className="text-secondary small mb-0">Loading...</p>
          ) : listModal.users.length === 0 ? (
            <p className="text-secondary small mb-0">
              {listModal.type === "followers"
                ? "No followers yet."
                : "Not following anyone yet."}
            </p>
          ) : (
            <div className="d-flex flex-column gap-2">
              {listModal.users.map((u) => {
                const uInitials = (u.name || u.username || "U")
                  .split(" ")
                  .map((w) => w[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase();
                return (
                  <Link
                    key={u.id}
                    to={`/profile/${u.username}`}
                    onClick={closeConnectionsModal}
                    className="p-2 rounded-3 text-decoration-none d-flex align-items-center justify-content-between"
                    style={{
                      backgroundColor: "var(--app-surface-muted)",
                      color: "inherit",
                    }}
                  >
                    <div className="d-flex align-items-center gap-2">
                      <span className="avatar-circle avatar-circle-sm">
                        {uInitials}
                      </span>
                      <div>
                        <div className="small fw-semibold">{u.name}</div>
                        <div
                          className="text-secondary"
                          style={{ fontSize: "0.75rem" }}
                        >
                          @{u.username}
                        </div>
                      </div>
                    </div>
                    <FiArrowRight size={14} className="text-secondary" />
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </dialog>

      {avatarLightboxOpen && profileData?.avatarUrl && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
          style={{ backgroundColor: "rgba(0,0,0,0.85)", zIndex: 1090 }}
          onClick={() => setAvatarLightboxOpen(false)}
        >
          <div
            className="position-relative p-2"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="btn btn-light btn-sm rounded-circle position-absolute top-0 end-0 m-2"
              aria-label="Close"
              onClick={() => setAvatarLightboxOpen(false)}
            >
              ×
            </button>
            <img
              src={profileData.avatarUrl}
              alt={profileData?.name || profileData?.username || "Profile"}
              className="rounded-3 shadow-lg"
              style={{ maxWidth: "90vw", maxHeight: "85vh", objectFit: "contain" }}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;
