import { useState } from "react";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";

export default function MediaCarousel({ mediaList = [], title = "Post media", maxHeight = 400 }) {
  const [activeIndex, setActiveIndex] = useState(0);

  if (!mediaList || mediaList.length === 0) return null;

  const total = mediaList.length;

  const goPrev = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setActiveIndex((prev) => (prev === 0 ? total - 1 : prev - 1));
  };

  const goNext = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setActiveIndex((prev) => (prev === total - 1 ? 0 : prev + 1));
  };

  return (
    <div
      className="position-relative overflow-hidden rounded-3 border bg-black"
      onClick={(e) => {
        if (total > 1) e.stopPropagation();
      }}
    >
      {/* Top-right counter */}
      {total > 1 && (
        <span
          className="position-absolute top-0 end-0 m-2 badge rounded-pill bg-dark bg-opacity-75 text-white px-2 py-1"
          style={{ zIndex: 2, fontSize: "0.75rem" }}
        >
          {activeIndex + 1} / {total}
        </span>
      )}

      {/* Sliding track */}
      <div
        className="d-flex"
        style={{
          height: maxHeight,
          transform: `translateX(-${activeIndex * 100}%)`,
          transition: "transform 0.38s cubic-bezier(0.25, 1, 0.5, 1)",
          willChange: "transform",
        }}
      >
        {mediaList.map((url, idx) => {
          const isVideo =
            /\/video\/upload\//i.test(url) ||
            /\.(mp4|webm|mov)(\?|$)/i.test(url);
          const isActive = idx === activeIndex;
          return (
            <div
              key={url + idx}
              className="flex-shrink-0 w-100 h-100 d-flex align-items-center justify-content-center"
              style={{
                transform: `scale(${isActive ? 1 : 0.10})`,
                opacity: isActive ? 1 : 0.65,
                transition: "transform 0.38s ease, opacity 0.38s ease",
              }}
            >
              {isVideo ? (
                <video
                  src={url}
                  controls
                  className="w-100 h-100"
                  style={{ objectFit: "contain" }}
                  onClick={(e) => e.preventDefault()}
                />
              ) : (
                <img
                  src={url}
                  alt={`${title} ${idx + 1}`}
                  className="w-100 h-100"
                  style={{ objectFit: "contain" }}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Left / Right buttons */}
      {total > 1 && (
        <>
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous media"
            className="btn btn-dark btn-sm rounded-circle position-absolute top-50 start-0 translate-middle-y ms-2 d-flex align-items-center justify-content-center bg-opacity-75 border-0 carousel-nav-btn"
            style={{ width: 32, height: 32, zIndex: 2 }}
          >
            <FiChevronLeft size={18} />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next media"
            className="btn btn-dark btn-sm rounded-circle position-absolute top-50 end-0 translate-middle-y me-2 d-flex align-items-center justify-content-center bg-opacity-75 border-0 carousel-nav-btn"
            style={{ width: 32, height: 32, zIndex: 2 }}
          >
            <FiChevronRight size={18} />
          </button>

          {/* Dot indicators */}
          <div
            className="position-absolute bottom-0 start-50 translate-middle-x mb-2 d-flex gap-1"
            style={{ zIndex: 2 }}
          >
            {mediaList.map((_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Go to slide ${idx + 1}`}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setActiveIndex(idx);
                }}
                className="border-0 rounded-circle p-0"
                style={{
                  width: 7,
                  height: 7,
                  backgroundColor:
                    idx === activeIndex ? "#ffffff" : "rgba(255,255,255,0.45)",
                  transition: "background-color 0.2s ease",
                }}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
