import { createSlice } from "@reduxjs/toolkit";

const STORAGE_KEY = "pulse_user";

const loadSavedUser = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const savedUser = loadSavedUser();

const authSlice = createSlice({
  name: "auth",
  initialState: {
    user: savedUser || {
      id: 1,
      name: "Alex Rivera",
      username: "alexrivera",
      email: "alex@pulse.social",
      bio: "Frontend builder, coffee enthusiast, sharing thoughts on React & web design.",
      isAuthenticated: false,
    },
  },
  reducers: {
    login: (state, action) => {
      const { email, name, username } = action.payload;
      const derivedName =
        name?.trim() ||
        (email ? email.split("@")[0].replace(/[._-]/g, " ") : "Alex Rivera");
      const derivedUsername =
        username?.trim() ||
        derivedName.toLowerCase().replace(/\s+/g, "") ||
        "alexrivera";

      state.user = {
        id: state.user?.id || 1,
        name: derivedName.replace(/\b\w/g, (c) => c.toUpperCase()),
        username: derivedUsername,
        email: email || "alex@pulse.social",
        bio:
          state.user?.bio ||
          "Sharing ideas, stories, and discussions on Pulse.",
        isAuthenticated: true,
      };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state.user));
      } catch {
        // ignore storage errors
      }
    },
    logout: (state) => {
      state.user = {
        ...state.user,
        isAuthenticated: false,
      };
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch {
        // ignore storage errors
      }
    },
    updateProfile: (state, action) => {
      state.user = {
        ...state.user,
        ...action.payload,
      };
      if (state.user.isAuthenticated) {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(state.user));
        } catch {
          // ignore storage errors
        }
      }
    },
  },
});

export const authActions = authSlice.actions;
export default authSlice;
