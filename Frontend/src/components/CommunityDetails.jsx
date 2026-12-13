import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useParams } from "react-router-dom";
import {
  FiUsers,
  FiShield,
  FiFlag,
  FiTrash2,
  FiPlus,
  FiEdit2,
  FiMessageSquare,
  FiHeart,
  FiAward,
  FiZap,
} from "react-icons/fi";
import {
  COMMUNITIES_API_URL,
  REPORTS_API_URL,
  UPLOAD_API_URL,
} from "../config/env.js";
import { uiActions } from "../store/uiSlice";
import Post from "./Post.jsx";
import ConfirmDialog from "./ConfirmDialog.jsx";

export default function CommunityDetails() {
  const { slug } = useParams();
  const dispatch = useDispatch();
  const { user: currentUser, isAuthenticated } = useSelector(
    (state) => state.auth
  );

  const [community, setCommunity] = useState(null);
  const [posts, setPosts] = useState([]);
  const [members, setMembers] = useState([]);
  const [reports, setReports] = useState([]);
  const [tab, setTab] = useState("posts"); // posts | members | reports
  const [loading, setLoading] = useState(true);
  const [editingCommunity, setEditingCommunity] = useState(false);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editAvatarUrl, setEditAvatarUrl] = useState("");
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [savingCommunity, setSavingCommunity] = useState(false);
  const [confirmState, setConfirmState] = useState({
    open: false,
    title: "",
    message: "",
    confirmLabel: "Confirm",
    onConfirm: null,
  });

  const askConfirm = ({ title, message, confirmLabel, onConfirm }) => {
    setConfirmState({
      open: true,
      title,
      message,
      confirmLabel,
      onConfirm,
    });
  };

  const isMod =
    community?.myRole === "ADMIN" || community?.myRole === "MODERATOR";
  const isAdmin = community?.myRole === "ADMIN";

  const loadData = async () => {
    setLoading(true);
    try {
      const [cRes, pRes, mRes] = await Promise.all([
        fetch(`${COMMUNITIES_API_URL}/${slug}`, { credentials: "include" }),
        fetch(`${COMMUNITIES_API_URL}/${slug}/posts`, {
          credentials: "include",
        }),
        fetch(`${COMMUNITIES_API_URL}/${slug}/members`, {
          credentials: "include",
        }),
      ]);
      const cData = cRes.ok ? await cRes.json() : null;
      const pData = pRes.ok ? await pRes.json() : null;
      const mData = mRes.ok ? await mRes.json() : null;

      if (cData?.community) setCommunity(cData.community);
      if (pData?.posts) setPosts(pData.posts);
      if (mData?.members) setMembers(mData.members);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [slug, isAuthenticated]);

  useEffect(() => {
    if (!isMod) {
      setReports([]);
      return;
    }
    fetch(`${REPORTS_API_URL}/community/${slug}`, { credentials: "include" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.reports) setReports(data.reports);
      })
      .catch(() => {});
  }, [isMod, slug, tab]);

  const pendingReportsCount = reports.filter(
    (r) => r.status === "PENDING"
  ).length;

  const toggleJoin = async () => {
    if (!isAuthenticated) {
      dispatch(uiActions.openAuthModal("login"));
      return;
    }
    const method = community.isMember ? "DELETE" : "POST";
    const action = community.isMember ? "leave" : "join";
    try {
      const res = await fetch(`${COMMUNITIES_API_URL}/${slug}/${action}`, {
        method,
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Action failed");
      setCommunity((prev) => ({
        ...prev,
        isMember: data.isMember,
        myRole: data.myRole,
        memberCount: data.memberCount,
      }));
    } catch (err) {
      dispatch(uiActions.addToast({ message: err.message, type: "error" }));
    }
  };

  const handlePin = async (postId) => {
    try {
      const res = await fetch(
        `${COMMUNITIES_API_URL}/${slug}/posts/${postId}/pin`,
        { method: "PATCH", credentials: "include" }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      setPosts((prev) =>
        prev
          .map((p) =>
            p.id === postId ? { ...p, isPinned: data.isPinned } : p
          )
          .sort((a, b) => Number(b.isPinned) - Number(a.isPinned))
      );
    } catch (err) {
      dispatch(uiActions.addToast({ message: err.message, type: "error" }));
    }
  };

  const handleModDeletePost = async (postId) => {
    try {
      const res = await fetch(
        `${COMMUNITIES_API_URL}/${slug}/posts/${postId}`,
        { method: "DELETE", credentials: "include" }
      );
      if (!res.ok) throw new Error("Failed to remove post");
      setPosts((prev) => prev.filter((p) => p.id !== postId));
      dispatch(
        uiActions.addToast({ message: "Post removed", type: "success" })
      );
    } catch (err) {
      dispatch(uiActions.addToast({ message: err.message, type: "error" }));
    }
  };

  const handleRoleChange = async (userId, role) => {
    try {
      const res = await fetch(
        `${COMMUNITIES_API_URL}/${slug}/members/${userId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ role }),
        }
      );
      if (!res.ok) throw new Error("Failed to update role");
      setMembers((prev) =>
        prev.map((m) => (m.user?.id === userId ? { ...m, role } : m))
      );
    } catch (err) {
      dispatch(uiActions.addToast({ message: err.message, type: "error" }));
    }
  };

  const handleRemoveMember = async (userId) => {
    try {
      const res = await fetch(
        `${COMMUNITIES_API_URL}/${slug}/members/${userId}`,
        { method: "DELETE", credentials: "include" }
      );
      if (!res.ok) throw new Error("Failed to remove member");
      setMembers((prev) => prev.filter((m) => m.user?.id !== userId));
    } catch (err) {
      dispatch(uiActions.addToast({ message: err.message, type: "error" }));
    }
  };

  const handleReportAction = async (reportId, status, action = "NONE") => {
    try {
      const res = await fetch(`${REPORTS_API_URL}/${reportId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ status, action }),
      });
      if (!res.ok) throw new Error("Failed to update report");
      setReports((prev) =>
        prev.map((r) => (r.id === reportId ? { ...r, status } : r))
      );
      if (action === "REMOVE_CONTENT") {
        loadData();
      }
    } catch (err) {
      dispatch(uiActions.addToast({ message: err.message, type: "error" }));
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const formData = new FormData();
      formData.append("image", file);
      const res = await fetch(`${UPLOAD_API_URL}/avatar`, {
        method: "POST",
        credentials: "include",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Avatar upload failed");
      setEditAvatarUrl(data.url);
    } catch (err) {
      dispatch(uiActions.addToast({ message: err.message, type: "error" }));
    } finally {
      setUploadingAvatar(false);
      e.target.value = "";
    }
  };

  const handleSaveCommunity = async (e) => {
    e.preventDefault();
    if (!editName.trim() || savingCommunity) return;
    setSavingCommunity(true);
    try {
      const res = await fetch(`${COMMUNITIES_API_URL}/${slug}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name: editName.trim(),
          description: editDescription.trim(),
          avatarUrl: editAvatarUrl || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to update community");
      setCommunity((prev) => ({
        ...prev,
        name: data.community.name,
        description: data.community.description,
        avatarUrl: data.community.avatarUrl,
      }));
      setEditingCommunity(false);
      dispatch(
        uiActions.addToast({ message: "Community updated!", type: "success" })
      );
    } catch (err) {
      dispatch(uiActions.addToast({ message: err.message, type: "error" }));
    } finally {
      setSavingCommunity(false);
    }
  };

  if (loading) {
    return (
      <div className="container py-5 text-center text-secondary small">
        Loading community...
      </div>
    );
  }

  if (!community) {
    return (
      <div className="container py-5 text-center text-secondary">
        Community not found.
      </div>
    );
  }

  const totalCommunityLikes = posts.reduce(
    (sum, p) => sum + (p.reactions?.likes || 0),
    0
  );

  return (
    <div className="animate-fade-up">
      <div className="row g-4 align-items-start">
        {/* Main Community Workspace */}
        <div className="col-12 col-xl-8">
          <div className="surface-card overflow-hidden mb-4">
            <div
              className="community-banner-strip"
              style={{
                height: 92,
                background:
                  "linear-gradient(135deg, rgba(255, 255, 255, 0.09) 0%, rgba(148, 163, 184, 0.04) 50%, rgba(255, 255, 255, 0.02) 100%)",
                borderBottom: "1px solid var(--app-border)",
              }}
            />
            <div className="p-3 p-md-4">
              <div className="d-flex justify-content-between align-items-start flex-wrap gap-3">
                <div className="d-flex align-items-start gap-3">
                  {community.avatarUrl ? (
                    <img
                      src={community.avatarUrl}
                      alt={community.name}
                      className="rounded-4 object-fit-cover flex-shrink-0 shadow"
                      style={{
                        width: 72,
                        height: 72,
                        marginTop: -44,
                        border: "3px solid var(--app-surface-solid)",
                      }}
                    />
                  ) : (
                    <div
                      className="avatar-circle avatar-circle-lg flex-shrink-0 shadow"
                      style={{
                        width: 72,
                        height: 72,
                        marginTop: -44,
                        border: "3px solid var(--app-surface-solid)",
                        borderRadius: 20,
                      }}
                    >
                      {community.name?.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <div className="d-flex align-items-center gap-2 flex-wrap">
                      <h4 className="fw-bold mb-0">{community.name}</h4>
                      {community.myRole && (
                        <span className="badge rounded-pill bg-primary-subtle text-primary">
                          {community.myRole}
                        </span>
                      )}
                    </div>
                    {community.description && (
                      <p className="small text-secondary mb-1 mt-1">
                        {community.description}
                      </p>
                    )}
                  </div>
                </div>

                <div className="d-flex gap-2">
                  {isAdmin && (
                    <button
                      type="button"
                      className="btn btn-outline-secondary btn-sm rounded-pill px-3 d-inline-flex align-items-center gap-1"
                      onClick={() => {
                        setEditName(community.name || "");
                        setEditDescription(community.description || "");
                        setEditAvatarUrl(community.avatarUrl || "");
                        setEditingCommunity((prev) => !prev);
                      }}
                    >
                      <FiEdit2 size={13} />
                      <span>Edit</span>
                    </button>
                  )}
                  {community.isMember && (
                    <Link
                      to={`/create-post?communityId=${community.id}`}
                      className="btn btn-accent btn-sm rounded-pill px-3 d-inline-flex align-items-center gap-1"
                    >
                      <FiPlus size={14} />
                      <span>New Post</span>
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (community.isMember) {
                        askConfirm({
                          title: `Leave ${community.name}?`,
                          message:
                            "You will no longer be able to post in this community until you rejoin.",
                          confirmLabel: "Leave Community",
                          onConfirm: toggleJoin,
                        });
                      } else {
                        toggleJoin();
                      }
                    }}
                    className={`btn btn-sm rounded-pill px-3 ${
                      community.isMember ? "btn-outline-danger" : "btn-accent"
                    }`}
                  >
                    {community.isMember ? "Leave" : "Join"}
                  </button>
                </div>
              </div>

              {editingCommunity && isAdmin && (
                <form
                  onSubmit={handleSaveCommunity}
                  className="mt-3 pt-3 border-top d-flex flex-column gap-3"
                >
                  <div className="d-flex align-items-center gap-3">
                    {editAvatarUrl ? (
                      <img
                        src={editAvatarUrl}
                        alt="Community avatar"
                        className="rounded-circle object-fit-cover"
                        style={{ width: 48, height: 48 }}
                      />
                    ) : (
                      <div className="avatar-circle">
                        {editName?.slice(0, 2).toUpperCase() || "C"}
                      </div>
                    )}
                    <div>
                      <label
                        htmlFor="community-avatar-input"
                        className="btn btn-sm btn-outline-secondary rounded-pill px-3 mb-0"
                        style={{ cursor: uploadingAvatar ? "wait" : "pointer" }}
                      >
                        {uploadingAvatar
                          ? "Uploading..."
                          : "Change Community Picture"}
                      </label>
                      <input
                        id="community-avatar-input"
                        type="file"
                        accept="image/*"
                        className="d-none"
                        onChange={handleAvatarUpload}
                        disabled={uploadingAvatar}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="form-label small fw-medium">
                      Community Name
                    </label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      required
                      minLength={2}
                    />
                  </div>
                  <div>
                    <label className="form-label small fw-medium">
                      Description
                    </label>
                    <textarea
                      className="form-control form-control-sm"
                      rows={2}
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                    />
                  </div>
                  <div className="d-flex justify-content-end gap-2">
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-secondary rounded-pill px-3"
                      onClick={() => setEditingCommunity(false)}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="btn btn-sm btn-accent rounded-pill px-3"
                      disabled={savingCommunity || uploadingAvatar}
                    >
                      {savingCommunity ? "Saving..." : "Save Changes"}
                    </button>
                  </div>
                </form>
              )}

              {/* Vibrant Bento Metrics Grid (Inspired by Image 3) */}
              <div className="row g-3 mt-2">
                <div className="col-6 col-md-4">
                  <div className="bento-stat-card bento-amber d-flex flex-column justify-content-between">
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <span className="fw-bold" style={{ fontSize: "0.72rem", letterSpacing: "0.06em" }}>
                        MEMBERS
                      </span>
                      <FiUsers size={16} />
                    </div>
                    <div className="h3 fw-bold mb-2">{community.memberCount}</div>
                    <div className="d-flex align-items-center">
                      {members.slice(0, 4).map((m, idx) => (
                        <span
                          key={m.id}
                          className="rounded-circle bg-dark text-white d-inline-flex align-items-center justify-content-center fw-bold"
                          style={{
                            width: 24,
                            height: 24,
                            fontSize: "0.62rem",
                            marginLeft: idx === 0 ? 0 : -6,
                            border: "2px solid var(--app-surface-solid)",
                          }}
                        >
                          {(m.user?.name || "U").slice(0, 1).toUpperCase()}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="col-6 col-md-4">
                  <div className="bento-stat-card bento-coral d-flex flex-column justify-content-between">
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <span className="fw-bold" style={{ fontSize: "0.72rem", letterSpacing: "0.06em" }}>
                        POSTS
                      </span>
                      <FiMessageSquare size={16} />
                    </div>
                    <div className="h3 fw-bold mb-1">{posts.length}</div>
                    <div className="small opacity-75">Active discussions</div>
                  </div>
                </div>

                <div className="col-4 col-md-4">
                  <div className="bento-stat-card bento-violet d-flex flex-column justify-content-between">
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <span className="fw-bold" style={{ fontSize: "0.72rem", letterSpacing: "0.06em" }}>
                        ROLE
                      </span>
                      <FiAward size={16} />
                    </div>
                    <div className="h5 fw-bold mb-1">
                      {community.myRole || "GUEST"}
                    </div>
                    <div className="small opacity-75">Your standing</div>
                  </div>
                </div>

                <div className="col-4 col-md-6">
                  <div className="bento-stat-card bento-emerald d-flex flex-column justify-content-between">
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <span className="fw-bold" style={{ fontSize: "0.72rem", letterSpacing: "0.06em" }}>
                        LIKES
                      </span>
                      <FiHeart size={16} />
                    </div>
                    <div className="h4 fw-bold mb-0">{totalCommunityLikes}</div>
                  </div>
                </div>

                <div className="col-4 col-md-6">
                  <div className="bento-stat-card bento-sky d-flex flex-column justify-content-between">
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <span className="fw-bold" style={{ fontSize: "0.72rem", letterSpacing: "0.06em" }}>
                        STATUS
                      </span>
                      <FiZap size={16} />
                    </div>
                    <div className="h5 fw-bold mb-0">
                      {community.isMember ? "Joined" : "Open"}
                    </div>
                  </div>
                </div>
              </div>

              <div className="d-flex gap-2 mt-3 pt-3 border-top">
                <button
                  type="button"
                  className={`btn btn-sm rounded-pill px-3 ${
                    tab === "posts" ? "btn-accent" : "btn-outline-secondary"
                  }`}
                  onClick={() => setTab("posts")}
                >
                  Posts ({posts.length})
                </button>
                <button
                  type="button"
                  className={`btn btn-sm rounded-pill px-3 ${
                    tab === "members" ? "btn-accent" : "btn-outline-secondary"
                  }`}
                  onClick={() => setTab("members")}
                >
                  Members ({members.length})
                </button>
                {isMod && (
                  <button
                    type="button"
                    className={`btn btn-sm rounded-pill px-3 d-inline-flex align-items-center gap-1 ${
                      tab === "reports" ? "btn-accent" : "btn-outline-secondary"
                    }`}
                    onClick={() => setTab("reports")}
                  >
                    <FiFlag size={13} />
                    <span>Mod Queue</span>
                    {pendingReportsCount > 0 && (
                      <span className="badge rounded-pill bg-danger ms-1">
                        {pendingReportsCount}
                      </span>
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>

          {tab === "posts" && (
            <div className="d-flex flex-column gap-3">
              {posts.length === 0 ? (
                <div className="surface-card p-5 text-center text-secondary small">
                  No posts in this community yet.
                </div>
              ) : (
                posts.map((post, idx) => (
                  <div key={post.id} className="d-flex flex-column gap-2">
                    {(post.isPinned || isMod) && (
                      <div className="d-flex justify-content-between align-items-center px-2">
                        <div>
                          {post.isPinned && (
                            <span className="badge rounded-pill bg-warning text-dark px-2 py-1">
                              Pinned Post
                            </span>
                          )}
                        </div>
                        {isMod && (
                          <div className="d-flex gap-2">
                            <button
                              type="button"
                              className="btn btn-outline-secondary btn-sm rounded-pill px-3 py-1"
                              onClick={() => handlePin(post.id)}
                            >
                              {post.isPinned ? "Unpin" : "Pin"}
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline-danger btn-sm rounded-pill px-3 py-1"
                              onClick={() =>
                                askConfirm({
                                  title: "Remove this post?",
                                  message: `"${post.title}" will be permanently deleted from ${community.name}.`,
                                  confirmLabel: "Remove Post",
                                  onConfirm: () => handleModDeletePost(post.id),
                                })
                              }
                            >
                              Remove
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                    <Post
                      post={post}
                      tintIndex={idx}
                      onPostUpdated={(updated) =>
                        setPosts((prev) =>
                          prev.map((p) => (p.id === updated.id ? updated : p))
                        )
                      }
                      onPostDeleted={(deletedId) =>
                        setPosts((prev) =>
                          prev.filter((p) => p.id !== deletedId)
                        )
                      }
                    />
                  </div>
                ))
              )}
            </div>
          )}

          {tab === "members" && (
            <div className="surface-card p-3 p-md-4 d-flex flex-column gap-2">
              {members.map((m) => {
                const initials = (m.user?.name || m.user?.username || "U")
                  .split(" ")
                  .map((n) => n[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase();
                return (
                  <div
                    key={m.id}
                    className="p-3 rounded-3 border d-flex justify-content-between align-items-center gap-3"
                    style={{ backgroundColor: "var(--app-surface-muted)" }}
                  >
                    <div className="d-flex align-items-center gap-3">
                      {m.user?.avatarUrl ? (
                        <img
                          src={m.user.avatarUrl}
                          alt={m.user.name}
                          className="rounded-circle object-fit-cover"
                          style={{ width: 38, height: 38 }}
                        />
                      ) : (
                        <span className="avatar-circle avatar-circle-sm">
                          {initials}
                        </span>
                      )}
                      <div className="small">
                        <div className="d-flex align-items-center gap-2">
                          <Link
                            to={`/profile/${m.user?.username}`}
                            className="fw-semibold text-decoration-none text-body"
                          >
                            {m.user?.name}
                          </Link>
                          <span
                            className={`badge rounded-pill ${
                              m.role === "ADMIN"
                                ? "bg-primary-subtle text-primary"
                                : m.role === "MODERATOR"
                                  ? "bg-warning-subtle text-warning"
                                  : "bg-secondary-subtle text-secondary"
                            }`}
                            style={{ fontSize: "0.7rem" }}
                          >
                            {m.role}
                          </span>
                        </div>
                        <div
                          className="text-secondary"
                          style={{ fontSize: "0.78rem" }}
                        >
                          @{m.user?.username}
                        </div>
                      </div>
                    </div>
                    {m.user?.id !== currentUser?.id && m.role !== "ADMIN" && (
                      <div className="d-flex gap-2">
                        {isAdmin && (
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-primary rounded-pill px-3"
                            onClick={() =>
                              handleRoleChange(
                                m.user.id,
                                m.role === "MODERATOR" ? "MEMBER" : "MODERATOR"
                              )
                            }
                          >
                            <FiShield size={13} className="me-1" />
                            {m.role === "MODERATOR" ? "Demote" : "Make Mod"}
                          </button>
                        )}
                        {isMod && (
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger rounded-circle d-flex align-items-center justify-content-center"
                            style={{ width: 32, height: 32 }}
                            title="Remove member"
                            onClick={() =>
                              askConfirm({
                                title: `Remove @${m.user?.username}?`,
                                message: `They will be kicked from ${community.name}.`,
                                confirmLabel: "Kick Member",
                                onConfirm: () => handleRemoveMember(m.user.id),
                              })
                            }
                          >
                            <FiTrash2 size={14} />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {tab === "reports" && isMod && (
            <div className="surface-card p-3 p-md-4 d-flex flex-column gap-2">
              {reports.length === 0 ? (
                <div className="text-center text-secondary small py-4">
                  No reports in this community.
                </div>
              ) : (
                reports.map((r) => (
                  <div key={r.id} className="p-3 rounded-3 border">
                    <div className="d-flex justify-content-between align-items-center mb-1">
                      <span className="badge rounded-pill bg-secondary">
                        {r.status}
                      </span>
                      <span className="text-secondary small">
                        Reported by @{r.reporter?.username || "user"}
                      </span>
                    </div>
                    <div className="small fw-semibold mb-1">
                      Reason: {r.reason}
                    </div>
                    {r.post && (
                      <div className="small text-secondary mb-2">
                        Post: &ldquo;{r.post.title}&rdquo;
                      </div>
                    )}
                    {r.comment && (
                      <div className="small text-secondary mb-2">
                        Comment: &ldquo;{r.comment.body}&rdquo;
                      </div>
                    )}
                    {r.status === "PENDING" && (
                      <div className="d-flex gap-2">
                        <button
                          type="button"
                          className="btn btn-sm btn-danger rounded-pill px-3"
                          onClick={() =>
                            askConfirm({
                              title: "Remove reported content?",
                              message:
                                "This will permanently delete the reported post or comment and resolve the report.",
                              confirmLabel: "Remove Content",
                              onConfirm: () =>
                                handleReportAction(
                                  r.id,
                                  "RESOLVED",
                                  "REMOVE_CONTENT"
                                ),
                            })
                          }
                        >
                          Remove Content
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary rounded-pill px-3"
                          onClick={() => handleReportAction(r.id, "DISMISSED")}
                        >
                          Dismiss
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Right Activity Column (Inspired by Image 3) */}
        <aside className="col-xl-4 d-none d-xl-flex flex-column gap-3 position-sticky" style={{ top: 82 }}>
          <div className="surface-card p-3 p-md-4">
            <h6 className="fw-bold mb-3">Activity</h6>
            {posts.length === 0 ? (
              <div className="small text-secondary">
                No recent community activity yet.
              </div>
            ) : (
              <div className="d-flex flex-column gap-3">
                {posts.slice(0, 6).map((p) => (
                  <Link
                    key={p.id}
                    to={`/posts/${p.id}`}
                    className="p-3 rounded-4 border text-decoration-none text-body d-block"
                    style={{ backgroundColor: "var(--app-surface-muted)" }}
                  >
                    <div className="d-flex align-items-center gap-2 mb-1">
                      <span className="avatar-circle avatar-circle-sm">
                        {(p.author?.name || p.author?.username || "U")
                          .slice(0, 2)
                          .toUpperCase()}
                      </span>
                      <span className="fw-semibold small text-truncate">
                        {p.author?.name || p.author?.username || "Member"}
                      </span>
                    </div>
                    <div className="small fw-medium text-truncate">
                      {p.title}
                    </div>
                    {p.body && (
                      <div
                        className="small text-secondary text-truncate mt-1"
                        style={{ opacity: 0.85 }}
                      >
                        {p.body}
                      </div>
                    )}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel={confirmState.confirmLabel}
        onConfirm={async () => {
          const fn = confirmState.onConfirm;
          setConfirmState((prev) => ({ ...prev, open: false }));
          if (fn) await fn();
        }}
        onCancel={() => setConfirmState((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
}
