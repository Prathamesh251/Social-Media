import { useEffect, useMemo, useState } from "react";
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
} from "react-icons/fi";
import { updateUserProfile } from "../store/AuthSlice";
import { uiActions } from "../store/uiSlice";
import { USERS_API_URL } from "../config/env";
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
  const [tab, setTab] = useState("mine"); // mine | saved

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

  const userPosts = useMemo(() => {
    if (!displayedUserId) return [];
    return posts.filter((p) => String(p.userId) === String(displayedUserId));
  }, [posts, displayedUserId]);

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

        {/* Center Avatar + Real Stats Row */}
        <div className="row align-items-center text-center g-3 mb-4">
          <div className="col-4">
            <div className="h4 fw-bold mb-0 text-white">
              {displayedUser?.followersCount ?? 0}
            </div>
            <div className="small" style={{ color: "#a1a1aa" }}>
              followers
            </div>
          </div>
          <div className="col-4 d-flex justify-content-center">
            <span className="avatar-circle avatar-circle-lg">{initials}</span>
          </div>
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

          {/* Stats / Role Pills */}
          <div className="d-flex flex-wrap justify-content-center gap-2 mb-4">
            <span
              className="badge rounded-pill fw-normal px-3 py-2"
              style={{
                backgroundColor: "rgba(255,255,255,0.09)",
                color: "#e4e4e7",
                border: "1px solid rgba(255,255,255,0.12)",
              }}
            >
              {displayedUser?.followingCount ?? 0} following
            </span>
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
      <div className="d-flex gap-2 mb-3">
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
          <button
            type="button"
            className={`btn btn-sm rounded-pill px-4 ${
              tab === "saved" ? "btn-accent" : "btn-outline-secondary"
            }`}
            onClick={() => setTab("saved")}
          >
            Saved ({savedPosts.length})
          </button>
        )}
      </div>

      {displayedPosts.length === 0 ? (
        <WelcomeMessage hasFilters={false} />
      ) : (
        displayedPosts.map((post) => <Post key={post.id} post={post} />)
      )}
    </div>
  );
};

export default Profile;
