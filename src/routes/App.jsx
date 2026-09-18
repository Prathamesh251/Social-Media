import Header from "../components/Header";
import Sidebar from "../components/Sidebar";
import Footer from "../components/Footer";
import CreatePost from "../components/CreatePost";
import "./App.css";
import PostList from "../components/PostList";
import { useState } from "react";
  import {Outlet} from 'react-router-dom'

  function App() {
    const [selectedTab, setSelectedTab] = useState("home");

    return (
      <div className="AppContainer">
        <Sidebar
          className="AppSidebar"
          selectedTab={selectedTab}
          setSelectedTab={setSelectedTab}
        />
        <div className="AppContent">
          <Header />
          <Outlet></Outlet>
          <Footer />
        </div>
      </div>
    );
  }

  export default App;
