import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { AUTH_API_URL, USERS_API_URL } from "../config/env";

export const fetchCurrentUser = createAsyncThunk(
  "auth/fetchCurrentUser",
  async (_, { rejectWithValue }) => {
    try {
      let response = await fetch(`${AUTH_API_URL}/me`, {
        credentials: "include",
      });

      if (response.status === 401) {
        const refreshRes = await fetch(`${AUTH_API_URL}/refresh`, {
          method: "POST",
          credentials: "include",
        });
        if (refreshRes.ok) {
          response = await fetch(`${AUTH_API_URL}/me`, {
            credentials: "include",
          });
        }
      }

      if (!response.ok) {
        return rejectWithValue(null);
      }

      const data = await response.json();
      return { ...data.user, isAuthenticated: true };
    } catch {
      return rejectWithValue(null);
    }
  }
);

export const registerUser = createAsyncThunk(
  "auth/registerUser",
  async ({ name, username, email, password, bio }, { rejectWithValue }) => {
    try {
      const response = await fetch(`${AUTH_API_URL}/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ name, username, email, password, bio }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        return rejectWithValue(data.message || "Registration failed");
      }

      return { ...data.user, isAuthenticated: true };
    } catch {
      return rejectWithValue("Network error while registering");
    }
  }
);

export const loginUser = createAsyncThunk(
  "auth/loginUser",
  async ({ email, password }, { rejectWithValue }) => {
    try {
      const response = await fetch(`${AUTH_API_URL}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        return rejectWithValue(data.message || "Invalid email or password");
      }

      return { ...data.user, isAuthenticated: true };
    } catch {
      return rejectWithValue("Network error while signing in");
    }
  }
);

export const logoutUser = createAsyncThunk("auth/logoutUser", async () => {
  await fetch(`${AUTH_API_URL}/logout`, {
    method: "POST",
    credentials: "include",
  }).catch(() => {});
  return null;
});

export const updateUserProfile = createAsyncThunk(
  "auth/updateUserProfile",
  async ({ name, bio }, { rejectWithValue }) => {
    try {
      const response = await fetch(`${USERS_API_URL}/me`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ name, bio }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        return rejectWithValue(data.message || "Failed to update profile");
      }

      return { ...data.user, isAuthenticated: true };
    } catch {
      return rejectWithValue("Network error while updating profile");
    }
  }
);

const authSlice = createSlice({
  name: "auth",
  initialState: {
    user: null,
    isAuthenticated: false,
    checkingSession: true,
    loading: false,
    error: null,
  },
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    updateProfile: (state, action) => {
      if (state.user) {
        state.user = {
          ...state.user,
          ...action.payload,
        };
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCurrentUser.pending, (state) => {
        state.checkingSession = true;
      })
      .addCase(fetchCurrentUser.fulfilled, (state, action) => {
        state.checkingSession = false;
        state.user = action.payload;
        state.isAuthenticated = true;
      })
      .addCase(fetchCurrentUser.rejected, (state) => {
        state.checkingSession = false;
        state.user = null;
        state.isAuthenticated = false;
      })
      .addCase(registerUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload;
        state.isAuthenticated = true;
        state.error = null;
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Registration failed";
      })
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload;
        state.isAuthenticated = true;
        state.error = null;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Sign in failed";
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.user = null;
        state.isAuthenticated = false;
        state.error = null;
      })
      .addCase(updateUserProfile.fulfilled, (state, action) => {
        state.user = action.payload;
      });
  },
});

export const authActions = authSlice.actions;
export default authSlice;
