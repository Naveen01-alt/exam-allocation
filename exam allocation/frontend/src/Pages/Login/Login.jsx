import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { FaIdCard, FaLock, FaGraduationCap, FaExclamationCircle } from "react-icons/fa";
import "./Login.css";

const Login = () => {
  const [hallTicket, setHallTicket] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    
    if (hallTicket.trim().length < 6) {
      setError("Please enter a valid Hall Ticket / Roll Number (min 6 characters).");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("http://localhost:5000/api/students/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          hallTicket: hallTicket.trim().toUpperCase(),
          password: password.trim()
        })
      });

      const data = await response.json();

      if (response.ok) {
        localStorage.setItem("currentUser", JSON.stringify(data.student));
        navigate("/student/profile");
      } else {
        setError(data.message || "Candidate record not found. Please wait until your examination authority uploads the roster.");
      }
    } catch (err) {
      console.error("Login request error:", err);
      setError("Unable to connect to examination server. Please verify backend service is running.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-header">
          <div className="logo-circle">
            <FaGraduationCap className="logo-icon" />
          </div>
          <h2>Student Portal Login</h2>
          <p>Access your allocated examination halls, 3D seating desk, and verified admit card</p>
        </div>

        {error && (
          <div className="login-error-alert">
            <FaExclamationCircle /> <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="login-form">
          <div className="input-group">
            <label htmlFor="hallTicket">Roll Number / Hall Ticket</label>
            <div className="input-wrapper">
              <FaIdCard className="input-icon" />
              <input
                type="text"
                id="hallTicket"
                placeholder="e.g. 21BD1A0501"
                value={hallTicket}
                onChange={(e) => setHallTicket(e.target.value.toUpperCase())}
                autoFocus
                required
              />
            </div>
          </div>

          <div className="input-group">
            <label htmlFor="password">Password</label>
            <div className="input-wrapper">
              <FaLock className="input-icon" />
              <input
                type="password"
                id="password"
                placeholder="Enter your password (default: student123)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <span className="password-hint">Default password for uploaded students: <code>student123</code></span>
          </div>

          <button type="submit" className="login-btn" disabled={loading}>
            {loading ? "Authenticating..." : "Access Examination Portal"}
          </button>
        </form>

        <div className="login-footer">
          <p>Contact your institution administrator for account access</p>
          <div className="admin-link-row">
            <Link to="/admin">Administrator Portal &rarr;</Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
