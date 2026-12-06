export const postDetailsLoader = async ({ params }) => {
  if (Number(params.postId) > 251) {
    return null;
  }
  const response = await fetch(`https://dummyjson.com/posts/${params.postId}`);
  if (!response.ok) {
    return null;
  }
  return await response.json();
};
