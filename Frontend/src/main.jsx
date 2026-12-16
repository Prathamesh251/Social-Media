import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { Provider } from "react-redux";
import "bootstrap/dist/css/bootstrap.min.css";
import App from "./routes/App.jsx";
import CreatePost from "./components/CreatePost.jsx";
import PostList from "./components/PostList.jsx";
import PostDetails from "./components/PostDetails.jsx";
import { postDetailsLoader } from "./routes/loaders.js";
import Profile from "./components/Profile.jsx";
import Messages from "./components/Messages.jsx";
import Communities from "./components/Communities.jsx";
import CommunityDetails from "./components/CommunityDetails.jsx";
import Settings from "./components/Settings.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import postListStore from "./store/store.js";

const router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
    children: [
      { path: "/", element: <PostList /> },
      { path: "/saved", element: <PostList /> },
      {
        path: "/create-post",
        element: (
          <ProtectedRoute>
            <CreatePost />
          </ProtectedRoute>
        ),
      },
      {
        path: "/edit-post/:postId",
        element: (
          <ProtectedRoute>
            <CreatePost />
          </ProtectedRoute>
        ),
      },
      {
        path: "/posts/:postId",
        element: <PostDetails />,
        loader: postDetailsLoader,
      },
      {
        path: "/profile",
        element: (
          <ProtectedRoute>
            <Profile />
          </ProtectedRoute>
        ),
      },
      {
        path: "/profile/:username",
        element: <Profile />,
      },
      {
        path: "/messages",
        element: (
          <ProtectedRoute>
            <Messages />
          </ProtectedRoute>
        ),
      },
      {
        path: "/communities",
        element: <Communities />,
      },
      {
        path: "/communities/:slug",
        element: <CommunityDetails />,
      },
      {
        path: "/settings",
        element: (
          <ProtectedRoute>
            <Settings />
          </ProtectedRoute>
        ),
      },
    ],
  },
]);

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Provider store={postListStore}>
      <RouterProvider router={router} />
    </Provider>
  </StrictMode>
);
