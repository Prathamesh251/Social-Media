import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { POSTS_API_URL } from "../config/env";
import { logoutUser } from "./AuthSlice";

const API_BASE = POSTS_API_URL;

const normalizeComment = (comment) => ({
  ...comment,
  id: comment.id || comment._id,
});

const normalizePost = (post, existing = {}) => ({
  ...post,
  id: post.id || post._id,
  reactions: {
    likes: post.reactions?.likes ?? 0,
    dislikes: post.reactions?.dislikes ?? 0,
  },
  tags: Array.isArray(post.tags) ? post.tags : [],
  views: post.views ?? 0,
  comments: Array.isArray(post.comments)
    ? post.comments.map(normalizeComment)
    : [],
  likedByMe: post.likedByMe ?? existing.likedByMe ?? false,
  dislikedByMe: post.dislikedByMe ?? existing.dislikedByMe ?? false,
  bookmarked: post.bookmarked ?? existing.bookmarked ?? false,
});

export const fetchPosts = createAsyncThunk(
  "posts/fetchPosts",
  async ({ cursor = null, limit = 10, q = "", tag = "" } = {}) => {
    const params = new URLSearchParams({ limit: String(limit) });
    if (cursor) {
      params.set("cursor", String(cursor));
    }
    if (q && q.trim()) {
      params.set("q", q.trim());
    }
    if (tag && tag.trim()) {
      params.set("tag", tag.trim());
    }
    const response = await fetch(`${API_BASE}?${params.toString()}`, {
      credentials: "include",
    });
    if (!response.ok) {
      throw new Error("Failed to fetch posts");
    }
    const data = await response.json();
    const postsArray = Array.isArray(data) ? data : data.posts || [];
    return {
      posts: postsArray.map((post) => normalizePost(post)),
      nextCursor: data.nextCursor ?? null,
      hasMore: Boolean(data.hasMore),
      isLoadMore: Boolean(cursor),
    };
  }
);

export const createPost = createAsyncThunk(
  "posts/createPost",
  async (postData) => {
    const response = await fetch(API_BASE, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify(postData),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.message || "Failed to create post");
    }

    const data = await response.json();
    return normalizePost(data.post || data);
  }
);

export const updatePost = createAsyncThunk(
  "posts/updatePost",
  async ({ id, updates }) => {
    const response = await fetch(`${API_BASE}/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(updates),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.message || "Failed to update post");
    }

    const data = await response.json();
    return normalizePost(data.post || data);
  }
);

export const deletePost = createAsyncThunk(
  "posts/deletePost",
  async (postId) => {
    const response = await fetch(`${API_BASE}/${postId}`, {
      method: "DELETE",
      credentials: "include",
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.message || "Failed to delete post");
    }

    return postId;
  }
);

export const addComment = createAsyncThunk(
  "posts/addComment",
  async ({ postId, body, user }) => {
    const response = await fetch(`${API_BASE}/${postId}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ body, user }),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.message || "Failed to add comment");
    }

    const data = await response.json();
    return {
      postId,
      comment: normalizeComment(data.comment),
    };
  }
);

export const deleteComment = createAsyncThunk(
  "posts/deleteComment",
  async ({ postId, commentId }) => {
    const response = await fetch(
      `${API_BASE}/${postId}/comments/${commentId}`,
      {
        method: "DELETE",
        credentials: "include",
      }
    );

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.message || "Failed to delete comment");
    }

    return { postId, commentId };
  }
);

export const reactToPost = createAsyncThunk(
  "posts/reactToPost",
  async ({ id, type }) => {
    const response = await fetch(`${API_BASE}/${id}/react`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ type }),
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.message || "Failed to react to post");
    }
    const data = await response.json();
    return normalizePost(data.post || data);
  }
);

export const toggleBookmarkPost = createAsyncThunk(
  "posts/toggleBookmarkPost",
  async (postId) => {
    const response = await fetch(`${API_BASE}/${postId}/bookmark`, {
      method: "POST",
      credentials: "include",
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.message || "Failed to toggle bookmark");
    }
    return await response.json();
  }
);

export const syncPostStats = createAsyncThunk(
  "posts/syncPostStats",
  async ({ id, updates }) => {
    const response = await fetch(`${API_BASE}/${id}/stats`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(updates),
    });
    if (!response.ok) {
      throw new Error("Failed to sync post stats");
    }
    const data = await response.json();
    return normalizePost(data.post || data);
  }
);

const postSlice = createSlice({
  name: "posts",
  initialState: {
    posts: [],
    hasFetched: false,
    fetching: false,
    loadingMore: false,
    nextCursor: null,
    hasMore: false,
    submitting: false,
    error: null,
    searchQuery: "",
    selectedTag: null,
    sortBy: "latest", // latest | likes | views
    feedFilter: "all", // all | saved | mine
  },

  reducers: {
    incrementViews: (state, action) => {
      const post = state.posts.find(
        (p) => String(p.id) === String(action.payload)
      );
      if (post) {
        post.views = (post.views || 0) + 1;
      }
    },
    setSearchQuery: (state, action) => {
      state.searchQuery = action.payload;
    },
    setSelectedTag: (state, action) => {
      state.selectedTag =
        state.selectedTag === action.payload ? null : action.payload;
    },
    clearSelectedTag: (state) => {
      state.selectedTag = null;
    },
    setSortBy: (state, action) => {
      state.sortBy = action.payload;
    },
    setFeedFilter: (state, action) => {
      state.feedFilter = action.payload;
    },
  },

  extraReducers: (builder) => {
    builder
      .addCase(fetchPosts.pending, (state, action) => {
        if (action.meta.arg?.cursor) {
          state.loadingMore = true;
        } else {
          state.fetching = true;
        }
        state.error = null;
      })
      .addCase(fetchPosts.fulfilled, (state, action) => {
        const { posts, nextCursor, hasMore, isLoadMore } = action.payload;
        state.fetching = false;
        state.loadingMore = false;
        state.hasFetched = true;
        state.nextCursor = nextCursor;
        state.hasMore = hasMore;

        if (isLoadMore) {
          const existingIds = new Set(state.posts.map((p) => String(p.id)));
          const newPosts = posts.filter((p) => !existingIds.has(String(p.id)));
          state.posts.push(...newPosts);
        } else {
          state.posts = posts;
        }
      })
      .addCase(fetchPosts.rejected, (state, action) => {
        state.fetching = false;
        state.loadingMore = false;
        state.error = action.error.message || "Failed to fetch posts";
      })
      .addCase(createPost.pending, (state) => {
        state.submitting = true;
        state.error = null;
      })
      .addCase(createPost.fulfilled, (state, action) => {
        state.submitting = false;
        state.error = null;
        state.posts.unshift(action.payload);
      })
      .addCase(createPost.rejected, (state, action) => {
        state.submitting = false;
        state.error = action.error.message || "Failed to create post";
      })
      .addCase(updatePost.pending, (state) => {
        state.submitting = true;
        state.error = null;
      })
      .addCase(updatePost.fulfilled, (state, action) => {
        state.submitting = false;
        const updated = action.payload;
        const index = state.posts.findIndex(
          (p) => String(p.id) === String(updated.id)
        );
        if (index !== -1) {
          state.posts[index] = normalizePost(updated, state.posts[index]);
        }
      })
      .addCase(updatePost.rejected, (state, action) => {
        state.submitting = false;
        state.error = action.error.message || "Failed to update post";
      })
      .addCase(deletePost.fulfilled, (state, action) => {
        state.posts = state.posts.filter(
          (p) => String(p.id) !== String(action.payload)
        );
      })
      .addCase(deletePost.rejected, (state, action) => {
        state.error = action.error.message || "Failed to delete post";
      })
      .addCase(addComment.fulfilled, (state, action) => {
        const { postId, comment } = action.payload;
        const post = state.posts.find((p) => String(p.id) === String(postId));
        if (post) {
          if (!post.comments) post.comments = [];
          post.comments.unshift(comment);
        }
      })
      .addCase(deleteComment.fulfilled, (state, action) => {
        const { postId, commentId } = action.payload;
        const post = state.posts.find((p) => String(p.id) === String(postId));
        if (post && Array.isArray(post.comments)) {
          post.comments = post.comments.filter(
            (c) => String(c.id) !== String(commentId)
          );
        }
      })
      .addCase(reactToPost.fulfilled, (state, action) => {
        const updated = action.payload;
        const index = state.posts.findIndex(
          (p) => String(p.id) === String(updated.id)
        );
        if (index !== -1) {
          state.posts[index] = normalizePost(updated, state.posts[index]);
        }
      })
      .addCase(toggleBookmarkPost.fulfilled, (state, action) => {
        const { postId, bookmarked } = action.payload;
        const post = state.posts.find((p) => String(p.id) === String(postId));
        if (post) {
          post.bookmarked = bookmarked;
        }
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.posts = state.posts.map((p) => ({
          ...p,
          likedByMe: false,
          dislikedByMe: false,
          bookmarked: false,
        }));
      });
  },
});

export const postActions = postSlice.actions;
export default postSlice;
