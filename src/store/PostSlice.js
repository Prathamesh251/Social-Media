import { createSlice,createAsyncThunk } from "@reduxjs/toolkit";

export const fetchPosts = createAsyncThunk(
  'posts/fetchposts', async ()=>{
      const response = await fetch("https://dummyjson.com/posts")
      // console.log(response)
      if (!response.ok) {
        throw new Error(
          "Failed to fetch post"
        );
      }
      const data = await response.json();
      console.log(data)
      return data.posts
  }
)

const postSlice = createSlice({
  name: "posts",
  initialState: {
    posts:[],
    fetching:false,
    error:null,
  },

  reducers: {
    addPost:(state,action)=>{
      state.posts.unshift(action.payload);
    },
    deletePost:(state,action)=>{
      state.posts = state.posts.filter(
        post => post.id !== action.payload
      )},
    likePost:(state,action)=>{
      const post = state.posts.find(
        post => post.id === action.payload
      );
      if (post) {
        post.reactions.likes++;
      }
    },
      setFetching: (state, action) => {
        state.fetching = action.payload;
      },
    },

    extraReducers: (builder) => {
      builder
        .addCase(
          fetchPosts.pending,
          (state) => {
            state.fetching = true;
            state.error = null;
          }
        )

        .addCase(
          fetchPosts.fulfilled,
          (state, action) => {
            state.fetching = false;
            state.posts = action.payload;
          }
        )

        .addCase(
          fetchPosts.rejected,
          (state, action) => {
            state.fetching = false;
            state.error = action.error.message;
          }
        );
    },
  });

export const postActions = postSlice.actions
export default postSlice;