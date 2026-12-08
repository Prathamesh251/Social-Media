import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { NavLink, Outlet } from "react-router-dom";
import { FiStar, FiBookmark, FiPlus, FiUser } from "react-icons/fi";
import Header from "../components/Header";
import Sidebar from "../components/Sidebar";
import Footer from "../components/Footer";
import AuthModal from "../components/AuthModal";
import ToastContainer from "../components/ToastContainer";
import { postActions } from "../store/PostSlice";
import { fetchCurrentUser } from "../store/AuthSlice";
import "./App.css";

function App() {
  const dispatch = useDispatch();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const theme = useSelector((state) => state.ui.theme);
  const feedFilter = useSelector((state) => state.posts.feedFilter);

  useEffect(() => {
    dispatch(fetchCurrentUser());
  }, [dispatch]);

  useEffect(() => {
    document.documentElement.setAttribute("data-bs-theme", theme);
  }, [theme]);

  return (
    <div className="AppContainer">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="AppContent">
        <Header onToggleSidebar={() => setSidebarOpen((prev) => !prev)} />
        <main className="AppMain">
          <Outlet />
        </main>
        <Footer />
      </div>

      {/* Floating Bottom Dock for Mobile (inspired by reference) */}
      <nav className="mobile-dock d-lg-none" aria-label="Quick navigation">
        <NavLink
          to="/"
          end
          onClick={() => dispatch(postActions.setFeedFilter("all"))}
          className={({ isActive }) =>
            `dock-btn ${isActive && feedFilter === "all" ? "active" : ""}`
          }
          aria-label="Feed"
        >
          <FiStar size={18} />
        </NavLink>
        <NavLink
          to="/"
          onClick={() => dispatch(postActions.setFeedFilter("saved"))}
          className={`dock-btn ${feedFilter === "saved" ? "active" : ""}`}
          aria-label="Saved posts"
        >
          <FiBookmark size={18} />
        </NavLink>
        <NavLink
          to="/create-post"
          className={({ isActive }) => `dock-btn ${isActive ? "active" : ""}`}
          aria-label="Create post"
        >
          <FiPlus size={20} />
        </NavLink>
        <NavLink
          to="/profile"
          className={({ isActive }) => `dock-btn ${isActive ? "active" : ""}`}
          aria-label="Profile"
        >
          <FiUser size={18} />
        </NavLink>
      </nav>

      <AuthModal />
      <ToastContainer />
    </div>
  );
}

export default App;
