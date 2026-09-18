import { useContext } from "react";
import { FcLike } from "react-icons/fc";
import { useNavigate, useNavigation } from "react-router-dom";
import { useDispatch } from "react-redux";
import { postActions } from "../store/PostSlice";

const Post = ({ post }) => {
  
  const navigate = useNavigate()

  // const { deletePost } = useContext(PostListContext);
  // const { handleLike } = useContext(PostListContext);
  const dispatch = useDispatch()

  return (
    <>
      <div className="card" style={{ width: "18rem" }}>
        <button
          type="button"
          className="btn position-relative"
          onClick={() => dispatch(postActions.deletePost(post.id))}
        >
          <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger">
            Delete
          </span>
        </button>
        <div className="card-body">
          <h5 className="card-title">{post.title}</h5>
          <p className="card-text">{post.body}</p>
          {post.tags.map((tag) => (
            <a key={tag} href="#" className="btn btn-primary">
              {tag}
            </a>
          ))}
        </div>
        <button
          type="button"
          className="btn position-relative like"
          onClick={() => {
            dispatch(postActions.likePost(post.id));
          }}
        >
          <FcLike />
          <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger">
            {post.reactions.likes}
          </span>
        </button>
        <button
          type="button"
          className="btn position-relative"
          onClick={() => {
            navigate(`/posts/${post.id}`)
          }}
        >
          Details
        </button>
        <div className="alert alert-success" role="alert">
          <h5 className="alert-heading">Views : {post.views}</h5>
        </div>
      </div>
    </>
  );
};

export default Post;
