import { createSlice } from "@reduxjs/toolkit";

const postSlice = createSlice({
  name: "posts",
  initialState: {
    posts:[],
    fetching:false,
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
    initialPost:(state,action)=>{
      state.posts = action.payload;
    },
    setFetching: (state, action) => {
      state.fetching = action.payload;
    },
  }
});


export const postActions = postSlice.actions
export default postSlice;

// const PostListReducer = (currPostList, action) => {
//   let newPostList = currPostList;
//   if (action.type === "DELETE_POST") {
//     newPostList = currPostList.filter((post) => post.id !== action.payload.id);
//   }
//   if (action.type === "ADD_POST") {
//     newPostList = [action.payload, ...currPostList];
//   }
//   if (action.type === "LIKE_POST") {
//     newPostList = currPostList.map((post) =>
//       post.id === action.payload.id
//         ? {
//             ...post,
//             reactions: {
//               likes: Number(post.reactions.likes) + 1,
//               dislikes: post.reactions.dislikes,
//             },
//           }
//         : post,
//     );
//   }
//   if (action.type === "INITIAL_POSTS") {
//     newPostList = action.payload;
//   }
//   return newPostList;
// };