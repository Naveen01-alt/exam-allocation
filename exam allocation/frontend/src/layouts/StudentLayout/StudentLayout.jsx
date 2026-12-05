import React, { useState } from "react";
import { Outlet } from "react-router-dom";
import Navbar from "../../components/Navbar/Navbar";
import StudentSidebar from "../../components/StudentSidebar/StudentSidebar";
import "./StudentLayout.css";

const StudentLayout = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);
  const closeSidebar = () => setIsSidebarOpen(false);

  return (
    <div className="student-layout">
      {/* We reuse the same Navbar for consistency */}
      <Navbar toggleSidebar={toggleSidebar} />
      
      <div className="layout-body">
        <StudentSidebar isOpen={isSidebarOpen} closeSidebar={closeSidebar} />

       
        <main className="main-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default StudentLayout;