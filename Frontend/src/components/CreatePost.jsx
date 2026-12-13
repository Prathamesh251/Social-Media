import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { FiArrowLeft, FiHash, FiSend, FiSave, FiImage } from "react-icons/fi";
import { createPost, updatePost } from "../store/PostSlice";
import { uiActions } from "../store/uiSlice";
import { UPLOAD_API_URL } from "../config/env.js";

const parseTags = (raw) =>
  Array.from(
    new Set(
      (raw.match(/#([a-zA-Z0-9_]+)/g) || []).map((t) =>
        t.slice(1).toLowerCase()
      )
    )
  );

const getVideoDuration = (file) =>
  new Promise((resolve, reject) => {
    const video = document.createElement("video");
    const objectUrl = URL.createObjectURL(file);
    video.preload = "metadata";
    video.onloadedmetadata = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(video.duration);
    };
    video.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(`Could not read video metadata for "${file.name}".`));
    };
    video.src = objectUrl;
  });

const CreatePost = () => {
  const { postId } = useParams();
  const [searchParams] = useSearchParams();
  const communityIdParam = searchParams.get("communityId");
  const communityId = communityIdParam ? Number(communityIdParam) : null;
  const isEditing = Boolean(postId);

  const dispatch = useDispatch();
  const navigate = useNavigate();

  const submitting = useSelector((state) => state.posts.submitting);
  const currentUser = useSelector((state) => state.auth.user);
  const existingPost = useSelector((state) =>
    postId
      ? state.posts.posts.find((p) => String(p.id) === String(postId))
      : null
  );

  const [title, setTitle] = useState(
    isEditing && existingPost ? existingPost.title || "" : ""
  );
  const [body, setBody] = useState(
    isEditing && existingPost ? existingPost.body || "" : ""
  );
  const [mediaUrls, setMediaUrls] = useState(
    isEditing && existingPost
      ? existingPost.mediaUrls?.length
        ? existingPost.mediaUrls
        : existingPost.imageUrl
          ? [existingPost.imageUrl]
          : []
      : []
  );
  const [uploadingImage, setUploadingImage] = useState(false);

  const previewTags = parseTags(body);

  const handleImageChange = async (event) => {
    const files = Array.from(event.target.files || []);
    if (files.length === 0) return;

    const MAX_IMAGE_BYTES = 8 * 1024 * 1024; // 8 MB
    const MAX_VIDEO_BYTES = 80 * 1024 * 1024; // 80 MB
    const MAX_VIDEO_SECONDS = 60; // 60 sec

    setUploadingImage(true);
    try {
      const uploadQueue = [];
      for (const file of files) {
        if (file.type.startsWith("image/") && file.size > MAX_IMAGE_BYTES) {
          throw new Error(`"${file.name}" exceeds the 8 MB image limit.`);
        }
        if (file.type.startsWith("video/")) {
          if (file.size > MAX_VIDEO_BYTES) {
            throw new Error(
              `"${file.name}" exceeds the 80 MB video limit. Please compress or trim it under 80 MB.`
            );
          }
          const duration = await getVideoDuration(file);
          if (duration > MAX_VIDEO_SECONDS) {
            throw new Error(
              `"${file.name}" is ${Math.ceil(duration)}s long. Videos must be 60 seconds or shorter.`
            );
          }
        }
        uploadQueue.push(file);
      }

      const uploadedUrls = [];
      for (const item of uploadQueue.slice(0, 35)) {
        const formData = new FormData();
        formData.append("media", item);
        const res = await fetch(`${UPLOAD_API_URL}/multiple`, {
          method: "POST",
          credentials: "include",
          body: formData,
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.message || "Media upload failed");
        }
        if (Array.isArray(data.urls)) {
          uploadedUrls.push(...data.urls);
        }
      }

      setMediaUrls((prev) => [...prev, ...uploadedUrls].slice(0, 35));
      dispatch(
        uiActions.addToast({
          message: "Media uploaded!",
          type: "success",
        })
      );
    } catch (err) {
      dispatch(
        uiActions.addToast({
          message: err.message || "Media upload failed",
          type: "error",
        })
      );
    } finally {
      setUploadingImage(false);
      event.target.value = "";
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!event.currentTarget.checkValidity()) {
      event.currentTarget.reportValidity();
      return;
    }

    const tags = parseTags(body);

    try {
      if (isEditing) {
        await dispatch(
          updatePost({
            id: postId,
            updates: {
              title: title.trim(),
              body: body.trim(),
              tags,
            },
          })
        ).unwrap();
        dispatch(
          uiActions.addToast({
            message: "Post updated successfully!",
            type: "success",
          })
        );
        navigate(`/posts/${postId}`);
      } else {
        await dispatch(
          createPost({
            title: title.trim(),
            body: body.trim(),
            imageUrl: mediaUrls[0] || null,
            mediaUrls,
            communityId: communityId || undefined,
            tags,
            userId: currentUser?.id || 1,
            reactions: { likes: 0, dislikes: 0 },
            views: 1,
          })
        ).unwrap();
        dispatch(
          uiActions.addToast({
            message: "Post published to your feed!",
            type: "success",
          })
        );
        navigate("/");
      }
    } catch {
      dispatch(
        uiActions.addToast({
          message: isEditing
            ? "Failed to update post."
            : "Failed to publish post.",
          type: "danger",
        })
      );
    }
  };

  if (isEditing && !existingPost) {
    return (
      <div className="surface-card p-5 text-center my-3">
        <h2 className="h4 fw-bold mb-2">Post not found</h2>
        <p className="text-secondary mb-4">
          We couldn&apos;t find the post you want to edit.
        </p>
        <button
          type="button"
          className="btn btn-accent rounded-pill px-4"
          onClick={() => navigate("/")}
        >
          Back to Feed
        </button>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 760, margin: "0 auto" }}>
      <button
        type="button"
        className="btn btn-link text-decoration-none px-0 mb-3 d-inline-flex align-items-center gap-2 text-secondary"
        onClick={() => navigate(-1)}
      >
        <FiArrowLeft size={16} />
        <span>Back</span>
      </button>

      <div className="surface-card p-4 p-md-5">
        <h1 className="h4 fw-bold mb-1" style={{ letterSpacing: "-0.02em" }}>
          {isEditing ? "Edit Post" : "Create Post"}
        </h1>
        <p className="text-secondary small mb-4">
          {isEditing
            ? "Refine your title, content, or tags."
            : "Share an update, idea, or story with the Pulse community."}
        </p>

        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label htmlFor="post-title" className="form-label fw-medium">
              Title
            </label>
            <input
              id="post-title"
              type="text"
              name="title"
              className="form-control"
              placeholder="Give your post a clear, engaging headline..."
              required
              minLength={3}
              maxLength={140}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <div className="field-error-msg">
              Title is required (at least 3 characters).
            </div>
          </div>

          <div className="mb-3">
            <div className="d-flex justify-content-between align-items-center">
              <label htmlFor="post-body" className="form-label fw-medium">
                Content
              </label>
              <span className="small text-secondary">{body.length} / 2000</span>
            </div>
            <textarea
              id="post-body"
              name="body"
              rows={5}
              className="form-control"
              placeholder="What's on your mind? Use #tags inline (e.g. #react #design)"
              required={mediaUrls.length === 0}
              minLength={mediaUrls.length > 0 ? undefined : 1}
              maxLength={2000}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              style={{ border: "none", boxShadow: "none", paddingLeft: 0, resize: "none" }}
            />
            {previewTags.length > 0 && (
              <div className="d-flex flex-wrap gap-2 mt-2">
                {previewTags.map((tag) => (
                  <span key={tag} className="tag-pill active">
                    <FiHash size={12} />
                    <span>{tag}</span>
                  </span>
                ))}
              </div>
            )}
          </div>

          {uploadingImage && (
            <div className="small text-secondary mb-3">
              Uploading media...
            </div>
          )}

          {mediaUrls.length > 0 && (
            <div className="mb-3 d-flex flex-wrap gap-2">
              {mediaUrls.map((url, idx) => {
                const isVideo =
                  /\/video\/upload\//i.test(url) ||
                  /\.(mp4|webm|mov)(\?|$)/i.test(url);
                return (
                  <div key={url + idx} className="position-relative">
                    {isVideo ? (
                      <video
                        src={url}
                        controls
                        className="rounded-3 border"
                        style={{ maxHeight: 200, maxWidth: 260 }}
                      />
                    ) : (
                      <img
                        src={url}
                        alt={`Upload ${idx + 1}`}
                        className="rounded-3 border"
                        style={{
                          height: 160,
                          width: 160,
                          objectFit: "cover",
                        }}
                      />
                    )}
                    <button
                      type="button"
                      className="btn btn-sm btn-danger position-absolute top-0 end-0 m-1 rounded-pill px-2 py-0"
                      onClick={() =>
                        setMediaUrls((prev) =>
                          prev.filter((_, i) => i !== idx)
                        )
                      }
                    >
                      ×
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          <input
            id="post-image"
            type="file"
            accept="image/*,video/*"
            multiple
            className="d-none"
            onChange={handleImageChange}
            disabled={uploadingImage}
          />

          <div className="d-flex justify-content-between align-items-center pt-3 border-top">
            <label
              htmlFor="post-image"
              className="btn btn-outline-secondary btn-sm rounded-pill px-3 d-inline-flex align-items-center gap-2 mb-0"
              style={{ cursor: uploadingImage ? "not-allowed" : "pointer" }}
            >
              <FiImage size={15} />
              <span>
                {mediaUrls.length > 0 ? "Add more media" : "Add images / video"}
              </span>
            </label>

            <div className="d-flex gap-2">
            <button
              type="button"
              className="btn btn-outline-secondary rounded-pill px-4"
              onClick={() => navigate(-1)}
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-accent rounded-pill px-4 d-inline-flex align-items-center gap-2 fw-medium"
              disabled={submitting}
            >
              {isEditing ? <FiSave size={16} /> : <FiSend size={16} />}
              <span>
                {submitting
                  ? isEditing
                    ? "Saving..."
                    : "Publishing..."
                  : isEditing
                    ? "Save Changes"
                    : "Publish Post"}
              </span>
            </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreatePost;
