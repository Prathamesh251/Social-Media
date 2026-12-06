import { Link } from "react-router-dom";
import { FiFeather, FiRotateCcw } from "react-icons/fi";

const WelcomeMessage = ({ hasFilters, onClearFilters }) => {
  return (
    <div className="surface-card p-5 text-center my-3">
      <div
        className="d-inline-flex align-items-center justify-content-center rounded-circle mb-3"
        style={{
          width: "56px",
          height: "56px",
          backgroundColor: "var(--app-accent-soft)",
          color: "var(--app-accent)",
        }}
      >
        <FiFeather size={24} />
      </div>
      <h2 className="h4 fw-bold mb-2">
        {hasFilters ? "No matching posts found" : "No posts yet"}
      </h2>
      <p className="text-secondary mb-4 mx-auto" style={{ maxWidth: "380px" }}>
        {hasFilters
          ? "Try adjusting your search query, tag filter, or feed tab."
          : "Be the first to share something with the Pulse community."}
      </p>
      {hasFilters ? (
        <button
          type="button"
          className="btn btn-outline-secondary rounded-pill px-4 d-inline-flex align-items-center gap-2"
          onClick={onClearFilters}
        >
          <FiRotateCcw size={16} />
          <span>Reset filters</span>
        </button>
      ) : (
        <Link
          to="/create-post"
          className="btn btn-accent rounded-pill px-4 d-inline-flex align-items-center gap-2"
        >
          <FiFeather size={16} />
          <span>Create your first post</span>
        </Link>
      )}
    </div>
  );
};

export default WelcomeMessage;
