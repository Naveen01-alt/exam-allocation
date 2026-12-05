"use client";
import { useState } from "react";
import "./ExcelUpload.css"; // Updated to standard CSS import

export default function ExcelUpload() {
  const [file, setFile] = useState(null);
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState(""); 

  const handleFileChange = (e) => {
    setFile(e.target.files[0]);
  };

  const handleLogout = () => {
    console.log("Admin logged out");
    window.location.href = "/"; 
  };

  const handleUpload = async () => {
    if (!file) {
      setMessage("Please select a file first.");
      setStatus("error");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    setMessage("Uploading...");
    setStatus("");

    try {
      const response = await fetch("http://localhost:5000/api/students/upload", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (response.ok) {
        setMessage("Success: " + data.message);
        setStatus("success");
      } else {
        setMessage("Error: " + data.message);
        setStatus("error");
      }
    } catch (error) {
      console.error("Upload failed:", error);
      setMessage("Upload failed. Is your backend running?");
      setStatus("error");
    }
  };

  return (
    <div className="pageWrapper">
      <div className="container">
        
        {/* Top Navigation Bar */}
        <div className="header">
          <h2 className="title">Admin Panel</h2>
          <button onClick={handleLogout} className="logoutBtn">
            Logout
          </button>
        </div>

        {/* Main Upload Card */}
        <div className="uploadCard">
          <h3>Upload Student Seating</h3>
          <p className="subtitle">Select an Excel file (.xlsx, .xls) to update the database.</p>

          <div className="inputGroup">
            <input 
              type="file" 
              accept=".xlsx, .xls" 
              onChange={handleFileChange} 
              className="fileInput"
              id="excel-upload"
            />
            <label htmlFor="excel-upload" className="fileLabel">
              {file ? file.name : "📁 Click to choose an Excel file..."}
            </label>
          </div>
          
          <button onClick={handleUpload} className="uploadBtn">
            Upload to Database
          </button>

          {/* Animated Message Box */}
          {message && (
            <div className={`message ${status}`}>
              {message}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}