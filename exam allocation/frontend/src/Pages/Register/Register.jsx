import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { 
  FaIdCard, 
  FaUser, 
  FaEnvelope, 
  FaPhoneAlt, 
  FaLock, 
  FaGraduationCap, 
  FaBook,
  FaCalendarAlt,
  FaMapMarkerAlt,
  FaClock,
  FaCheckCircle, 
  FaExclamationCircle 
} from "react-icons/fa";
import "./Register.css";

const Register = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    hallTicket: "",
    name: "",
    collegeName: "Apex Institute of Technology",
    examCategory: "EAMCET (Engineering)",
    examName: "TS/AP EAMCET Engineering 2026",
    educationLevel: "Intermediate",
    yearOfStudy: "2nd Year",
    branch: "MPC",
    email: "",
    phone: "",
    examShift: "Morning Session (09:00 AM - 12:00 PM)",
    examCenter: "Apex Examination Center - Block A",
    password: "",
    confirmPassword: ""
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const examCatalog = [
    // Competitive Exams
    { category: "EAMCET (Engineering)", name: "TS/AP EAMCET Engineering 2026", level: "Intermediate", year: "2nd Year", branch: "MPC" },
    { category: "EAMCET (Agriculture/Medical)", name: "TS/AP EAMCET Agri & Med 2026", level: "Intermediate", year: "2nd Year", branch: "BiPC" },
    { category: "JEE Main", name: "NTA JEE Main 2026 Session 1", level: "Intermediate", year: "2nd Year", branch: "MPC" },
    { category: "JEE Advanced", name: "IIT JEE Advanced 2026", level: "Intermediate", year: "2nd Year", branch: "MPC" },
    { category: "NEET-UG", name: "National Eligibility Entrance (NEET-UG) 2026", level: "Intermediate", year: "2nd Year", branch: "BiPC" },
    { category: "GATE", name: "GATE 2026 (Engineering & Tech)", level: "B.Tech", year: "4th Year", branch: "CSE" },
    // College / University Exams
    { category: "B.Tech", name: "B.Tech Final Semester Examinations", level: "B.Tech", year: "3rd Year", branch: "CSE" },
    { category: "Degree", name: "Degree (B.Sc / B.Com / BBA / BCA)", level: "Degree", year: "3rd Year", branch: "B.Sc (Comp Sci)" },
    // Board Exams
    { category: "Intermediate", name: "Intermediate Public Examinations (IPE)", level: "Intermediate", year: "2nd Year", branch: "MPC" },
    { category: "SSC", name: "SSC 10th Class Board Examinations", level: "SSC", year: "10th Class", branch: "English Medium" }
  ];

  const handleExamChange = (e) => {
    const selectedCat = e.target.value;
    const match = examCatalog.find(x => x.category === selectedCat) || examCatalog[0];
    setFormData(prev => ({
      ...prev,
      examCategory: match.category,
      examName: match.name,
      educationLevel: match.level,
      yearOfStudy: match.year,
      branch: match.branch
    }));
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === "hallTicket" ? value.toUpperCase() : value
    }));
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!formData.hallTicket || formData.hallTicket.length < 5) {
      setError("Please enter a valid Application / Roll Number (at least 5 characters).");
      return;
    }
    if (!formData.email.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }
    if (formData.password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("http://localhost:5000/api/students/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData)
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess(`Registration successful for ${formData.examCategory}! Redirecting to login...`);
        localStorage.setItem("currentUser", JSON.stringify(data.student || formData));
        setTimeout(() => navigate("/login"), 1500);
      } else {
        setError(data.message || "Registration failed.");
      }
    } catch (err) {
      console.error("Registration error:", err);
      localStorage.setItem("currentUser", JSON.stringify(formData));
      setSuccess("Registered locally! Redirecting to login...");
      setTimeout(() => navigate("/login"), 1200);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="register-container">
      <div className="register-card">
        <div className="register-header">
          <div className="logo-circle">
            <FaGraduationCap className="logo-icon" />
          </div>
          <h2>National & State Examination Registration</h2>
          <p>Register candidate details for competitive (EAMCET, JEE, NEET, GATE) or academic board examinations</p>
        </div>

        {error && (
          <div className="alert-message error">
            <FaExclamationCircle /> <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="alert-message success">
            <FaCheckCircle /> <span>{success}</span>
          </div>
        )}

        <form onSubmit={handleRegister} className="register-form">
          {/* Target Examination Selection */}
          <div className="input-group highlight-input">
            <label htmlFor="examCategory">Select Examination Type *</label>
            <div className="input-wrapper">
              <FaGraduationCap className="input-icon" />
              <select
                id="examCategory"
                name="examCategory"
                value={formData.examCategory}
                onChange={handleExamChange}
                className="branch-select with-icon"
              >
                <optgroup label="Competitive Entrance Exams">
                  <option value="EAMCET (Engineering)">TS/AP EAMCET (Engineering)</option>
                  <option value="EAMCET (Agriculture/Medical)">TS/AP EAMCET (Agriculture & Medical)</option>
                  <option value="JEE Main">NTA JEE Main (National Engineering)</option>
                  <option value="JEE Advanced">IIT JEE Advanced</option>
                  <option value="NEET-UG">NEET-UG (National Medical)</option>
                  <option value="GATE">GATE (Graduate Aptitude Engineering)</option>
                </optgroup>
                <optgroup label="University Semester Exams">
                  <option value="B.Tech">B.Tech Semester Examinations</option>
                  <option value="Degree">Degree (B.Sc / B.Com / BBA / BCA)</option>
                </optgroup>
                <optgroup label="Board Examinations">
                  <option value="Intermediate">Intermediate (11th & 12th Board)</option>
                  <option value="SSC">SSC (10th Class Board)</option>
                </optgroup>
              </select>
            </div>
          </div>

          {/* Row 1: Roll No & Full Name */}
          <div className="form-row">
            <div className="input-group">
              <label htmlFor="hallTicket">Application / Hall Ticket Number *</label>
              <div className="input-wrapper">
                <FaIdCard className="input-icon" />
                <input
                  type="text"
                  id="hallTicket"
                  name="hallTicket"
                  placeholder="e.g. EAM20261001 or JEE202601"
                  value={formData.hallTicket}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="input-group">
              <label htmlFor="name">Candidate Full Name *</label>
              <div className="input-wrapper">
                <FaUser className="input-icon" />
                <input
                  type="text"
                  id="name"
                  name="name"
                  placeholder="e.g. Aarav Sharma"
                  value={formData.name}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>
          </div>

          {/* College / Institution Name */}
          <div className="input-group">
            <label htmlFor="collegeName">College / School / Institution Name *</label>
            <div className="input-wrapper">
              <FaGraduationCap className="input-icon" />
              <input
                type="text"
                id="collegeName"
                name="collegeName"
                placeholder="e.g. Apex Institute of Technology, St. Mary's, or Narayana Jr College"
                value={formData.collegeName}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          {/* Row 2: Stream & Education Standard */}
          <div className="form-row">
            <div className="input-group">
              <label htmlFor="branch">Subject Group / Stream *</label>
              <div className="input-wrapper">
                <FaBook className="input-icon" />
                <input
                  type="text"
                  id="branch"
                  name="branch"
                  placeholder="e.g. MPC, BiPC, or CSE"
                  value={formData.branch}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="input-group">
              <label htmlFor="yearOfStudy">Standard / Year of Study *</label>
              <div className="input-wrapper">
                <FaCalendarAlt className="input-icon" />
                <input
                  type="text"
                  id="yearOfStudy"
                  name="yearOfStudy"
                  placeholder="e.g. 2nd Year / 12th"
                  value={formData.yearOfStudy}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>
          </div>

          {/* Row 3: Preferred Shift & Exam Center */}
          <div className="form-row">
            <div className="input-group">
              <label htmlFor="examShift">Examination Shift *</label>
              <div className="input-wrapper">
                <FaClock className="input-icon" />
                <select
                  id="examShift"
                  name="examShift"
                  value={formData.examShift}
                  onChange={handleChange}
                  className="branch-select with-icon"
                >
                  <option value="Morning Session (09:00 AM - 12:00 PM)">Morning Session (09:00 AM - 12:00 PM)</option>
                  <option value="Afternoon Session (02:00 PM - 05:00 PM)">Afternoon Session (02:00 PM - 05:00 PM)</option>
                </select>
              </div>
            </div>

            <div className="input-group">
              <label htmlFor="examCenter">Assigned Center / Block *</label>
              <div className="input-wrapper">
                <FaMapMarkerAlt className="input-icon" />
                <select
                  id="examCenter"
                  name="examCenter"
                  value={formData.examCenter}
                  onChange={handleChange}
                  className="branch-select with-icon"
                >
                  <option value="Apex University Campus - Block A">Apex Campus - Block A (Digital Lab)</option>
                  <option value="Apex University Campus - Block B">Apex Campus - Block B (Halls 201-205)</option>
                  <option value="Hyderabad Central Digital Assessment Center">Hyderabad Central Digital Center</option>
                  <option value="Vijayawada Regional CBT Center">Vijayawada Regional CBT Center</option>
                </select>
              </div>
            </div>
          </div>

          {/* Row 4: Email & Phone */}
          <div className="form-row">
            <div className="input-group">
              <label htmlFor="email">Candidate Email Address (For Admit Card) *</label>
              <div className="input-wrapper">
                <FaEnvelope className="input-icon" />
                <input
                  type="email"
                  id="email"
                  name="email"
                  placeholder="candidate@exam.edu"
                  value={formData.email}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="input-group">
              <label htmlFor="phone">Mobile Phone (For Hall & Seat SMS) *</label>
              <div className="input-wrapper">
                <FaPhoneAlt className="input-icon" />
                <input
                  type="tel"
                  id="phone"
                  name="phone"
                  placeholder="+91 98765 43210"
                  value={formData.phone}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>
          </div>

          {/* Row 5: Passwords */}
          <div className="form-row">
            <div className="input-group">
              <label htmlFor="password">Create Candidate Password *</label>
              <div className="input-wrapper">
                <FaLock className="input-icon" />
                <input
                  type="password"
                  id="password"
                  name="password"
                  placeholder="Min 6 characters"
                  value={formData.password}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="input-group">
              <label htmlFor="confirmPassword">Confirm Password *</label>
              <div className="input-wrapper">
                <FaLock className="input-icon" />
                <input
                  type="password"
                  id="confirmPassword"
                  name="confirmPassword"
                  placeholder="Re-enter password"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>
          </div>

          <button type="submit" className="register-btn" disabled={loading}>
            {loading ? "Registering Candidate..." : `Complete ${formData.examCategory} Registration`}
          </button>
        </form>

        <div className="register-footer">
          <p>Already registered for this exam? <Link to="/login" className="login-link">Access Candidate Portal</Link></p>
        </div>
      </div>
    </div>
  );
};

export default Register;
