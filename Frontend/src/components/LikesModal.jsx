import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FiArrowRight } from "react-icons/fi";
import { POSTS_API_URL } from "../config/env";

const LikesModal = ({ postId, open, onClose }) => {
  const dialogRef = useRef(null);
  const [likes, setLikes] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    if (!open || !postId) return;
    let cancelled = false;

    const loadLikes = async () => {
      setLoading(true);
      try {
        const res = await fetch(`${POSTS_API_URL}/${postId}/likes`, {
          credentials: "include",
        });
        const data = await res.json().catch(() => ({}));
        if (!cancelled) {
          setLikes(data.likes || []);
        }
      } catch {
        if (!cancelled) setLikes([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadLikes();
    return () => {
      cancelled = true;
    };
  }, [open, postId]);

  return (
    <dialog
      ref={dialogRef}
      className="app-dialog"
      aria-labelledby="likes-dialog-title"
      onClose={onClose}
      {...{ closedby: "any" }}
    >
      <div className="p-4">
        <div className="d-flex align-items-center justify-content-between mb-3">
          <h2 id="likes-dialog-title" className="h5 mb-0 fw-bold">
            Liked by
          </h2>
          <button
            type="button"
            className="btn-close"
            aria-label="Close"
            onClick={onClose}
          />
        </div>

        {loading ? (
          <p className="text-secondary small mb-0">Loading...</p>
        ) : likes.length === 0 ? (
          <p className="text-secondary small mb-0">No likes yet.</p>
        ) : (
          <div className="d-flex flex-column gap-2">
            {likes.map((u) => {
              const initials = (u.name || u.username || "U")
                .split(" ")
                .map((w) => w[0])
                .join("")
                .slice(0, 2)
                .toUpperCase();
              return (
                <Link
                  key={u.id}
                  to={`/profile/${u.username}`}
                  onClick={onClose}
                  className="p-2 rounded-3 text-decoration-none d-flex align-items-center justify-content-between"
                  style={{
                    backgroundColor: "var(--app-surface-muted)",
                    color: "inherit",
                  }}
                >
                  <div className="d-flex align-items-center gap-2">
                    <span className="avatar-circle avatar-circle-sm">
                      {initials}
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
  );
};

export default LikesModal;
