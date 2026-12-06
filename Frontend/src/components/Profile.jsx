import { useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import {
  FiEdit3,
  FiCheck,
  FiLogIn,
  FiStar,
  FiMail,
  FiHash,
  FiArrowRight,
} from "react-icons/fi";
import { authActions } from "../store/AuthSlice";
import { uiActions } from "../store/uiSlice";
import Post from "./Post";
import WelcomeMessage from "./WelcomeMessage";

const Profile = () => {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const posts = useSelector((state) => state.posts.posts);

  const [editing, setEditing] = useState(false);
  const [following, setFollowing] = useState(false);
  const [name, setName] = useState(user?.name || "");
  const [bio, setBio] = useState(user?.bio || "");
  const [tab, setTab] = useState("mine"); // mine | saved

  const myPosts = useMemo(
    () => posts.filter((p) => String(p.userId) === String(user?.id)),
    [posts, user?.id]
  );

  const savedPosts = useMemo(
    () => posts.filter((p) => p.bookmarked),
    [posts]
  );

  const totalLikes = useMemo(
    () => myPosts.reduce((sum, p) => sum + (p.reactions?.likes || 0), 0),
    [myPosts]
  );

  const initials = (user?.name || "Guest")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const handleSaveProfile = (e) => {
    e.preventDefault();
    dispatch(
      authActions.updateProfile({
        name: name.trim() || user.name,
        bio: bio.trim(),
      })
    );
    setEditing(false);
    dispatch(
      uiActions.addToast({
        message: "Profile updated!",
        type: "success",
      })
    );
  };

  const displayedPosts = tab === "mine" ? myPosts : savedPosts;
  const recentCreations = (myPosts.length > 0 ? myPosts : posts).slice(0, 6);

  return (
    <div>
      {/* Editorial Monochrome Bento Profile Card (inspired by reference images) */}
      <div className="bento-dark-card p-4 p-md-5 mb-4">
        {/* Top Bar: Handle + Edit Profile Pill */}
        <div className="d-flex align-items-center justify-content-between mb-4">
          <span className="small fw-medium" style={{ color: "#a1a1aa" }}>
            @{user?.username || "guest"}
          </span>

          <div className="d-flex gap-2">
            {!user?.isAuthenticated && (
              <button
                type="button"
                className="btn btn-iridescent btn-sm rounded-pill px-3 d-inline-flex align-items-center gap-1"
                onClick={() => dispatch(uiActions.openAuthModal("login"))}
              >
                <FiLogIn size={13} />
                <span>Sign In</span>
              </button>
            )}
            <button
              type="button"
              className="btn btn-light btn-sm rounded-pill px-3 fw-semibold d-inline-flex align-items-center gap-1"
              onClick={() => {
                setName(user?.name || "");
                setBio(user?.bio || "");
                setEditing((prev) => !prev);
              }}
            >
              <FiEdit3 size={13} />
              <span>{editing ? "Close" : "Edit Profile"}</span>
            </button>
          </div>
        </div>

        {/* Center Avatar + Stats Row (like image 1) */}
        <div className="row align-items-center text-center g-3 mb-4">
          <div className="col-4">
            <div className="h4 fw-bold mb-0 text-white">
              {following ? "34.9K" : "34.8K"}
            </div>
            <div className="small" style={{ color: "#a1a1aa" }}>
              followers
            </div>
          </div>
          <div className="col-4 d-flex justify-content-center">
            <span className="avatar-circle avatar-circle-lg">{initials}</span>
          </div>
          <div className="col-4">
            <div className="h4 fw-bold mb-0 text-white">{totalLikes + 245}</div>
            <div className="small" style={{ color: "#a1a1aa" }}>
              likes
            </div>
          </div>
        </div>

        {/* Name + Verified Badge + Bio */}
        <div className="text-center mb-4">
          <div className="d-inline-flex align-items-center gap-2 mb-1">
            <h1 className="h3 fw-bold mb-0 text-white" style={{ letterSpacing: "-0.02em" }}>
              {user?.name || "Guest Explorer"}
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
              {user?.bio}
            </p>
          )}

          {/* Interest / Role Pills */}
          <div className="d-flex flex-wrap justify-content-center gap-2 mb-4">
            {["creator", "designer", "react", "minimal"].map((chip) => (
              <span
                key={chip}
                className="badge rounded-pill fw-normal px-3 py-2"
                style={{
                  backgroundColor: "rgba(255,255,255,0.09)",
                  color: "#e4e4e7",
                  border: "1px solid rgba(255,255,255,0.12)",
                }}
              >
                <FiHash size={10} className="me-1" />
                {chip}
              </span>
            ))}
          </div>

          {/* Dual Pill Actions: Follow + Messages */}
          <div className="d-flex justify-content-center gap-2">
            <button
              type="button"
              className={`btn rounded-pill px-4 py-2 d-inline-flex align-items-center gap-2 ${
                following ? "btn-iridescent" : "btn-outline-light"
              }`}
              onClick={() => {
                setFollowing((prev) => !prev);
                dispatch(
                  uiActions.addToast({
                    message: following
                      ? "Unfollowed creator."
                      : "Following creator!",
                    type: "success",
                  })
                );
              }}
            >
              <FiStar size={15} />
              <span>{following ? "Following" : "Follow"}</span>
            </button>
            <Link
              to="/create-post"
              className="btn btn-outline-light rounded-pill px-4 py-2 d-inline-flex align-items-center gap-2"
            >
              <FiMail size={15} />
              <span>New Post</span>
            </Link>
          </div>
        </div>

        {/* Inline Edit Form */}
        {editing && (
          <form
            onSubmit={handleSaveProfile}
            className="p-3 rounded-4 mb-4"
            style={{
              backgroundColor: "rgba(255, 255, 255, 0.06)",
              border: "1px solid rgba(255, 255, 255, 0.12)",
            }}
          >
            <div className="mb-2">
              <label htmlFor="profile-name" className="form-label small text-light">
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
              <label htmlFor="profile-bio" className="form-label small text-light">
                Bio
              </label>
              <textarea
                id="profile-bio"
                rows={2}
                className="form-control form-control-sm bg-dark text-white border-secondary"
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

        {/* Horizontal Bento Creations Strip (inspired by image 2) */}
        {recentCreations.length > 0 && (
          <div className="pt-3 border-top" style={{ borderColor: "rgba(255,255,255,0.1)" }}>
            <div className="d-flex align-items-center justify-content-between mb-2">
              <span className="small fw-semibold" style={{ color: "#a1a1aa" }}>
                Recent Creations ({myPosts.length} yours · {savedPosts.length} saved)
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
          My Posts ({myPosts.length})
        </button>
        <button
          type="button"
          className={`btn btn-sm rounded-pill px-4 ${
            tab === "saved" ? "btn-accent" : "btn-outline-secondary"
          }`}
          onClick={() => setTab("saved")}
        >
          Saved ({savedPosts.length})
        </button>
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
