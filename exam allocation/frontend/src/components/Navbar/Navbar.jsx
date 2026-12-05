import React, { useState, useEffect } from "react";
import "./Navbar.css";
import { FaChevronDown } from "react-icons/fa";

const Navbar = ({ toggleSidebar }) => {
  // 1. Add state to hold the user details
  const [user, setUser] = useState({ name: "Guest", role: "Please Log In" });

  // 2. Fetch the user from localStorage when the Navbar loads
  useEffect(() => {
    // Make sure "currentUser" matches the exact key you use in your login page!
    const storedUserStr = localStorage.getItem("currentUser"); 
    if (storedUserStr) {
      const parsedUser = JSON.parse(storedUserStr);
      setUser({
        name: parsedUser.name || parsedUser.studentName || "Student", 
        role: parsedUser.role || "Student"
      });
    }
  }, []);

  return (
    <header className="navbar">
      {/* ... Left and Center sections stay exactly the same ... */}

      {/* Right Section */}
      <div className="navbar-right">
        {/* ... Moon and Notification buttons stay the same ... */}

        <div className="profile-dropdown" tabIndex="0" role="button">
          {/* 3. Make the avatar URL dynamic based on the user's name */}
          <img 
            src={`https://ui-avatars.com/api/?name=${user.name.replace(' ', '+')}&background=4F46E5&color=fff&rounded=true&bold=true`} 
            alt="Profile" 
            className="profile-avatar"
          />
          <div className="profile-info">
            {/* 4. Display dynamic name and role */}
            <h4>{user.name}</h4>
            <span>{user.role}</span>
          </div>
          <FaChevronDown className="dropdown-icon" />
        </div>
      </div>
    </header>
  );
};

export default Navbar;