import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./routes/App.jsx";
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap-icons/font/bootstrap-icons";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import CreatePost, { createPostAction } from "./components/CreatePost.jsx";
import PostList from "./components/PostList.jsx";
import PostDetails, { postDetailsLoader } from "./components/PostDetails.jsx";
import {Provider} from 'react-redux'
import postListStore from "./store/store.js";

const router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
    children: [
      { path: "/", element: <PostList /> },
      {
        path: "/create-post",
        element: <CreatePost />,
        action: createPostAction,
      },
      {
        path:'/posts/:postId',
        element:<PostDetails/>,
        loader: postDetailsLoader,
      }
    ],
  },
]);

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Provider store={postListStore}>
      <RouterProvider router={router} />
    </Provider>
  </StrictMode>,
);
