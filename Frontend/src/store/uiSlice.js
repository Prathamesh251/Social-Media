import { createSlice } from "@reduxjs/toolkit";

const THEME_KEY = "pulse_theme";

const getInitialTheme = () => {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "dark" || saved === "light") return saved;
  } catch {
    // ignore
  }
  return "light";
};

const uiSlice = createSlice({
  name: "ui",
  initialState: {
    theme: getInitialTheme(),
    authModal: {
      open: false,
      mode: "login", // "login" | "signup"
    },
    toasts: [],
  },
  reducers: {
    toggleTheme: (state) => {
      state.theme = state.theme === "light" ? "dark" : "light";
      try {
        localStorage.setItem(THEME_KEY, state.theme);
      } catch {
        // ignore
      }
    },
    openAuthModal: (state, action) => {
      state.authModal = {
        open: true,
        mode: action.payload || "login",
      };
    },
    closeAuthModal: (state) => {
      state.authModal.open = false;
    },
    addToast: (state, action) => {
      const { message, type = "success" } = action.payload;
      state.toasts.push({
        id: Date.now() + Math.random(),
        message,
        type,
      });
    },
    removeToast: (state, action) => {
      state.toasts = state.toasts.filter((t) => t.id !== action.payload);
    },
  },
});

export const uiActions = uiSlice.actions;
export default uiSlice;
