import { createSlice,createAsyncThunk } from "@reduxjs/toolkit";
import { act } from "react";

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

export const createPost = createAsyncThunk(
  '/posts/createPost', async(postData)=>{
    const response = await fetch('https://dummyjson.com/posts/add',{
      method:'POST',
      headers:{
        'Content-Type':'application/json',
      },
      body:JSON.stringify(postData),
    })

    if(!response.ok){
      throw new error("Failed to create Post")
    }

    const data = await response.json();

    return data
  }
)

export const deletePost = createAsyncThunk(
  "posts/deletePost",

  async (postId) => {
    const response = await fetch(
      `https://dummyjson.com/posts/${postId}`,
      {
        method: "DELETE",
      }
    );

    if (!response.ok) {
      throw new Error("Failed to delete post");
    }

    const data = await response.json();

    return data;
  }
);

const postSlice = createSlice({
  name: "posts",
  initialState: {
    posts:[],
    fetching:false,
    error:null,
  },

  reducers: {
    likePost:(state,action)=>{
      const post = state.posts.find(
        post => post.id === action.payload
      );
      if (post) {
        post.reactions.likes++;
      }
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
        )

        .addCase(
          createPost.pending,(state,action)=>{
            state.fetching=true;
            state.error=null;
          }
        )
        .addCase(
          createPost.fulfilled,(state,action)=>{
            console.log(action.payload)
            state.fetching=false;
            state.error=null;
          }
        )
        .addCase(createPost.rejected,(state,action)=>{
          state.fetching=false;
          state.error=action.error.message;
        })
        .addCase(deletePost.pending,(state,action)=>{
          state.fetching=true;
          state.error=null;
        })
        .addCase(deletePost.fulfilled,(state,action)=>{
          state.fetching=false;
          state.error=null;
        })
        .addCase(deletePost.rejected,(state,action)=>{
          state.fetching=false;
          state.error=action.error.message;
        })
    },
  });

export const postActions = postSlice.actions
export default postSlice;