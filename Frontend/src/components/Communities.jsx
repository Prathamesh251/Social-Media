import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { FiUsers, FiPlus } from "react-icons/fi";
import { COMMUNITIES_API_URL } from "../config/env.js";
import { uiActions } from "../store/uiSlice";
import ConfirmDialog from "./ConfirmDialog.jsx";

export default function Communities() {
  const dispatch = useDispatch();
  const { isAuthenticated } = useSelector((state) => state.auth);
  const [communities, setCommunities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);
  const [leaveTarget, setLeaveTarget] = useState(null);

  const fetchCommunities = () => {
    setLoading(true);
    fetch(COMMUNITIES_API_URL, { credentials: "include" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.communities) setCommunities(data.communities);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchCommunities();
  }, [isAuthenticated]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!name.trim() || creating) return;
    setCreating(true);
    try {
      const res = await fetch(COMMUNITIES_API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ name: name.trim(), description: description.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to create community");
      setCommunities((prev) => [data.community, ...prev]);
      setName("");
      setDescription("");
      setShowCreate(false);
      dispatch(uiActions.addToast({ message: "Community created!", type: "success" }));
    } catch (err) {
      dispatch(uiActions.addToast({ message: err.message, type: "error" }));
    } finally {
      setCreating(false);
    }
  };

  const toggleJoin = async (community) => {
    if (!isAuthenticated) {
      dispatch(uiActions.openAuthModal("login"));
      return;
    }
    const method = community.isMember ? "DELETE" : "POST";
    const action = community.isMember ? "leave" : "join";
    try {
      const res = await fetch(`${COMMUNITIES_API_URL}/${community.slug}/${action}`, {
        method,
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Action failed");
      setCommunities((prev) =>
        prev.map((c) =>
          c.id === community.id
            ? {
                ...c,
                isMember: data.isMember,
                myRole: data.myRole,
                memberCount: data.memberCount,
              }
            : c
        )
      );
    } catch (err) {
      dispatch(uiActions.addToast({ message: err.message, type: "error" }));
    }
  };

  return (
    <div className="container-fluid py-2 animate-fade-up">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="fw-bold mb-0" style={{ letterSpacing: "-0.02em" }}>
            Communities
          </h4>
          <p className="text-secondary small mb-0">
            Join vibrant groups, track discussions, and build together.
          </p>
        </div>
        {isAuthenticated && (
          <button
            type="button"
            className="btn btn-accent btn-sm rounded-pill px-3 d-inline-flex align-items-center gap-1"
            onClick={() => setShowCreate((prev) => !prev)}
          >
            <FiPlus size={15} />
            <span>New Community</span>
          </button>
        )}
      </div>

      {showCreate && (
        <form onSubmit={handleCreate} className="surface-card p-3 p-md-4 mb-4">
          <h6 className="fw-bold mb-3">Create a Community</h6>
          <div className="mb-3">
            <label className="form-label small fw-medium">Name</label>
            <input
              type="text"
              className="form-control"
              placeholder="e.g. React Developers"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              minLength={2}
            />
          </div>
          <div className="mb-3">
            <label className="form-label small fw-medium">Description</label>
            <textarea
              className="form-control"
              rows={2}
              placeholder="What is this community about?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div className="d-flex justify-content-end gap-2">
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm rounded-pill px-3"
              onClick={() => setShowCreate(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary btn-sm rounded-pill px-3"
              disabled={creating}
            >
              {creating ? "Creating..." : "Create"}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="text-center py-5 text-secondary small">
          Loading communities...
        </div>
      ) : communities.length === 0 ? (
        <div className="surface-card p-5 text-center text-secondary small">
          No communities yet. Create the first one!
        </div>
      ) : (
        <div className="row g-3">
          {communities.map((c, idx) => (
            <div key={c.id} className="col-12 col-md-6">
              <div
                className={`surface-card post-card p-3 p-md-4 h-100 d-flex flex-column justify-content-between gap-3 feed-card-tint-${idx % 4}`}
              >
                <div className="d-flex align-items-start gap-3">
                  {c.avatarUrl ? (
                    <img
                      src={c.avatarUrl}
                      alt={c.name}
                      className="rounded-4 object-fit-cover flex-shrink-0"
                      style={{ width: 48, height: 48 }}
                    />
                  ) : (
                    <div
                      className="avatar-circle flex-shrink-0"
                      style={{ width: 48, height: 48, borderRadius: 16 }}
                    >
                      {c.name?.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="d-flex align-items-center gap-2 flex-wrap">
                      <Link
                        to={`/communities/${c.slug}`}
                        className="text-decoration-none fw-bold fs-6 text-body"
                      >
                        {c.name}
                      </Link>
                      {c.myRole && (
                        <span className="badge rounded-pill bg-primary-subtle text-primary">
                          {c.myRole}
                        </span>
                      )}
                    </div>
                    {c.description && (
                      <p className="small text-secondary mb-1 mt-1">
                        {c.description}
                      </p>
                    )}
                    <div className="small text-secondary d-flex align-items-center gap-1 mt-1">
                      <FiUsers size={13} />
                      <span>{c.memberCount} members</span>
                    </div>
                  </div>
                </div>

                <div className="d-flex justify-content-end gap-2 pt-2 border-top" style={{ borderColor: "var(--app-border)" }}>
                  <Link
                    to={`/communities/${c.slug}`}
                    className="btn btn-outline-secondary btn-sm rounded-pill px-3"
                  >
                    Open
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      if (c.isMember) {
                        setLeaveTarget(c);
                      } else {
                        toggleJoin(c);
                      }
                    }}
                    className={`btn btn-sm rounded-pill px-3 ${
                      c.isMember ? "btn-outline-danger" : "btn-accent"
                    }`}
                  >
                    {c.isMember ? "Leave" : "Join"}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(leaveTarget)}
        title={`Leave ${leaveTarget?.name || leaveTarget?.slug}?`}
        message="You will no longer be able to post in this community until you rejoin."
        confirmLabel="Leave Community"
        onConfirm={async () => {
          const target = leaveTarget;
          setLeaveTarget(null);
          if (target) await toggleJoin(target);
        }}
        onCancel={() => setLeaveTarget(null)}
      />
    </div>
  );
}
