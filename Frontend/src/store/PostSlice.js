import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";

const API_BASE = "https://dummyjson.com/posts";

export const fetchPosts = createAsyncThunk("posts/fetchPosts", async () => {
  const response = await fetch(`${API_BASE}?limit=20`);
  if (!response.ok) {
    throw new Error("Failed to fetch posts");
  }
  const data = await response.json();
  return data.posts.map((post) => ({
    ...post,
    createdAt: post.createdAt || new Date(Date.now() - post.id * 3600000).toISOString(),
    comments: [],
    commentsLoaded: false,
    likedByMe: false,
    dislikedByMe: false,
    bookmarked: false,
  }));
});

export const fetchPostComments = createAsyncThunk(
  "posts/fetchPostComments",
  async (postId) => {
    const response = await fetch(`${API_BASE}/${postId}/comments`);
    if (!response.ok) {
      return { postId, comments: [] };
    }
    const data = await response.json();
    return { postId, comments: data.comments || [] };
  }
);

export const createPost = createAsyncThunk(
  "posts/createPost",
  async (postData) => {
    const response = await fetch(`${API_BASE}/add`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(postData),
    });

    if (!response.ok) {
      throw new Error("Failed to create post");
    }

    const data = await response.json();
    return {
      ...postData,
      ...data,
      id: Date.now(),
      createdAt: new Date().toISOString(),
      comments: [],
      commentsLoaded: true,
      likedByMe: false,
      dislikedByMe: false,
      bookmarked: false,
    };
  }
);

export const updatePost = createAsyncThunk(
  "posts/updatePost",
  async ({ id, updates }) => {
    // DummyJSON only has posts 1..251; locally created posts use Date.now() IDs
    if (Number(id) <= 251) {
      const response = await fetch(`${API_BASE}/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      if (!response.ok) {
        throw new Error("Failed to update post");
      }
    }
    return { id, updates };
  }
);

export const deletePost = createAsyncThunk(
  "posts/deletePost",
  async (postId) => {
    if (Number(postId) <= 251) {
      const response = await fetch(`${API_BASE}/${postId}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        throw new Error("Failed to delete post");
      }
    }
    return postId;
  }
);

const postSlice = createSlice({
  name: "posts",
  initialState: {
    posts: [],
    hasFetched: false,
    fetching: false,
    submitting: false,
    error: null,
    searchQuery: "",
    selectedTag: null,
    sortBy: "latest", // latest | likes | views
    feedFilter: "all", // all | saved | mine
  },

  reducers: {
    toggleLike: (state, action) => {
      const post = state.posts.find((p) => String(p.id) === String(action.payload));
      if (!post) return;
      if (!post.reactions) post.reactions = { likes: 0, dislikes: 0 };

      if (post.likedByMe) {
        post.likedByMe = false;
        post.reactions.likes = Math.max(0, (post.reactions.likes || 0) - 1);
      } else {
        post.likedByMe = true;
        post.reactions.likes = (post.reactions.likes || 0) + 1;
        if (post.dislikedByMe) {
          post.dislikedByMe = false;
          post.reactions.dislikes = Math.max(0, (post.reactions.dislikes || 0) - 1);
        }
      }
    },
    toggleDislike: (state, action) => {
      const post = state.posts.find((p) => String(p.id) === String(action.payload));
      if (!post) return;
      if (!post.reactions) post.reactions = { likes: 0, dislikes: 0 };

      if (post.dislikedByMe) {
        post.dislikedByMe = false;
        post.reactions.dislikes = Math.max(0, (post.reactions.dislikes || 0) - 1);
      } else {
        post.dislikedByMe = true;
        post.reactions.dislikes = (post.reactions.dislikes || 0) + 1;
        if (post.likedByMe) {
          post.likedByMe = false;
          post.reactions.likes = Math.max(0, (post.reactions.likes || 0) - 1);
        }
      }
    },
    toggleBookmark: (state, action) => {
      const post = state.posts.find((p) => String(p.id) === String(action.payload));
      if (post) {
        post.bookmarked = !post.bookmarked;
      }
    },
    addComment: (state, action) => {
      const { postId, body, user } = action.payload;
      const post = state.posts.find((p) => String(p.id) === String(postId));
      if (!post) return;
      if (!post.comments) post.comments = [];
      post.comments.unshift({
        id: Date.now(),
        body,
        postId,
        likes: 0,
        user: {
          id: user?.id || 1,
          username: user?.username || "guest",
          fullName: user?.name || "Guest User",
        },
        createdAt: new Date().toISOString(),
      });
    },
    incrementViews: (state, action) => {
      const post = state.posts.find((p) => String(p.id) === String(action.payload));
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
      .addCase(fetchPosts.pending, (state) => {
        state.fetching = true;
        state.error = null;
      })
      .addCase(fetchPosts.fulfilled, (state, action) => {
        state.fetching = false;
        state.hasFetched = true;
        state.posts = action.payload;
      })
      .addCase(fetchPosts.rejected, (state, action) => {
        state.fetching = false;
        state.error = action.error.message || "Failed to fetch posts";
      })
      .addCase(fetchPostComments.fulfilled, (state, action) => {
        const { postId, comments } = action.payload;
        const post = state.posts.find((p) => String(p.id) === String(postId));
        if (post && !post.commentsLoaded) {
          post.comments = comments;
          post.commentsLoaded = true;
        }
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
        const { id, updates } = action.payload;
        const index = state.posts.findIndex((p) => String(p.id) === String(id));
        if (index !== -1) {
          state.posts[index] = {
            ...state.posts[index],
            ...updates,
          };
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
      });
  },
});

export const postActions = postSlice.actions;
export default postSlice;
