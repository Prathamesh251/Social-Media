import { useContext } from "react";
import Post from "./Post";
import { PostListContext } from "../store/post-list-store";
import WelcomeMessage from "./WelcomeMessage";
import LoadingSpinner from "./LoadingSpinner";
import { useLoaderData } from "react-router-dom";

const PostList = () => {
  const { fetching } = useContext(PostListContext);
  const PostListRed = useLoaderData();

  return (
    <>
      {fetching && <LoadingSpinner />}
      {!fetching && PostListRed.length === 0 && <WelcomeMessage />}
      {!fetching &&
        PostListRed.map((post) => <Post key={post.id} post={post}></Post>)}
    </>
  );
};

export const postLoader = async ()=>{
  const response = await fetch("https://dummyjson.com/posts")
  const data = await response.json()

  return data.posts;
}

export default PostList;
