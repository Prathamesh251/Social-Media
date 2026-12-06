import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { Outlet } from "react-router-dom";
import Header from "../components/Header";
import Sidebar from "../components/Sidebar";
import Footer from "../components/Footer";
import AuthModal from "../components/AuthModal";
import ToastContainer from "../components/ToastContainer";
import "./App.css";

function App() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const theme = useSelector((state) => state.ui.theme);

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
      <AuthModal />
      <ToastContainer />
    </div>
  );
}

export default App;
