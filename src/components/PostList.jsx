import { useContext } from "react";
import Post from "./Post";
import WelcomeMessage from "./WelcomeMessage";
import LoadingSpinner from "./LoadingSpinner";
import { useLoaderData } from "react-router-dom";
import {useSelector,useDispatch} from 'react-redux'
import { useEffect } from "react";
import { postActions } from "../store/PostSlice";

const PostList = () => {
  // const { fetching } = useContext(PostListContext);
  // const PostListRed = useLoaderData();
  const dispatch = useDispatch()
  const fetching = useSelector(state=>state.posts.fetching)
  const posts = useSelector(state=>state.posts.posts)

  useEffect(()=>{
    dispatch(postActions.setFetching(true));
    fetch("https://dummyjson.com/posts")
    .then(res=>res.json())
    .then((data)=>{
      dispatch(postActions.initialPost(data.posts ))
      dispatch(postActions.setFetching(false))
    })
  },[dispatch])

  return (
    <>
      {fetching && <LoadingSpinner />}
      {!fetching && posts.length === 0 && <WelcomeMessage />}
      {!fetching &&
        posts.map((post) => <Post key={post.id} post={post}></Post>)}
    </>
  );
};  

// export const postLoader = async ()=>{
//   const response = await fetch("https://dummyjson.com/posts")
//   const data = await response.json()

//   return data.posts;
// }

export default PostList;
