const LoadingSpinner = () => {
  return (
    <div className="d-flex flex-column align-items-center justify-content-center py-5 gap-3">
      <div className="spinner-border text-primary" role="status">
        <span className="visually-hidden">Loading posts...</span>
      </div>
      <p className="text-secondary small mb-0">Loading your feed...</p>
    </div>
  );
};

export default LoadingSpinner;
