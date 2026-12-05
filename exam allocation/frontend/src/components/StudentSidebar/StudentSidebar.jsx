import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import "./StudentSidebar.css";
import { 
  FaUserCircle, 
  FaChair, 
  FaSignOutAlt,
  FaIdCard
} from "react-icons/fa";

const StudentSidebar = ({ isOpen, closeSidebar }) => {
  const navigate = useNavigate();

  // Clean, relevant menu for students (removed fake default exams option)
  const studentMenu = [
    { path: "/student/profile", name: "My Profile", icon: <FaUserCircle /> },
    { path: "/student/seating", name: "My Seating", icon: <FaChair /> },
    { path: "/student/hallticket", name: "Hallticket", icon: <FaIdCard /> },
  ];

  const handleLogout = () => {
    // Clear the student authentication session
    localStorage.removeItem("studentAuth");
    
    // Navigate back to the login page
    navigate("/login");
  };

  return (
    <>
      {isOpen && <div className="sidebar-overlay" onClick={closeSidebar}></div>}

      <aside className={`sidebar ${isOpen ? "open" : ""}`}>
        <div className="sidebar-content">
          
          <div className="sidebar-menu">
            <span className="menu-label">Student Portal</span>
            <ul className="menu-list">
              {studentMenu.map((item, index) => (
                <li key={index} className="menu-item">
                  <NavLink 
                    to={item.path} 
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
              <li className="menu-item mt-auto">
                <button 
                  className="nav-link logout-btn"
                  onClick={handleLogout}
                  style={{ cursor: "pointer", width: "100%", border: "none", background: "none", textAlign: "left", padding: 0 }}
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

export default StudentSidebar;