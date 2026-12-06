import { useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { FiEdit3, FiCheck, FiLogIn } from "react-icons/fi";
import { authActions } from "../store/AuthSlice";
import { uiActions } from "../store/uiSlice";
import Post from "./Post";
import WelcomeMessage from "./WelcomeMessage";

const Profile = () => {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const posts = useSelector((state) => state.posts.posts);

  const [editing, setEditing] = useState(false);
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

  return (
    <div>
      {/* Profile Header Card */}
      <div className="surface-card p-4 mb-4">
        <div className="d-flex flex-wrap align-items-start justify-content-between gap-3">
          <div className="d-flex align-items-center gap-3">
            <span className="avatar-circle avatar-circle-lg">{initials}</span>
            <div>
              <h1 className="h4 fw-bold mb-0">{user?.name || "Guest Explorer"}</h1>
              <div className="text-secondary small mb-2">
                @{user?.username || "guest"}
              </div>
              {!editing && (
                <p className="mb-0 small text-secondary" style={{ maxWidth: "460px" }}>
                  {user?.bio}
                </p>
              )}
            </div>
          </div>

          <div className="d-flex gap-2">
            {!user?.isAuthenticated && (
              <button
                type="button"
                className="btn btn-accent btn-sm rounded-pill px-3 d-inline-flex align-items-center gap-1"
                onClick={() => dispatch(uiActions.openAuthModal("login"))}
              >
                <FiLogIn size={14} />
                <span>Sign In</span>
              </button>
            )}
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm rounded-pill px-3 d-inline-flex align-items-center gap-1"
              onClick={() => {
                setName(user?.name || "");
                setBio(user?.bio || "");
                setEditing((prev) => !prev);
              }}
            >
              <FiEdit3 size={14} />
              <span>{editing ? "Cancel" : "Edit Profile"}</span>
            </button>
          </div>
        </div>

        {editing && (
          <form onSubmit={handleSaveProfile} className="mt-3 pt-3 border-top" style={{ borderColor: "var(--app-border)" }}>
            <div className="mb-2">
              <label htmlFor="profile-name" className="form-label small fw-medium">
                Display Name
              </label>
              <input
                id="profile-name"
                type="text"
                className="form-control form-control-sm"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="mb-3">
              <label htmlFor="profile-bio" className="form-label small fw-medium">
                Bio
              </label>
              <textarea
                id="profile-bio"
                rows={2}
                className="form-control form-control-sm"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
              />
            </div>
            <button
              type="submit"
              className="btn btn-accent btn-sm rounded-pill px-3 d-inline-flex align-items-center gap-1"
            >
              <FiCheck size={14} />
              <span>Save Profile</span>
            </button>
          </form>
        )}

        {/* Stats */}
        <div
          className="d-flex gap-4 mt-4 pt-3 border-top"
          style={{ borderColor: "var(--app-border)" }}
        >
          <div>
            <div className="fw-bold h5 mb-0">{myPosts.length}</div>
            <div className="text-secondary small">Posts</div>
          </div>
          <div>
            <div className="fw-bold h5 mb-0">{totalLikes}</div>
            <div className="text-secondary small">Likes received</div>
          </div>
          <div>
            <div className="fw-bold h5 mb-0">{savedPosts.length}</div>
            <div className="text-secondary small">Saved</div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="d-flex gap-2 mb-3">
        <button
          type="button"
          className={`btn btn-sm rounded-pill px-3 ${
            tab === "mine" ? "btn-accent" : "btn-outline-secondary"
          }`}
          onClick={() => setTab("mine")}
        >
          My Posts ({myPosts.length})
        </button>
        <button
          type="button"
          className={`btn btn-sm rounded-pill px-3 ${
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
