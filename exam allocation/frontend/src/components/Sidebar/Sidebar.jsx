import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import "./Sidebar.css";
import { 
  FaHome, 
  FaBuilding, 
  FaClipboardList,
  FaSignOutAlt,
  FaFileAlt
} from "react-icons/fa";

const Sidebar = ({ isOpen, closeSidebar }) => {
  const navigate = useNavigate();

  const menuItems = [
    { path: "/admin", name: "Command Dashboard", icon: <FaHome /> },
    { path: "/admin/exam-records", name: "Exam Seating Records", icon: <FaClipboardList /> },
    { path: "/admin/halls", name: "Manage Halls", icon: <FaBuilding /> },
  ];

  const handleLogout = () => {
    navigate("/login");
  };

  return (
    <>
      {isOpen && <div className="sidebar-overlay" onClick={closeSidebar}></div>}

      <aside className={`sidebar ${isOpen ? "open" : ""}`}>
        <div className="sidebar-content">
          
          <div className="sidebar-menu">
            <span className="menu-label">Admin Control</span>
            <ul className="menu-list">
              {menuItems.map((item, index) => (
                <li key={index} className="menu-item">
                  <NavLink 
                    to={item.path} 
                    end={item.path === "/admin"}
                    className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}
                    onClick={closeSidebar}
                  >
                    <span className="nav-icon">{item.icon}</span>
                    <span className="nav-text">{item.name}</span>
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>

          <div className="sidebar-bottom">
            <ul className="menu-list">
              <li className="menu-item">
                <NavLink to="/student/profile" className="nav-link" onClick={closeSidebar}>
                  <span className="nav-icon"><FaFileAlt /></span>
                  <span className="nav-text">Switch to Student View</span>
                </NavLink>
              </li>
              <li className="menu-item mt-auto">
                <button 
                  className="nav-link logout-btn" 
                  onClick={handleLogout}
                  style={{ background: "none", border: "none", width: "100%", cursor: "pointer", textAlign: "left" }}
                >
                  <span className="nav-icon"><FaSignOutAlt /></span>
                  <span className="nav-text">Logout</span>
                </button>
              </li>
            </ul>
          </div>

        </div>
      </aside>
    </>
  );
};

export default Sidebar;
