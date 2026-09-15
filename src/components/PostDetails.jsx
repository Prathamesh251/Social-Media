import { useLoaderData } from "react-router-dom";

const PostDetails = () => {
  const post = useLoaderData();

  return (
    <div>
      <h2>{post.title}</h2>

      <p>{post.body}</p>

      <p>
        Likes: {post.reactions.likes}
      </p>

      <p>
        Views: {post.views}
      </p>

      <p>
        User ID: {post.userId}
      </p>

      <p>
        Tags: {post.tags.join(", ")}
      </p>
    </div>
  );
};

export const postDetailsLoader = async (data)=>{
  const response = await fetch(
    `https://dummyjson.com/posts/${data.params.postId}`
  );

  const post = response.json()
  
  return post;
}

export default PostDetails;