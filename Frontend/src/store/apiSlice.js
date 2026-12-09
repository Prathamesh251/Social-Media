import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { API_BASE_URL } from "../config/env";

export const apiSlice = createApi({
  reducerPath: "api",
  baseQuery: fetchBaseQuery({
    baseUrl: API_BASE_URL,
    credentials: "include",
  }),
  tagTypes: ["Post", "User", "Activity"],
  endpoints: (builder) => ({
    getPostLikes: builder.query({
      query: (postId) => `/api/posts/${postId}/likes`,
      providesTags: (_result, _error, postId) => [{ type: "Post", id: postId }],
    }),
    getUserProfile: builder.query({
      query: (username) => `/api/users/${username}`,
      providesTags: (_result, _error, username) => [
        { type: "User", id: username },
      ],
    }),
    getUserConnections: builder.query({
      query: ({ username, type }) => `/api/users/${username}/${type}`,
    }),
    getMyActivity: builder.query({
      query: () => "/api/users/me/activity",
      providesTags: ["Activity"],
    }),
    searchUsers: builder.query({
      query: (q) => `/api/users/search?q=${encodeURIComponent(q)}`,
    }),
  }),
});

export const {
  useGetPostLikesQuery,
  useGetUserProfileQuery,
  useGetUserConnectionsQuery,
  useGetMyActivityQuery,
  useSearchUsersQuery,
} = apiSlice;
