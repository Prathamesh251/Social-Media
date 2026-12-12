import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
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

const CreatePost = () => {
  const { postId } = useParams();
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
  const [imageUrl, setImageUrl] = useState(
    isEditing && existingPost ? existingPost.imageUrl || "" : ""
  );
  const [uploadingImage, setUploadingImage] = useState(false);

  const previewTags = parseTags(body);

  const handleImageChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploadingImage(true);
    try {
      const formData = new FormData();
      formData.append("image", file);
      const res = await fetch(UPLOAD_API_URL, {
        method: "POST",
        credentials: "include",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Image upload failed");
      }
      setImageUrl(data.url);
      dispatch(
        uiActions.addToast({
          message: "Image uploaded!",
          type: "success",
        })
      );
    } catch (err) {
      dispatch(
        uiActions.addToast({
          message: err.message || "Image upload failed",
          type: "error",
        })
      );
    } finally {
      setUploadingImage(false);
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
            imageUrl: imageUrl || null,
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
    <div>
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
              required={!imageUrl}
              minLength={imageUrl ? undefined : 1}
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
              Uploading image...
            </div>
          )}

          {imageUrl && (
            <div className="mb-3 position-relative d-inline-block">
              <img
                src={imageUrl}
                alt="Post preview"
                className="rounded-3 border"
                style={{ maxHeight: 260, width: "100%", objectFit: "cover" }}
              />
              <button
                type="button"
                className="btn btn-sm btn-danger position-absolute top-0 end-0 m-2 rounded-pill px-2"
                onClick={() => setImageUrl("")}
              >
                Remove
              </button>
            </div>
          )}

          <input
            id="post-image"
            type="file"
            accept="image/*"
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
              <span>{imageUrl ? "Change image" : "Add image"}</span>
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
