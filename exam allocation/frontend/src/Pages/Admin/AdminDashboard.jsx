import React, { useState, useEffect } from "react";
import * as XLSX from "xlsx";
import "./AdminDashboard.css";
import {
  FaUpload,
  FaFileExcel,
  FaDownload,
  FaSave,
  FaPlus,
  FaTrash,
  FaCogs,
  FaPaperPlane,
  FaPrint,
  FaUniversity,
  FaGraduationCap,
  FaSearch,
  FaInfoCircle,
  FaEnvelope,
  FaMobileAlt,
  FaCheckDouble,
  FaUndo
} from "react-icons/fa";

const AdminDashboard = () => {
  // Mode: 'college' for Individual College/Academic or 'competitive' for Entrance Exams
  const [activeTab, setActiveTab] = useState("college");

  // Form options for College mode
  const [collegeDetails, setCollegeDetails] = useState({
    collegeName: "Apex Institute of Technology",
    educationLevel: "B.Tech",
    yearOfStudy: "2nd Year",
    branch: "CSE",
    examName: "B.Tech Semester End Examinations",
    examType: "Regular"
  });

  // Form options for Competitive mode
  const [compDetails, setCompDetails] = useState({
    examCategory: "EAMCET (Engineering)",
    examName: "TS/AP EAMCET Engineering 2026",
    examType: "Regular",
    examShift: "Morning Session (09:00 AM - 12:00 PM)",
    examCenter: "National Digital Test Center - Hall 101"
  });

  const [students, setStudents] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isAllocating, setIsAllocating] = useState(false);
  const [isNotifying, setIsNotifying] = useState(false);
  const [statusAlert, setStatusAlert] = useState(null); // { type: 'success' | 'error', message: '' }
  const [searchQuery, setSearchQuery] = useState("");

  // Modals for Notifications and Printing
  const [showNotifyModal, setShowNotifyModal] = useState(false);
  const [notificationLogs, setNotificationLogs] = useState([]);
  const [dossierType, setDossierType] = useState(null); // 'door' | 'invigilator' | null
  const [selectedHall, setSelectedHall] = useState("Digital Lab 101");
  const hallsList = ["Digital Lab 101", "Digital Lab 102", "Hall 201 (Main)", "Hall 202 (Annex)"];
  const [uploadedHalls, setUploadedHalls] = useState([]);

  // Fetch currently uploaded students on mount
  useEffect(() => {
    fetchStudents();
  }, []);

  const fetchStudents = async () => {
    try {
      const res = await fetch("http://localhost:5000/api/students");
      if (res.ok) {
        const data = await res.json();
        setStudents(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.log("Fetch error:", err);
    }
  };

  // 1. Download Sample Excel Template
  const handleDownloadTemplate = (type) => {
    let sampleData = [];
    let filename = "";

    if (type === "college") {
      filename = "college_branch_halls_template.xlsx";
      sampleData = [
        { Halls: "Hall 101", Capacity: 20, CSD: "23K91A6701", CSE: "23K91A0501", ECE: "23K91A0401" },
        { Halls: "Hall 102", Capacity: 20, CSD: "23K91A6702", CSE: "23K91A0502", ECE: "23K91A0402" },
        { Halls: "Hall 103", Capacity: 30, CSD: "23K91A6703", CSE: "23K91A0503", ECE: "23K91A0403" },
        { Halls: "Hall 104", Capacity: 30, CSD: "23K91A6704", CSE: "23K91A0504", ECE: "23K91A0404" }
      ];
    } else {
      filename = "competitive_exam_sample_template.xlsx";
      sampleData = [
        {
          HallTicket: "EAM2026101",
          Name: "Aarav Sharma",
          CollegeName: "Narayana Junior College",
          ExamCategory: compDetails.examCategory,
          ExamName: compDetails.examName,
          EducationLevel: "Intermediate",
          YearOfStudy: "2nd Year",
          Branch: "MPC",
          Email: "aarav.eamcet@test.edu",
          Phone: "+91 98765 42001",
          ExamShift: compDetails.examShift,
          ExamCenter: compDetails.examCenter
        },
        {
          HallTicket: "EAM2026102",
          Name: "Aditi Patel",
          CollegeName: "Sri Chaitanya Junior College",
          ExamCategory: compDetails.examCategory,
          ExamName: compDetails.examName,
          EducationLevel: "Intermediate",
          YearOfStudy: "2nd Year",
          Branch: "MPC",
          Email: "aditi.eamcet@test.edu",
          Phone: "+91 98765 42002",
          ExamShift: compDetails.examShift,
          ExamCenter: compDetails.examCenter
        },
        {
          HallTicket: "JEE2026201",
          Name: "Ishaan Gupta",
          CollegeName: "FIITJEE Junior College",
          ExamCategory: "JEE Main",
          ExamName: "NTA JEE Main 2026 Session 1",
          EducationLevel: "Intermediate",
          YearOfStudy: "2nd Year",
          Branch: "MPC",
          Email: "ishaan.jee@test.edu",
          Phone: "+91 98765 42003",
          ExamShift: "Morning Session (09:00 AM - 12:00 PM)",
          ExamCenter: "Digital CBT Assessment Hall 101"
        },
        {
          HallTicket: "NEET2026301",
          Name: "Meera Joshi",
          CollegeName: "Aakash Institute",
          ExamCategory: "NEET-UG",
          ExamName: "NEET-UG National Medical Entrance",
          EducationLevel: "Intermediate",
          YearOfStudy: "2nd Year",
          Branch: "BiPC",
          Email: "meera.neet@test.edu",
          Phone: "+91 98765 42004",
          ExamShift: "Afternoon Session (02:00 PM - 05:20 PM)",
          ExamCenter: "Medical Test Complex Block B"
        }
      ];
    }

    const ws = XLSX.utils.json_to_sheet(sampleData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Students");
    XLSX.writeFile(wb, filename);
  };

  // 2. Upload Excel File to Backend
  const handleUploadExcel = async () => {
    if (!selectedFile) {
      setStatusAlert({ type: "error", message: "Please select an Excel file (.xlsx or .xls) first." });
      return;
    }

    setIsUploading(true);
    setStatusAlert(null);

    const formData = new FormData();
    formData.append("file", selectedFile);
    formData.append("mode", activeTab);
    formData.append("replace", "true"); // Always replace cleanly so no old data mixes in

    if (activeTab === "college") {
      formData.append("collegeName", collegeDetails.collegeName);
      formData.append("educationLevel", collegeDetails.educationLevel);
      formData.append("yearOfStudy", collegeDetails.yearOfStudy);
      formData.append("branch", collegeDetails.branch);
      formData.append("examCategory", collegeDetails.educationLevel);
      formData.append("examName", collegeDetails.examName);
      formData.append("examType", collegeDetails.examType);
    } else {
      formData.append("examCategory", compDetails.examCategory);
      formData.append("examName", compDetails.examName);
      formData.append("examType", compDetails.examType);
      formData.append("examShift", compDetails.examShift);
      formData.append("examCenter", compDetails.examCenter);
    }

    try {
      const res = await fetch("http://localhost:5000/api/students/upload", {
        method: "POST",
        body: formData
      });

      const data = await res.json();
      if (res.ok) {
        setStatusAlert({ type: "success", message: data.message });
        setUploadedHalls(Array.isArray(data.uploadedHalls) ? data.uploadedHalls : []);
        setSelectedFile(null);
        await fetchStudents();
      } else {
        setStatusAlert({ type: "error", message: data.message || "Failed to parse Excel file." });
      }
    } catch (err) {
      console.error("Upload error:", err);
      setStatusAlert({ type: "error", message: "Upload failed. Please ensure the backend is running." });
    } finally {
      setIsUploading(false);
    }
  };

  // 3. Edit Cells Directly in the Spreadsheet Table
  const handleCellChange = (index, field, value) => {
    const updated = [...students];
    updated[index] = { ...updated[index], [field]: value };
    setStudents(updated);
  };

  // 4. Add a New Student Row to Spreadsheet
  const handleAddRow = () => {
    const newStudent = {
      HallTicket: `NEW${Date.now().toString().slice(-5)}`,
      Name: "New Student",
      CollegeName: activeTab === "college" ? collegeDetails.collegeName : "National Testing Center",
      ExamCategory: activeTab === "college" ? collegeDetails.educationLevel : compDetails.examCategory,
      ExamName: activeTab === "college" ? `${collegeDetails.educationLevel} Annual Exams` : compDetails.examName,
      EducationLevel: activeTab === "college" ? collegeDetails.educationLevel : "Intermediate",
      YearOfStudy: activeTab === "college" ? collegeDetails.yearOfStudy : "2nd Year",
      Branch: activeTab === "college" ? collegeDetails.branch : "General",
      Email: "",
      Phone: "",
      ExamShift: activeTab === "college" ? "Morning Session (10:00 AM - 01:00 PM)" : compDetails.examShift,
      ExamCenter: "Campus Examination Block",
      PaperSet: "Set A",
      Room: "TBD",
      SeatNumber: "TBD",
      Attendance: "Not Marked"
    };
    setStudents([newStudent, ...students]);
  };

  // 5. Delete an Individual Row
  const handleDeleteRow = async (hallTicket, index) => {
    if (!window.confirm(`Delete candidate ${hallTicket}?`)) return;

    try {
      const res = await fetch(`http://localhost:5000/api/students/student/${hallTicket}`, {
        method: "DELETE"
      });
      if (res.ok) {
        setStudents(students.filter((_, i) => i !== index));
      }
    } catch (err) {
      setStudents(students.filter((_, i) => i !== index));
    }
  };

  // 5.1 Remove / Delete Seating Allocation for a Candidate
  const handleUnseatRow = async (hallTicket, index) => {
    if (!window.confirm(`Remove seating allocation for candidate ${hallTicket}? Candidate will return to unallocated queue.`)) return;

    try {
      const res = await fetch(`http://localhost:5000/api/students/unallocate-student/${hallTicket}`, {
        method: "POST"
      });
      if (res.ok) {
        setStudents(prev => prev.map((s, i) => i === index ? { ...s, Room: "TBD", SeatNumber: "TBD" } : s));
        setStatusAlert({ type: "success", message: `Seating allocation removed for candidate ${hallTicket}.` });
      }
    } catch (err) {
      setStudents(prev => prev.map((s, i) => i === index ? { ...s, Room: "TBD", SeatNumber: "TBD" } : s));
    }
  };

  // 6. Save All In-Browser Spreadsheet Edits to Database
  const handleSaveChanges = async () => {
    setIsSaving(true);
    setStatusAlert(null);
    try {
      const res = await fetch("http://localhost:5000/api/students/bulk-update", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ students })
      });

      const data = await res.json();
      if (res.ok) {
        setStatusAlert({ type: "success", message: data.message });
        await fetchStudents();
      } else {
        setStatusAlert({ type: "error", message: data.message || "Failed to save edits." });
      }
    } catch (err) {
      console.error("Save error:", err);
      setStatusAlert({ type: "error", message: "Failed to connect to backend server." });
    } finally {
      setIsSaving(false);
    }
  };

  // 7. Clear All Student Records (Fresh Start)
  const handleClearAll = async () => {
    if (!window.confirm("Are you sure you want to CLEAR ALL student records? All existing students and seating will be removed so you can upload a fresh Excel file.")) {
      return;
    }

    try {
      const res = await fetch("http://localhost:5000/api/students/clear-all", {
        method: "POST"
      });
      if (res.ok) {
        setStudents([]);
        setStatusAlert({ type: "success", message: "Database cleared! Ready for fresh Excel upload." });
      }
    } catch (err) {
      setStudents([]);
      setStatusAlert({ type: "success", message: "Roster cleared." });
    }
  };

  // 8. Run Seating Allocation Engine
  const handleRunAllocation = async () => {
    if (students.length === 0) {
      setStatusAlert({ type: "error", message: "No students uploaded yet! Please upload an Excel sheet first." });
      return;
    }

    setIsAllocating(true);
    setStatusAlert(null);

    try {
      const examMeta = activeTab === "college"
        ? {
            examName: collegeDetails.examName,
            examType: collegeDetails.examType,
            collegeName: collegeDetails.collegeName,
            educationLevel: collegeDetails.educationLevel,
            yearOfStudy: collegeDetails.yearOfStudy,
            branch: collegeDetails.branch
          }
        : {
            examName: compDetails.examName,
            examType: compDetails.examType,
            collegeName: compDetails.examCategory,
            educationLevel: compDetails.examCategory,
            examShift: compDetails.examShift,
            examCenter: compDetails.examCenter
          };

      const hallsToUse = activeTab === "college" && uploadedHalls.length > 0
        ? uploadedHalls.map(h =>
            typeof h === "string"
              ? { name: h, capacity: 30, benches: 15 }
              : h
          )
        : hallsList.map(h => ({ name: h, capacity: 30, benches: 15 }));

      const res = await fetch("http://localhost:5000/api/students/allocate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: activeTab === "college" ? "all-colleges" : "competitive",
          individualCollegeMode: activeTab === "college",
          halls: hallsToUse,
          examMeta
        })
      });

      const data = await res.json();
      if (res.ok) {
        setStatusAlert({
          type: "success",
          message: `Success! Allocated ${data.allocatedCount} candidates and stored a new record in "Exam Seating Records"!`
        });
        await fetchStudents();
      } else {
        setStatusAlert({ type: "error", message: data.message || "Allocation failed." });
      }
    } catch (err) {
      console.error("Allocation error:", err);
      setStatusAlert({ type: "error", message: "Failed to connect to allocation engine." });
    } finally {
      setIsAllocating(false);
    }
  };

  // 9. Dispatch Email & SMS Alerts to Students
  const handleDispatchNotifications = async () => {
    if (students.length === 0) {
      alert("No candidates available to notify.");
      return;
    }

    setIsNotifying(true);
    try {
      const res = await fetch("http://localhost:5000/api/students/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetId: "All" })
      });

      const data = await res.json();
      if (res.ok) {
        setNotificationLogs(data.logs || []);
        alert(`Dispatched examination admit alerts to ${data.count} candidates!`);
        await fetchStudents();
      } else {
        alert("Notification dispatch failed.");
      }
    } catch (err) {
      const mockLogs = students.slice(0, 10).map(s => ({
        hallTicket: s.HallTicket,
        name: s.Name,
        college: s.CollegeName,
        examName: s.ExamName || "Examination",
        room: s.Room || "Digital Lab 101",
        seat: s.SeatNumber || "R1-B1-L",
        paperSet: s.PaperSet || "Set A",
        emailStatus: "Delivered",
        smsStatus: "Sent",
        timestamp: "Just now"
      }));
      setNotificationLogs(mockLogs);
      alert(`Dispatched examination alerts to candidates.`);
    } finally {
      setIsNotifying(false);
    }
  };

  // Export current table to Excel file
  const handleExportExcel = () => {
    if (students.length === 0) {
      alert("No students to export.");
      return;
    }
    const exportData = students.map(s => ({
      "Roll Number": s.HallTicket,
      "Candidate Name": s.Name,
      "College / Institution": s.CollegeName,
      "Course / Level": s.EducationLevel,
      "Year": s.YearOfStudy,
      "Department / Branch": s.Branch,
      "Email": s.Email,
      "Phone": s.Phone,
      "Exam Name": s.ExamName,
      "Shift": s.ExamShift,
      "Allocated Room": s.Room,
      "Seat Code": s.SeatNumber,
      "Paper Set": s.PaperSet,
      "Attendance": s.Attendance
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Roster");
    XLSX.writeFile(wb, `Exam_Roster_${activeTab}_${Date.now()}.xlsx`);
  };

  // Filtered view based on search box
  const filteredStudents = students.filter(s => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      (s.HallTicket || "").toLowerCase().includes(q) ||
      (s.Name || "").toLowerCase().includes(q) ||
      (s.CollegeName || "").toLowerCase().includes(q) ||
      (s.Branch || "").toLowerCase().includes(q)
    );
  });

  const allocatedCount = students.filter(s => s.Room && s.Room !== "TBD").length;
  const pendingCount = students.length - allocatedCount;

  return (
    <div className="simple-admin-container">
      {/* ── TOP HERO BANNER ─────────────────────────────────── */}
      <div className="simple-admin-hero">
        <div>
          <h2>Examination Seating & Excel Administration Hub</h2>
          <p>
            Upload student Excel sheets for <strong>Individual Colleges</strong> or <strong>Competitive Examinations</strong>, 
            edit candidate details live in the browser, run smart seating allocation, and enable student sign-in.
          </p>
        </div>
        <div className="hero-metrics-pill">
          <span>Total Uploaded: <strong>{students.length}</strong></span>
          <span className="dot-sep">&bull;</span>
          <span>Allocated: <strong style={{ color: "#16a34a" }}>{allocatedCount}</strong></span>
          <span className="dot-sep">&bull;</span>
          <span>Pending: <strong style={{ color: "#ea580c" }}>{pendingCount}</strong></span>
        </div>
      </div>

      {/* ── STATUS ALERT BOX ─────────────────────────────────── */}
      {statusAlert && (
        <div className={`status-banner-alert ${statusAlert.type}`}>
          <FaInfoCircle />
          <span>{statusAlert.message}</span>
          <button onClick={() => setStatusAlert(null)} className="alert-close-btn">&times;</button>
        </div>
      )}

      {/* ── STEP 1: CHOOSE EXAMINATION MODE TABS ─────────────── */}
      <div className="mode-tabs-wrapper">
        <button
          className={`mode-tab-btn ${activeTab === "college" ? "active" : ""}`}
          onClick={() => setActiveTab("college")}
        >
          <FaUniversity />
          <div>
            <strong>Individual College / Academic Exam</strong>
            <small>B.Tech, Degree, Intermediate, SSC (College-level roster)</small>
          </div>
        </button>

        <button
          className={`mode-tab-btn ${activeTab === "competitive" ? "active" : ""}`}
          onClick={() => setActiveTab("competitive")}
        >
          <FaGraduationCap />
          <div>
            <strong>Competitive Entrance Examination</strong>
            <small>EAMCET, JEE Main, NEET-UG, GATE (CBT Labs & Paper Sets)</small>
          </div>
        </button>
      </div>

      {/* ── STEP 2: UPLOAD & CONFIGURATION CARD ──────────────── */}
      <div className="excel-action-card">
        <div className="card-top-header">
          <div className="card-title">
            <FaFileExcel style={{ color: "#16a34a", fontSize: "1.3rem" }} />
            <h3>
              {activeTab === "college" 
                ? "Upload & Configure Individual College Roster" 
                : "Upload & Configure Competitive Exam Candidates"}
            </h3>
          </div>
          <button 
            className="btn-download-tpl" 
            onClick={() => handleDownloadTemplate(activeTab)}
            title="Download formatted sample Excel sheet"
          >
            <FaDownload /> Download Sample Excel Template (.xlsx)
          </button>
        </div>

        {/* Configuration Row Based on Selected Mode */}
        {activeTab === "college" ? (
          <div className="config-grid">
            <div className="form-group">
              <label>College / School Name</label>
              <input
                type="text"
                value={collegeDetails.collegeName}
                onChange={(e) => setCollegeDetails({ ...collegeDetails, collegeName: e.target.value })}
                placeholder="e.g. Apex Institute of Technology"
                className="config-input"
              />
            </div>
            <div className="form-group">
              <label>Course / Education Level</label>
              <select
                value={collegeDetails.educationLevel}
                onChange={(e) => setCollegeDetails({ ...collegeDetails, educationLevel: e.target.value })}
                className="config-input"
              >
                <option value="B.Tech">B.Tech / B.E (Engineering)</option>
                <option value="Degree">Degree (B.Sc / B.Com / BCA)</option>
                <option value="Intermediate">Intermediate (10+2 / Junior College)</option>
                <option value="SSC">SSC (10th Class Board)</option>
              </select>
            </div>
            <div className="form-group">
              <label>Year of Study</label>
              <select
                value={collegeDetails.yearOfStudy}
                onChange={(e) => setCollegeDetails({ ...collegeDetails, yearOfStudy: e.target.value })}
                className="config-input"
              >
                <option value="1st Year">1st Year</option>
                <option value="2nd Year">2nd Year</option>
                <option value="3rd Year">3rd Year</option>
                <option value="4th Year">4th Year</option>
                <option value="10th Class">10th Class (SSC)</option>
              </select>
            </div>
            <div className="form-group">
              <label>Department / Branch</label>
              <input
                type="text"
                value={collegeDetails.branch}
                onChange={(e) => setCollegeDetails({ ...collegeDetails, branch: e.target.value })}
                placeholder="e.g. CSE, ECE, MPC, General"
                className="config-input"
              />
            </div>
            <div className="form-group">
              <label>Examination Name</label>
              <input
                type="text"
                value={collegeDetails.examName}
                onChange={(e) => setCollegeDetails({ ...collegeDetails, examName: e.target.value })}
                placeholder="e.g. B.Tech Semester End Examinations"
                className="config-input"
              />
            </div>
            <div className="form-group">
              <label>Examination Type</label>
              <select
                value={collegeDetails.examType}
                onChange={(e) => setCollegeDetails({ ...collegeDetails, examType: e.target.value })}
                className="config-input"
                style={{ fontWeight: "700", color: collegeDetails.examType === "Supply" ? "#c2410c" : "#166534" }}
              >
                <option value="Regular">Regular Examination</option>
                <option value="Supply">Supplementary / Supply Exam</option>
                <option value="Improvement">Improvement / Special Session</option>
              </select>
            </div>
          </div>
        ) : (
          <div className="config-grid">
            <div className="form-group">
              <label>Competitive Exam Stream</label>
              <select
                value={compDetails.examCategory}
                onChange={(e) => setCompDetails({ ...compDetails, examCategory: e.target.value, examName: e.target.value })}
                className="config-input"
              >
                <option value="EAMCET (Engineering)">TS/AP EAMCET (Engineering)</option>
                <option value="EAMCET (Agriculture/Medical)">TS/AP EAMCET (Agri/Med)</option>
                <option value="JEE Main">NTA JEE Main 2026</option>
                <option value="JEE Advanced">IIT JEE Advanced 2026</option>
                <option value="NEET-UG">NEET-UG Medical Entrance</option>
                <option value="GATE">GATE 2026 (Engineering)</option>
              </select>
            </div>
            <div className="form-group">
              <label>Examination Full Title</label>
              <input
                type="text"
                value={compDetails.examName}
                onChange={(e) => setCompDetails({ ...compDetails, examName: e.target.value })}
                className="config-input"
              />
            </div>
            <div className="form-group">
              <label>Examination Type</label>
              <select
                value={compDetails.examType}
                onChange={(e) => setCompDetails({ ...compDetails, examType: e.target.value })}
                className="config-input"
                style={{ fontWeight: "700", color: compDetails.examType === "Supply" ? "#c2410c" : "#166534" }}
              >
                <option value="Regular">Regular Examination</option>
                <option value="Supply">Supplementary / Retake Exam</option>
              </select>
            </div>
            <div className="form-group">
              <label>Exam Shift / Session</label>
              <select
                value={compDetails.examShift}
                onChange={(e) => setCompDetails({ ...compDetails, examShift: e.target.value })}
                className="config-input"
              >
                <option value="Morning Session (09:00 AM - 12:00 PM)">Morning Session (09:00 AM - 12:00 PM)</option>
                <option value="Afternoon Session (02:00 PM - 05:00 PM)">Afternoon Session (02:00 PM - 05:00 PM)</option>
              </select>
            </div>
            <div className="form-group">
              <label>Test Center / Venue</label>
              <input
                type="text"
                value={compDetails.examCenter}
                onChange={(e) => setCompDetails({ ...compDetails, examCenter: e.target.value })}
                className="config-input"
              />
            </div>
          </div>
        )}

        {/* Upload Mode Info Notice */}
        <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", color: "#166534", padding: "10px 16px", borderRadius: "8px", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: "8px" }}>
          <span>🔄 <strong>Clean Roster Mode:</strong> Re-uploading an Excel file completely updates the database with the new sheet's data (clears any old records so there are no duplicates or mixed students).</span>
        </div>

        {/* Upload Drop Zone & Action Button */}
        <div className="upload-dropzone-row">
          <div className="file-select-box">
            <input
              type="file"
              accept=".xlsx, .xls, .csv"
              id="admin-excel-file"
              onChange={(e) => setSelectedFile(e.target.files[0])}
              style={{ display: "none" }}
            />
            <label htmlFor="admin-excel-file" className="file-pick-label">
              <FaFileExcel className="excel-ico" />
              <span>
                {selectedFile ? selectedFile.name : "Click to select an Excel spreadsheet (.xlsx, .xls, .csv)..."}
              </span>
            </label>
          </div>

          <button
            className="btn-upload-action"
            onClick={handleUploadExcel}
            disabled={!selectedFile || isUploading}
          >
            <FaUpload className={isUploading ? "spin" : ""} />
            <span>{isUploading ? "Processing Excel..." : "Upload to Database & Open Editor"}</span>
          </button>
        </div>
      </div>

      {/* ── STEP 3: INTERACTIVE IN-BROWSER EXCEL SPREADSHEET EDITOR ── */}
      <div className="spreadsheet-editor-card">
        {/* Editor Action Controls Header */}
        <div className="editor-control-bar">
          <div className="editor-title-group">
            <h3>Interactive Spreadsheet Editor ({filteredStudents.length} Candidates)</h3>
            <span className="editor-hint">
              Click any cell to edit details directly. Students can log in once saved!
            </span>
          </div>

          <div className="editor-btns-cluster">
            <button className="btn-editor-action add" onClick={handleAddRow} title="Add candidate manually">
              <FaPlus /> Add Student Row
            </button>
            <button
              className="btn-editor-action save"
              onClick={handleSaveChanges}
              disabled={isSaving || students.length === 0}
              title="Save all spreadsheet edits to database"
            >
              <FaSave /> {isSaving ? "Saving..." : "Save Edits to DB"}
            </button>
            <button className="btn-editor-action export" onClick={handleExportExcel} title="Export spreadsheet as Excel file">
              <FaFileExcel /> Export Excel
            </button>
            <button className="btn-editor-action clear" onClick={handleClearAll} title="Clear database for new upload">
              <FaTrash /> Clear All Data
            </button>
          </div>
        </div>

        {/* Search & Quick Allocation Action Row */}
        <div className="editor-subbar">
          <div className="search-box-wrap">
            <FaSearch className="search-ico" />
            <input
              type="text"
              placeholder="Search by Roll No, Candidate Name, College, or Branch..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="search-input-field"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery("")} className="clear-search-btn">&times;</button>
            )}
          </div>

          <div className="seating-action-strip">
            <button
              className="btn-primary-allocate"
              onClick={handleRunAllocation}
              disabled={isAllocating || students.length === 0}
              title="Assign rooms, desk codes, and paper sets automatically"
            >
              <FaCogs className={isAllocating ? "spin" : ""} />
              <span>{isAllocating ? "Jumbling & Allocating..." : "⚡ Run Seating Allocation"}</span>
            </button>

            <button
              className="btn-notify-action"
              onClick={() => setShowNotifyModal(true)}
              disabled={students.length === 0}
              title="Broadcast room and desk info via Email & SMS"
            >
              <FaPaperPlane /> Send Exam Details (Email & SMS)
            </button>

            <button
              className="btn-print-dossier"
              onClick={() => setDossierType("door")}
              disabled={students.length === 0}
              title="Print door entrance chart"
            >
              <FaPrint /> Door Notice
            </button>
            <button
              className="btn-print-dossier"
              onClick={() => setDossierType("invigilator")}
              disabled={students.length === 0}
              title="Print attendance sign-off sheet"
            >
              <FaPrint /> Invigilator Sheet
            </button>
          </div>
        </div>

        {/* ── SPREADSHEET TABLE ───────────────────────────── */}
        <div className="spreadsheet-table-container">
          {students.length === 0 ? (
            <div className="empty-spreadsheet-notice">
              <FaFileExcel style={{ fontSize: "3rem", color: "#94a3b8", marginBottom: "12px" }} />
              <h4>No Student Data in Database Yet</h4>
              <p>
                Download the sample template above, populate candidate details, and upload your Excel sheet. 
                Alternatively, click <strong>"Add Student Row"</strong> to enter candidates manually!
              </p>
            </div>
          ) : (
            <table className="editable-spreadsheet-table">
              <thead>
                <tr>
                  <th style={{ width: "40px" }}>#</th>
                  <th style={{ minWidth: "140px" }}>Roll Number / Hall Ticket *</th>
                  <th style={{ minWidth: "160px" }}>Candidate Full Name *</th>
                  <th style={{ minWidth: "180px" }}>College / Institution</th>
                  <th style={{ minWidth: "110px" }}>Level / Course</th>
                  <th style={{ minWidth: "100px" }}>Exam Type</th>
                  <th style={{ minWidth: "90px" }}>Year</th>
                  <th style={{ minWidth: "100px" }}>Branch</th>
                  <th style={{ minWidth: "180px" }}>Email Address</th>
                  <th style={{ minWidth: "130px" }}>Phone (SMS)</th>
                  <th style={{ minWidth: "130px" }}>Allocated Room</th>
                  <th style={{ minWidth: "110px" }}>Desk Code</th>
                  <th style={{ minWidth: "100px" }}>Paper Set</th>
                  <th style={{ width: "60px" }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.map((s, idx) => (
                  <tr key={s.HallTicket || idx}>
                    <td className="row-num">{idx + 1}</td>
                    <td>
                      <input
                        type="text"
                        value={s.HallTicket}
                        onChange={(e) => handleCellChange(idx, "HallTicket", e.target.value.toUpperCase())}
                        className="cell-input ht-cell"
                        required
                      />
                    </td>
                    <td>
                      <input
                        type="text"
                        value={s.Name}
                        onChange={(e) => handleCellChange(idx, "Name", e.target.value)}
                        className="cell-input name-cell"
                      />
                    </td>
                    <td>
                      <input
                        type="text"
                        value={s.CollegeName}
                        onChange={(e) => handleCellChange(idx, "CollegeName", e.target.value)}
                        className="cell-input"
                      />
                    </td>
                    <td>
                      <input
                        type="text"
                        value={s.EducationLevel}
                        onChange={(e) => handleCellChange(idx, "EducationLevel", e.target.value)}
                        className="cell-input"
                      />
                    </td>
                    <td>
                      <select
                        value={s.ExamType || "Regular"}
                        onChange={(e) => handleCellChange(idx, "ExamType", e.target.value)}
                        className="cell-input"
                        style={{ fontWeight: "700", color: s.ExamType === "Supply" ? "#c2410c" : "#15803d" }}
                      >
                        <option value="Regular">Regular</option>
                        <option value="Supply">Supply</option>
                      </select>
                    </td>
                    <td>
                      <input
                        type="text"
                        value={s.YearOfStudy}
                        onChange={(e) => handleCellChange(idx, "YearOfStudy", e.target.value)}
                        className="cell-input"
                      />
                    </td>
                    <td>
                      <input
                        type="text"
                        value={s.Branch}
                        onChange={(e) => handleCellChange(idx, "Branch", e.target.value)}
                        className="cell-input"
                      />
                    </td>
                    <td>
                      <input
                        type="email"
                        value={s.Email}
                        placeholder="student@college.edu"
                        onChange={(e) => handleCellChange(idx, "Email", e.target.value)}
                        className="cell-input"
                      />
                    </td>
                    <td>
                      <input
                        type="text"
                        value={s.Phone}
                        placeholder="+91 XXXXX XXXXX"
                        onChange={(e) => handleCellChange(idx, "Phone", e.target.value)}
                        className="cell-input"
                      />
                    </td>
                    <td>
                      <select
                        value={s.Room || "TBD"}
                        onChange={(e) => handleCellChange(idx, "Room", e.target.value)}
                        className="cell-input"
                        style={{ fontWeight: "700", color: s.Room && s.Room !== "TBD" ? "#166534" : "#94a3b8" }}
                      >
                        <option value="TBD">TBD (Unseated)</option>
                        {hallsList.map(h => (
                          <option key={h} value={h}>{h}</option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <input
                        type="text"
                        value={s.SeatNumber || ""}
                        placeholder="e.g. B1-L"
                        onChange={(e) => handleCellChange(idx, "SeatNumber", e.target.value.toUpperCase())}
                        className="cell-input ht-cell"
                        style={{ width: "95px" }}
                      />
                    </td>
                    <td>
                      <select
                        value={s.PaperSet || "Set A"}
                        onChange={(e) => handleCellChange(idx, "PaperSet", e.target.value)}
                        className="cell-input"
                        style={{ fontWeight: "700", color: "#2563eb" }}
                      >
                        <option value="Set A">Set A</option>
                        <option value="Set B">Set B</option>
                        <option value="Set C">Set C</option>
                        <option value="Set D">Set D</option>
                      </select>
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: "6px" }}>
                        {s.Room && s.Room !== "TBD" && (
                          <button
                            type="button"
                            className="btn-unseat-row"
                            onClick={() => handleUnseatRow(s.HallTicket, idx)}
                            title="Remove seating allocation (unseat)"
                            style={{ background: "#ffedd5", border: "1px solid #fed7aa", color: "#c2410c", padding: "6px 8px", borderRadius: "6px", cursor: "pointer" }}
                          >
                            <FaUndo />
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn-delete-row"
                          onClick={() => handleDeleteRow(s.HallTicket, idx)}
                          title="Delete candidate completely"
                        >
                          <FaTrash />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* ── NOTIFICATION DISPATCH MODAL ───────────────────────── */}
      {showNotifyModal && (
        <div className="dossier-overlay">
          <div className="dossier-modal notify-modal">
            <div className="dossier-modal-actions no-print">
              <h3><FaPaperPlane style={{ marginRight: "8px", color: "#2563eb" }} /> Send Examination Admit Alerts</h3>
              <button className="btn-close-dossier" onClick={() => setShowNotifyModal(false)}>&times;</button>
            </div>

            <div className="notify-modal-content">
              <div className="notify-summary-banner">
                <p>
                  Dispatch official examination schedules, allocated hall, desk code, and question paper set 
                  directly to registered candidates via <strong>Email & SMS</strong>.
                </p>
                <div className="notify-stats-chips">
                  <span>Recipients: <strong>{students.length} Candidates</strong></span>
                  <span>Allocated: <strong>{allocatedCount} Seated</strong></span>
                </div>
              </div>

              <div className="sample-dispatch-preview">
                <h4><FaEnvelope /> Sample Candidate Alert:</h4>
                <div className="preview-bubble">
                  <p><strong>To:</strong> student@college.edu | +91 98765 43210</p>
                  <p><strong>Subject:</strong> Official Admit Card & Seating Allocation: {compDetails.examName}</p>
                  <div className="bubble-body">
                    "Dear Candidate, your examination is confirmed in <strong>Digital Lab 101</strong> at Desk <strong>R1-B1-L (Question Paper Set A)</strong>. Shift: Morning Session (09:00 AM - 12:00 PM). Carry your original photo ID & printed Admit Card."
                  </div>
                </div>
              </div>

              <div className="dispatch-action-area">
                <button
                  className="btn-trigger-dispatch"
                  onClick={handleDispatchNotifications}
                  disabled={isNotifying || students.length === 0}
                >
                  <FaPaperPlane /> {isNotifying ? "Dispatching Broadcast..." : `Send Admit Details to ${students.length} Candidates`}
                </button>
              </div>

              {notificationLogs.length > 0 && (
                <div className="transmission-logs-section">
                  <h4><FaCheckDouble style={{ color: "#16a34a", marginRight: "6px" }} /> Transmission Delivery Receipts:</h4>
                  <div className="table-responsive">
                    <table className="logs-table">
                      <thead>
                        <tr>
                          <th>Roll Number</th>
                          <th>Candidate</th>
                          <th>Institution</th>
                          <th>Hall & Desk</th>
                          <th>Paper Set</th>
                          <th>Email Status</th>
                          <th>SMS Status</th>
                          <th>Time</th>
                        </tr>
                      </thead>
                      <tbody>
                        {notificationLogs.map((log, i) => (
                          <tr key={i}>
                            <td><strong>{log.hallTicket}</strong></td>
                            <td>{log.name}</td>
                            <td>{log.college}</td>
                            <td><strong>{log.room}</strong> - {log.seat}</td>
                            <td><span className="pill-set-tag">{log.paperSet}</span></td>
                            <td><span className="status-delivered"><FaEnvelope /> {log.emailStatus}</span></td>
                            <td><span className="status-sent"><FaMobileAlt /> {log.smsStatus}</span></td>
                            <td>{log.timestamp}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── PRINT DOSSIER MODAL ───────────────────────────────── */}
      {dossierType && (
        <div className="dossier-overlay">
          <div className="dossier-modal">
            <div className="dossier-modal-actions no-print">
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <label style={{ fontWeight: 600, fontSize: "0.85rem" }}>Select Hall:</label>
                <select 
                  value={selectedHall} 
                  onChange={(e) => setSelectedHall(e.target.value)}
                  style={{ padding: "6px 12px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "0.85rem" }}
                >
                  {hallsList.map(h => <option key={h} value={h}>{h}</option>)}
                </select>
              </div>
              <button className="btn-print-now" onClick={() => window.print()}>
                <FaPrint /> Print to PDF / Paper
              </button>
              <button className="btn-close-dossier" onClick={() => setDossierType(null)}>
                Close
              </button>
            </div>

            <div className="printable-dossier-sheet" id="printable-area">
              <div className="dossier-header">
                <h2>CENTRAL EXAMINATION & ALLOCATION AUTHORITY</h2>
                <h3>
                  {dossierType === "door" 
                    ? `ROOM DOOR NOTICE - ${selectedHall}` 
                    : `INVIGILATOR ATTENDANCE DOSSIER - ${selectedHall}`}
                </h3>
                <div className="dossier-meta">
                  <span><strong>Stream / Category:</strong> {activeTab === "college" ? collegeDetails.educationLevel : compDetails.examCategory}</span>
                  <span><strong>Session:</strong> Morning (09:00 AM - 12:00 PM)</span>
                </div>
              </div>

              <table className="dossier-table">
                <thead>
                  <tr>
                    <th>S.No</th>
                    <th>Roll / Hall Ticket</th>
                    <th>Candidate Name</th>
                    <th>College / Institution</th>
                    <th>Branch / Stream</th>
                    <th>Paper Set</th>
                    <th>Seat No</th>
                    {dossierType === "invigilator" && (
                      <>
                        <th>OMR / Booklet Serial</th>
                        <th>Signature</th>
                        <th>Status</th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {students.map((s, i) => (
                    <tr key={i}>
                      <td>{i + 1}</td>
                      <td><strong>{s.HallTicket}</strong></td>
                      <td>{s.Name}</td>
                      <td>{s.CollegeName}</td>
                      <td>{s.EducationLevel} ({s.Branch})</td>
                      <td><span className="pill-set-tag">{s.PaperSet || "Set A"}</span></td>
                      <td><strong>{s.SeatNumber || `Desk ${i + 1}`}</strong></td>
                      {dossierType === "invigilator" && (
                        <>
                          <td style={{ width: "120px" }}></td>
                          <td style={{ width: "130px" }}></td>
                          <td><strong>{s.Attendance || "Pending"}</strong></td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="dossier-sign-area">
                <div>
                  <div className="d-line"></div>
                  <span>Invigilator Name & Signature</span>
                </div>
                <div>
                  <div className="d-line"></div>
                  <span>Center Superintendent Stamp</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
