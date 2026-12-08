import { POSTS_API_URL } from "../config/env";

export const postDetailsLoader = async ({ params }) => {
  try {
    const response = await fetch(`${POSTS_API_URL}/${params.postId}`, {
      credentials: "include",
    });
    if (!response.ok) {
      return null;
    }
    const post = await response.json();
    return {
      ...post,
      id: post.id || post._id,
    };
  } catch {
    return null;
  }
};
