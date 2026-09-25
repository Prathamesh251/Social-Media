import Post from "./Post";
import WelcomeMessage from "./WelcomeMessage";
import LoadingSpinner from "./LoadingSpinner";
import { useSelector, useDispatch } from "react-redux";
import { useEffect } from "react";
import { fetchPosts } from "../store/PostSlice";

const PostList = () => {
  const dispatch = useDispatch();
  const fetching = useSelector((state) => state.posts.fetching);
  const posts = useSelector((state) => state.posts.posts);
  const error = useSelector((state) => state.posts.error);

  useEffect(() => {
    dispatch(fetchPosts());
  }, [dispatch]);

  if (fetching) {
    return <LoadingSpinner />;
  }
  if (error) {
    return <p>{error}</p>;
  }
  if (posts.length === 0) {
    return <WelcomeMessage />;
  }

  return (
    <>
      {posts.map((post) => (
        <Post key={post.id} post={post}></Post>
      ))}
    </>
  );
};

export const postLoader = async ()=>{
  const response = await fetch("https://dummyjson.com/posts")
  const data = await response.json()

  return data.posts;
}

export default PostList;
