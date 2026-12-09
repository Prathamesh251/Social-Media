import { configureStore } from "@reduxjs/toolkit";
import postSlice from "./PostSlice";
import authSlice from "./AuthSlice";
import uiSlice from "./uiSlice";
import { apiSlice } from "./apiSlice";

const postListStore = configureStore({
  reducer: {
    posts: postSlice.reducer,
    auth: authSlice.reducer,
    ui: uiSlice.reducer,
    [apiSlice.reducerPath]: apiSlice.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(apiSlice.middleware),
});

export default postListStore;
