import { createContext, useEffect, useReducer, useState } from "react";
import { useNavigate } from "react-router-dom";

const PostListReducer = (currPostList, action) => {
  let newPostList = currPostList;
  if (action.type === "DELETE_POST") {
    newPostList = currPostList.filter((post) => post.id !== action.payload.id);
  }
  if (action.type === "ADD_POST") {
    newPostList = [action.payload, ...currPostList];
  }
  if (action.type === "LIKE_POST") {
    newPostList = currPostList.map((post) =>
      post.id === action.payload.id
        ? {
            ...post,
            reactions: {
              likes: Number(post.reactions.likes) + 1,
              dislikes: post.reactions.dislikes,
            },
          }
        : post,
    );
  }
  if (action.type === "INITIAL_POSTS") {
    newPostList = action.payload;
  }
  return newPostList;
};

export const PostListContext = createContext({
  PostListRed: [],
  addPost: () => {},
  deletePost: () => {},
  handleLike: () => {},
  handleGetInitialPosts: () => {},
  fetching: "",
});

const PostListProvider = ({ children }) => {
  const [PostListRed, dispatchPostListRed] = useReducer(
    PostListReducer,
    // DEFAULT_POST,
    [],
  );

  const [fetching, setFetching] = useState();

  // useEffect(() => {
  //   const controller = new AbortController();
  //   const signal = controller.signal;
  //   console.log("useEffect start");
  //   setFetching(true);
  //   fetch("https://dummyjson.com/posts", { signal })
  //     .then((res) => res.json())
  //     .then((obj) => {
  //       console.log(obj.posts);
  //       dispatchPostListRed({
  //         type: "INITIAL_POSTS",
  //         payload: obj.posts,
  //       });
  //       setFetching(false);
  //     });

  //   return () => {
  //     console.log("cleanup executed");
  //     controller.abort();
  //   };
  // }, []);

  const navigate = useNavigate();

  // const addPost = (
  //   event,
  //   titleElement,
  //   bodyElement,
  //   reactionsElement,
  //   userIdElement,
  //   tagsElement,
  //   viewsElement,
  // ) => {
  //   event.preventDefault();
  //   const title = titleElement.current.value;
  //   const body = bodyElement.current.value;
  //   const reactions = reactionsElement.current.value;
  //   const userId = userIdElement.current.value;
  //   const hashtag = tagsElement.current.value;
  //   const views = viewsElement.current.value;
  //   const tags = hashtag.split(" ");
  //   titleElement.current.value = "";
  //   bodyElement.current.value = "";
  //   reactionsElement.current.value = "";
  //   userIdElement.current.value = "";
  //   tagsElement.current.value = "";
  //   viewsElement.current.value = "";
  //   console.log(hashtag);
  //   console.log(tags);

  //   const postdata = {
  //     title,
  //     body,
  //     reactions: {
  //       likes: reactions,
  //       dislikes: 0,
  //     },
  //     userId,
  //     tags,
  //     views,
  //   };

  //   fetch("https://dummyjson.com/posts/add", {
  //     method: "POST",
  //     headers: { "Content-Type": "application/json" },
  //     body: JSON.stringify(postdata),
  //   })
  //     .then((res) => res.json())
  //     .then((createdpost) => {
  //       console.log("Event Add");
  //       dispatchPostListRed({
  //         type: "ADD_POST",
  //         payload: createdpost,
  //       });
  //       navigate('/');
  //     });
  // };

  const deletePost = (post) => {
    dispatchPostListRed({
      type: "DELETE_POST",
      payload: post,
    });
    console.log("Delete Post Clicked: ", post);
  };

  const handleLike = (post) => {
    console.log("Like : ", post);
    dispatchPostListRed({
      type: "LIKE_POST",
      payload: post,
    });
  };

  return (
    <PostListContext.Provider
      value={{
        PostListRed,
        // addPost,
        deletePost,
        handleLike,
        fetching,
      }}
    >
      {children}
    </PostListContext.Provider>
  );
};

// const DEFAULT_POST = [
//   {
//     id: 1,
//     title: "1st Post",
//     body: "my first post",
//     reactions: "7",
//     userId: "user-1",
//     tags: ["1st", " New", "Exploring"],
//   },
//   {
//     id: 2,
//     title: "2nd Post",
//     body: "my 2nd post",
//     reactions: "4",
//     userId: "user-2",
//     tags: ["2nd", "trend"],
//   },
// ];



export default PostListProvider;