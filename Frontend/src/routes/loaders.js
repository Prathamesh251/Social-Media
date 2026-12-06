const API_BASE = `${import.meta.env.VITE_API_BASE_URL || ""}/api/posts`;

export const postDetailsLoader = async ({ params }) => {
  try {
    const response = await fetch(`${API_BASE}/${params.postId}`);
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
