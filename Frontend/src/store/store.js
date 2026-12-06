import { configureStore } from "@reduxjs/toolkit";
import postSlice from "./PostSlice";
import authSlice from "./AuthSlice";
import uiSlice from "./uiSlice";

const postListStore = configureStore({
  reducer: {
    posts: postSlice.reducer,
    auth: authSlice.reducer,
    ui: uiSlice.reducer,
  },
});

export default postListStore;
