import React, { useState, useEffect } from "react";
import "./SeatAllocation.css";
import {
  FaChalkboard,
  FaBuilding,
  FaCogs,
  FaPrint,
  FaSearch,
  FaUndo,
  FaThLarge,
  FaList,
  FaTimes,
  FaClock,
  FaExclamationTriangle,
  FaEdit,
  FaTrash,
  FaSave,
  FaCheckCircle,
  FaGraduationCap
} from "react-icons/fa";

const StudentAllocation = () => {
  const [allStudents, setAllStudents] = useState([]);
  const [selectedHall, setSelectedHall] = useState("Digital Lab 101");
  const [hallsList] = useState(["Digital Lab 101", "Digital Lab 102", "Hall 201 (Main)", "Hall 202 (Annex)"]);
  const [viewMode, setViewMode] = useState("exams"); // "exams" (default) | "grid" | "all-roster" | "unallocated"
  const [searchQuery, setSearchQuery] = useState("");
  const [isAllocating, setIsAllocating] = useState(false);
  const [selectedStudentModal, setSelectedStudentModal] = useState(null);
  const [filterLevel, setFilterLevel] = useState("All");

  // In-Place Seating Record Editing State
  const [isEditingModal, setIsEditingModal] = useState(false);
  const [editFormData, setEditFormData] = useState({
    Room: "",
    Bench: 1,
    SeatPosition: "Left",
    SeatNumber: "",
    PaperSet: "Set A",
    ExamType: "Regular"
  });

  const fetchStudents = async () => {
    try {
      const response = await fetch("http://localhost:5000/api/students");
      if (response.ok) {
        const data = await response.json();
        setAllStudents(data);
      }
    } catch (error) {
      console.error("Failed to fetch student allocations:", error);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, []);

  const handleAutoAllocate = async () => {
    try {
      setIsAllocating(true);
      const res = await fetch("http://localhost:5000/api/students/allocate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          halls: hallsList.map(h => ({ name: h, capacity: 30, benches: 15 }))
        })
      });
      if (res.ok) {
        await fetchStudents();
      }
    } catch (err) {
      console.error("Allocation error:", err);
    } finally {
      setIsAllocating(false);
    }
  };

  const handleResetHallSeating = async (hallToReset) => {
    const targetHall = hallToReset || selectedHall;
    if (!window.confirm(`Are you sure you want to clear all seat assignments in ${targetHall}?`)) {
      return;
    }
    try {
      const seated = allStudents.filter(s => s.Room && s.Room.toLowerCase() === targetHall.toLowerCase());
      await Promise.all(
        seated.map(s =>
          fetch(`http://localhost:5000/api/students/unallocate-student/${s.HallTicket}`, { method: "POST" })
        )
      );
      await fetchStudents();
    } catch (err) {
      console.error("Reset error:", err);
    }
  };

  const handleDeleteExam = async (examName) => {
    if (!window.confirm(`Are you sure you want to delete the entire examination record '${examName}' and all its candidate allocations? This action cannot be undone.`)) {
      return;
    }
    try {
      const res = await fetch(`http://localhost:5000/api/students/exam/${encodeURIComponent(examName)}`, {
        method: "DELETE"
      });
      if (res.ok) {
        await fetchStudents();
      }
    } catch (err) {
      console.error("Error deleting exam:", err);
    }
  };

  const handleClearExamSeating = async (examName) => {
    if (!window.confirm(`Clear seating allocation for all candidates in '${examName}'? (Students will be returned to pending queue)`)) {
      return;
    }
    try {
      const res = await fetch(`http://localhost:5000/api/students/unallocate-exam/${encodeURIComponent(examName)}`, {
        method: "POST"
      });
      if (res.ok) {
        await fetchStudents();
      }
    } catch (err) {
      console.error("Error clearing exam seating:", err);
    }
  };

  const handleUnseatStudent = async (hallTicket) => {
    try {
      const res = await fetch(`http://localhost:5000/api/students/unallocate-student/${hallTicket}`, {
        method: "POST"
      });
      if (res.ok) {
        await fetchStudents();
        if (selectedStudentModal && selectedStudentModal.HallTicket === hallTicket) {
          setSelectedStudentModal(null);
        }
      }
    } catch (err) {
      console.error("Error unseating candidate:", err);
    }
  };

  const handleDeleteStudent = async (hallTicket) => {
    if (!window.confirm(`Permanently delete candidate ${hallTicket}? This action cannot be undone.`)) {
      return;
    }
    try {
      const res = await fetch(`http://localhost:5000/api/students/student/${hallTicket}`, {
        method: "DELETE"
      });
      if (res.ok) {
        await fetchStudents();
        if (selectedStudentModal && selectedStudentModal.HallTicket === hallTicket) {
          setSelectedStudentModal(null);
        }
      }
    } catch (err) {
      console.error("Error deleting candidate:", err);
    }
  };

  const handleOpenEditModal = (student) => {
    setSelectedStudentModal(student);
    setIsEditingModal(true);
    setEditFormData({
      Room: student.Room && student.Room !== "TBD" ? student.Room : selectedHall,
      Bench: student.Bench || 1,
      SeatPosition: student.SeatPosition || "Left",
      SeatNumber: student.SeatNumber && student.SeatNumber !== "TBD" ? student.SeatNumber : `B${student.Bench || 1}-${student.SeatPosition === "Right" ? "R" : "L"}`,
      PaperSet: student.PaperSet || "Set A",
      ExamType: student.ExamType || "Regular"
    });
  };

  const handleSaveSeatingEdits = async () => {
    if (!selectedStudentModal) return;
    try {
      const payload = {
        Room: editFormData.Room,
        Bench: Number(editFormData.Bench),
        SeatPosition: editFormData.SeatPosition,
        SeatNumber: editFormData.SeatNumber || `B${editFormData.Bench}-${editFormData.SeatPosition === "Right" ? "R" : "L"}`,
        PaperSet: editFormData.PaperSet,
        ExamType: editFormData.ExamType,
        Row: Math.ceil(Number(editFormData.Bench) / 5)
      };

      const res = await fetch(`http://localhost:5000/api/students/student/${selectedStudentModal.HallTicket}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        await fetchStudents();
        setIsEditingModal(false);
        setSelectedStudentModal(null);
      }
    } catch (err) {
      console.error("Save edit error:", err);
    }
  };

  const handleToggleAttendance = async (hallTicket, currentStatus) => {
    const cycle = {
      "Not Marked": "Present",
      "Present": "Absent",
      "Absent": "Malpractice",
      "Malpractice": "Not Marked"
    };
    const nextStatus = cycle[currentStatus || "Not Marked"] || "Present";
    try {
      await fetch(`http://localhost:5000/api/students/student/${hallTicket}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ Attendance: nextStatus })
      });
      setAllStudents(prev => prev.map(s =>
        s.HallTicket.toUpperCase() === hallTicket.toUpperCase() ? { ...s, Attendance: nextStatus } : s
      ));
    } catch (err) {
      console.error("Error updating attendance:", err);
      setAllStudents(prev => prev.map(s =>
        s.HallTicket.toUpperCase() === hallTicket.toUpperCase() ? { ...s, Attendance: nextStatus } : s
      ));
    }
  };

  // Active hall students for grid view
  const hallStudents = allStudents.filter(
    s => s.Room && s.Room.toLowerCase() === selectedHall.toLowerCase()
  );

  // Unallocated students (Room is TBD or not set)
  const unallocatedStudents = allStudents.filter(
    s => !s.Room || s.Room === "TBD"
  );

  // Filter helper
  const filterCandidate = (s) => {
    const matchesSearch = !searchQuery.trim() ||
      (s.HallTicket || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (s.Name || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (s.CollegeName || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (s.Branch || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (s.ExamName || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (s.Room || "").toLowerCase().includes(searchQuery.toLowerCase());

    const matchesLevel = filterLevel === "All" || (s.EducationLevel || "").toLowerCase() === filterLevel.toLowerCase();

    return matchesSearch && matchesLevel;
  };

  // Filtered students for Master Table
  const masterFilteredStudents = allStudents.filter(filterCandidate);

  // Group all students by Examination Record Collection (ExamName + ExamType)
  const examCollections = [];
  const examMap = new Map();

  allStudents.forEach(st => {
    const examKey = (st.ExamName || "General Examination") + "___" + (st.ExamType || "Regular");
    if (!examMap.has(examKey)) {
      examMap.set(examKey, {
        key: examKey,
        examName: st.ExamName || "General Examination",
        examType: st.ExamType || "Regular",
        collegeName: st.CollegeName || "Main Campus / College",
        educationLevel: st.EducationLevel || "Exam",
        branch: st.Branch || "General",
        yearOfStudy: st.YearOfStudy || "",
        students: []
      });
    }
    examMap.get(examKey).students.push(st);
  });

  examMap.forEach(v => examCollections.push(v));

  const occupiedCount = hallStudents.length;
  const totalAllocatedAllRooms = allStudents.filter(s => s.Room && s.Room !== "TBD").length;

  const getSetColor = (set) => {
    switch (set) {
      case "Set A": case "Set Q1": return "#2563eb";
      case "Set B": case "Set Q2": return "#7c3aed";
      case "Set C": return "#059669";
      case "Set D": return "#d97706";
      default: return "#4f46e5";
    }
  };

  // Generate visual benches for single hall view: 15 benches
  const benchGrid = [];
  for (let b = 1; b <= 15; b++) {
    const leftStudent = hallStudents.find(s =>
      (s.Bench === b && s.SeatPosition === "Left") ||
      s.SeatNumber === `B${b}-L` ||
      s.SeatNumber === `R${Math.ceil(b / 5)}-B${((b - 1) % 5) + 1}-L`
    );
    const rightStudent = hallStudents.find(s =>
      (s.Bench === b && s.SeatPosition === "Right") ||
      s.SeatNumber === `B${b}-R` ||
      s.SeatNumber === `R${Math.ceil(b / 5)}-B${((b - 1) % 5) + 1}-R`
    );
    benchGrid.push({
      benchNumber: b,
      rowNumber: Math.ceil(b / 5),
      left: leftStudent || null,
      right: rightStudent || null
    });
  }

  return (
    <div className="simple-seating-page">
      {/* ── HEADER & TOP STATUS CARDS ── */}
      <div className="simple-seating-header no-print">
        <div>
          <h2>Examination Records & Seating Allocation Management</h2>
          <p>
            Complete examination record collections with allocated candidate rosters, room assignments, 
            anti-cheating paper sets (A, B, C, D), and direct edit/delete capabilities.
          </p>
        </div>

        {/* ── TOP METRIC CHIPS ── */}
        <div className="metrics-strip-row no-print">
          <div className="metric-chip">
            <span className="chip-label">Examination Collections:</span>
            <span className="chip-value blue">{examCollections.length} Exams</span>
          </div>
          <div className="metric-chip">
            <span className="chip-label">Total Uploaded Candidates:</span>
            <span className="chip-value purple">{allStudents.length} Students</span>
          </div>
          <div className="metric-chip">
            <span className="chip-label">Seated in Halls:</span>
            <span className="chip-value green">{totalAllocatedAllRooms} / {allStudents.length}</span>
          </div>
          <div className="metric-chip">
            <span className="chip-label">Pending Allocation:</span>
            <span className={`chip-value ${unallocatedStudents.length > 0 ? "orange" : "gray"}`}>
              {unallocatedStudents.length} Students
            </span>
          </div>
        </div>

        {/* ── NAVBAR WITH VIEW TOGGLES & ACTIONS ── */}
        <div className="hall-control-navbar no-print">
          <div className="view-mode-pill-toggle">
            <button
              className={`view-pill-btn ${viewMode === "exams" ? "active" : ""}`}
              onClick={() => setViewMode("exams")}
              title="View all examination record collections with complete seating details"
            >
              <FaGraduationCap /> All Exam Records ({examCollections.length})
            </button>
            <button
              className={`view-pill-btn ${viewMode === "grid" ? "active" : ""}`}
              onClick={() => setViewMode("grid")}
              title="Visual 3D classroom desk layout for selected hall"
            >
              <FaThLarge /> Room Desk Map
            </button>
            <button
              className={`view-pill-btn ${viewMode === "all-roster" ? "active" : ""}`}
              onClick={() => setViewMode("all-roster")}
              title="Full master table of all candidates across all exams"
            >
              <FaList /> Master Roster ({allStudents.length})
            </button>
            {unallocatedStudents.length > 0 && (
              <button
                className={`view-pill-btn ${viewMode === "unallocated" ? "active" : ""}`}
                onClick={() => setViewMode("unallocated")}
                title="Candidates awaiting room assignment"
              >
                <FaExclamationTriangle style={{ color: "#d97706" }} /> Pending ({unallocatedStudents.length})
              </button>
            )}
          </div>

          <div className="action-buttons-strip">
            <button
              className="btn-seating-action allocate"
              onClick={handleAutoAllocate}
              disabled={isAllocating || allStudents.length === 0}
              title="Automatically distribute candidates across rooms and benches with anti-cheating paper sets"
            >
              <FaCogs className={isAllocating ? "spin" : ""} />
              <span>{isAllocating ? "Allocating Desks..." : "⚡ Auto-Allocate All"}</span>
            </button>

            {viewMode === "grid" && (
              <button
                className="btn-seating-action clear"
                onClick={() => handleResetHallSeating(selectedHall)}
                disabled={occupiedCount === 0}
                title="Clear seating in this hall"
              >
                <FaUndo /> Clear Room
              </button>
            )}

            <button
              className="btn-seating-action print"
              onClick={() => window.print()}
              disabled={allStudents.length === 0}
              title="Print seating plan dossiers"
            >
              <FaPrint /> Print Seating Plan
            </button>
          </div>
        </div>

        {/* ── ROOM SELECTOR TABS (Visible in Grid Mode) ── */}
        {viewMode === "grid" && (
          <div className="hall-tabs-row" style={{ marginTop: "12px" }}>
            {hallsList.map(h => (
              <button
                key={h}
                className={`hall-selector-pill ${selectedHall === h ? "active" : ""}`}
                onClick={() => setSelectedHall(h)}
              >
                <FaBuilding style={{ marginRight: "6px" }} />
                {h}
                <span className="pill-count-badge">
                  {allStudents.filter(s => s.Room && s.Room.toLowerCase() === h.toLowerCase()).length}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ── SEARCH & LEVEL FILTER SUBBAR ── */}
      <div className="search-subbar-row no-print">
        <div className="simple-search-box">
          <FaSearch className="search-icon-sm" />
          <input
            type="text"
            placeholder="Search candidates by Roll No, Name, College, Exam Name, or Room..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="simple-search-input"
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery("")} className="clear-btn">&times;</button>
          )}
        </div>

        <div className="filter-dropdown-pill">
          <span>Filter Course:</span>
          <select value={filterLevel} onChange={(e) => setFilterLevel(e.target.value)}>
            <option value="All">All Education Levels</option>
            <option value="B.Tech">B.Tech / B.E</option>
            <option value="Degree">Degree (B.Sc / B.Com)</option>
            <option value="Intermediate">Intermediate (11th & 12th)</option>
            <option value="SSC">SSC (10th Standard)</option>
            <option value="Competitive Exam">Competitive Exams</option>
          </select>
        </div>

        <div className="paper-sets-legend">
          <span>Paper Sets:</span>
          <span className="legend-chip set-a">Set A</span>
          <span className="legend-chip set-b">Set B</span>
          <span className="legend-chip set-c">Set C</span>
          <span className="legend-chip set-d">Set D</span>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════ */}
      {/* ── DEFAULT VIEW: EXAMINATION RECORDS COLLECTIONS ──────────────────── */}
      {/* ══════════════════════════════════════════════════════════════════════ */}
      {viewMode === "exams" && (
        <div className="exam-collections-wrapper no-print">
          {examCollections.length === 0 ? (
            <div className="empty-hall-alert">
              <FaGraduationCap style={{ fontSize: "3rem", color: "#94a3b8", marginBottom: "12px" }} />
              <h3>No Examination Records Uploaded Yet</h3>
              <p>
                Upload an Excel roster from the Command Dashboard to create an Examination Record Collection with
                candidates, rooms, and seating allocations.
              </p>
            </div>
          ) : (
            examCollections.map((exam) => {
              const displayedStudents = exam.students.filter(filterCandidate);
              const allocatedStudents = exam.students.filter(s => s.Room && s.Room !== "TBD");

              // Compute distinct rooms used in this exam
              const roomsUsed = Array.from(new Set(allocatedStudents.map(s => s.Room))).filter(Boolean);

              // Paper set counts
              const setACount = exam.students.filter(s => s.PaperSet === "Set A" || s.PaperSet === "Set Q1").length;
              const setBCount = exam.students.filter(s => s.PaperSet === "Set B" || s.PaperSet === "Set Q2").length;
              const setCCount = exam.students.filter(s => s.PaperSet === "Set C").length;
              const setDCount = exam.students.filter(s => s.PaperSet === "Set D").length;

              return (
                <div key={exam.key} className="exam-record-card">
                  {/* Examination Header */}
                  <div className="exam-record-header">
                    <div className="exam-title-badge-group">
                      <div className="exam-title-row">
                        <h3>
                          <FaGraduationCap style={{ color: "#4f46e5" }} />
                          <span>{exam.examName}</span>
                        </h3>
                        <span className={`exam-type-pill ${(exam.examType || "Regular").toLowerCase()}`}>
                          {exam.examType || "Regular"}
                        </span>
                      </div>

                      <div className="exam-meta-pills">
                        <span className="exam-inst-pill" title={exam.collegeName}>
                          <FaBuilding style={{ fontSize: "0.75rem", color: "#6366f1" }} />
                          {exam.collegeName}
                        </span>
                        <span className="level-badge-pill">
                          {exam.educationLevel} {exam.yearOfStudy ? `• ${exam.yearOfStudy}` : ""}
                        </span>
                        <span className="exam-counts-pill">
                          {exam.students.length} Candidates ({allocatedStudents.length} Seated)
                        </span>
                        {roomsUsed.length > 0 && (
                          <span className="exam-rooms-pill">
                            Rooms: {roomsUsed.join(", ")}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Examination Action Buttons */}
                    <div className="exam-header-actions">
                      <button
                        className="btn-exam-action allocate"
                        onClick={handleAutoAllocate}
                        disabled={isAllocating}
                        title="Auto allocate seating for this examination"
                      >
                        <FaCogs className={isAllocating ? "spin" : ""} /> Auto-Allocate
                      </button>

                      {allocatedStudents.length > 0 && (
                        <button
                          className="btn-exam-action clear"
                          onClick={() => handleClearExamSeating(exam.examName)}
                          title="Clear seating assignments for all candidates in this exam"
                        >
                          <FaUndo /> Clear Seating
                        </button>
                      )}

                      <button
                        className="btn-exam-action delete"
                        onClick={() => handleDeleteExam(exam.examName)}
                        title="Delete this entire examination collection and its candidates"
                      >
                        <FaTrash /> Delete Exam
                      </button>
                    </div>
                  </div>

                  {/* Summary Substrip: Rooms Breakdown & Paper Sets */}
                  <div className="exam-breakdown-substrip">
                    <div className="exam-rooms-summary-tags">
                      <span style={{ fontWeight: 700, color: "#475569" }}>Allocated Halls:</span>
                      {roomsUsed.length === 0 ? (
                        <span style={{ color: "#ea580c", fontWeight: 600 }}>Awaiting Room Allocation</span>
                      ) : (
                        roomsUsed.map(r => {
                          const countInRoom = exam.students.filter(s => s.Room === r).length;
                          return (
                            <span key={r} className="room-summary-chip">
                              <FaBuilding style={{ color: "#4338ca", fontSize: "0.75rem" }} />
                              {r}: <strong>{countInRoom} Desks</strong>
                            </span>
                          );
                        })
                      )}
                    </div>

                    <div className="room-collection-sets">
                      <span className="room-set-pill-sm" style={{ background: "#2563eb" }}>Set A: {setACount}</span>
                      <span className="room-set-pill-sm" style={{ background: "#7c3aed" }}>Set B: {setBCount}</span>
                      <span className="room-set-pill-sm" style={{ background: "#059669" }}>Set C: {setCCount}</span>
                      <span className="room-set-pill-sm" style={{ background: "#d97706" }}>Set D: {setDCount}</span>
                    </div>
                  </div>

                  {/* Candidate Details Table for this Examination */}
                  <div className="table-responsive">
                    <table className="clean-candidate-table">
                      <thead>
                        <tr>
                          <th>#</th>
                          <th>Hall Ticket</th>
                          <th>Candidate Name</th>
                          <th>Branch / Stream</th>
                          <th>Allocated Hall</th>
                          <th>Desk Code</th>
                          <th>Paper Set</th>
                          <th>Attendance</th>
                          <th style={{ minWidth: "150px" }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {displayedStudents.length === 0 ? (
                          <tr>
                            <td colSpan="9" style={{ textAlign: "center", padding: "28px", color: "#64748b" }}>
                              No candidates match your search query in this exam.
                            </td>
                          </tr>
                        ) : (
                          displayedStudents.map((st, idx) => (
                            <tr key={st.HallTicket} className={!st.Room || st.Room === "TBD" ? "row-unseated" : ""}>
                              <td>{idx + 1}</td>
                              <td>
                                <strong className="table-ht-code">{st.HallTicket}</strong>
                              </td>
                              <td>
                                <span className="table-student-name">{st.Name}</span>
                              </td>
                              <td>
                                <span style={{ fontSize: "0.82rem", color: "#475569" }}>{st.Branch || "General"}</span>
                              </td>
                              <td>
                                {st.Room && st.Room !== "TBD" ? (
                                  <span className="hall-tag-badge">{st.Room}</span>
                                ) : (
                                  <span className="unseated-tag">TBD / Unseated</span>
                                )}
                              </td>
                              <td>
                                {st.SeatNumber && st.SeatNumber !== "TBD" ? (
                                  <span className="desk-code-pill">{st.SeatNumber}</span>
                                ) : (
                                  <span className="unseated-tag">—</span>
                                )}
                              </td>
                              <td>
                                {st.PaperSet ? (
                                  <span className="paper-set-pill" style={{ background: getSetColor(st.PaperSet) }}>
                                    {st.PaperSet}
                                  </span>
                                ) : (
                                  "—"
                                )}
                              </td>
                              <td>
                                <button
                                  className={`att-pill-btn-sm ${st.Attendance || "Not Marked"}`}
                                  onClick={() => handleToggleAttendance(st.HallTicket, st.Attendance)}
                                  title="Click to toggle attendance status"
                                >
                                  {st.Attendance || "Not Marked"}
                                </button>
                              </td>
                              <td>
                                <div className="table-action-btns">
                                  <button
                                    className="btn-tbl-action edit"
                                    onClick={() => handleOpenEditModal(st)}
                                    title="Edit candidate seating"
                                  >
                                    <FaEdit /> Edit
                                  </button>
                                  {st.Room && st.Room !== "TBD" && (
                                    <button
                                      className="btn-tbl-action unseat"
                                      onClick={() => handleUnseatStudent(st.HallTicket)}
                                      title="Remove from desk (unseat)"
                                    >
                                      <FaUndo /> Unseat
                                    </button>
                                  )}
                                  <button
                                    className="btn-tbl-action delete"
                                    onClick={() => handleDeleteStudent(st.HallTicket)}
                                    title="Delete candidate completely"
                                  >
                                    <FaTrash /> Delete
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════ */}
      {/* ── VIEW 2: VISUAL ROOM DESK GRID (3D CLASSROOM MAP) ────────────────── */}
      {/* ══════════════════════════════════════════════════════════════════════ */}
      {viewMode === "grid" && (
        <div className="visual-room-card no-print">
          <div className="exam-front-stage">
            <FaChalkboard style={{ fontSize: "1.2rem", marginRight: "8px" }} />
            <span>FRONT OF EXAMINATION HALL &bull; {selectedHall.toUpperCase()} &bull; INVIGILATOR PODIUM & BIOMETRIC VERIFICATION</span>
          </div>

          {occupiedCount === 0 ? (
            <div className="empty-hall-alert">
              <FaBuilding style={{ fontSize: "2.8rem", color: "#94a3b8", marginBottom: "12px" }} />
              <h3>No Candidates Seated in {selectedHall} Yet</h3>
              <p>
                There are <strong>{allStudents.length} candidates</strong> currently in the database.
                Click <strong>"⚡ Auto-Allocate All"</strong> above to distribute students across benches
                with anti-cheating separation and jumbled paper sets (A, B, C, D).
              </p>
              {allStudents.length > 0 && (
                <button className="btn-seating-action allocate" style={{ marginTop: "14px" }} onClick={handleAutoAllocate}>
                  <FaCogs /> Allocate All {allStudents.length} Students Now
                </button>
              )}
            </div>
          ) : (
            <div className="hall-benches-grid">
              {benchGrid.map((bench) => (
                <div key={bench.benchNumber} className="classroom-bench-card">
                  <div className="bench-header-bar">
                    <span className="bench-tag">Row {bench.rowNumber} &bull; Bench {bench.benchNumber}</span>
                  </div>

                  <div className="bench-desks-row">
                    {/* Left Desk */}
                    <div className="desk-slot">
                      {bench.left ? (
                        <div className="occupied-desk-card" onClick={() => { setSelectedStudentModal(bench.left); setIsEditingModal(false); }}>
                          <div className="desk-card-top">
                            <span className="desk-code">{bench.left.SeatNumber || `B${bench.benchNumber}-L`}</span>
                            <div style={{ display: "flex", gap: "4px", alignItems: "center" }}>
                              <span
                                className="paper-set-pill"
                                style={{ background: getSetColor(bench.left.PaperSet) }}
                              >
                                {bench.left.PaperSet || "Set A"}
                              </span>
                              <button
                                className="desk-quick-action-btn edit"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleOpenEditModal(bench.left);
                                }}
                                title="Edit seating record"
                              >
                                <FaEdit />
                              </button>
                              <button
                                className="desk-quick-action-btn unseat"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleUnseatStudent(bench.left.HallTicket);
                                }}
                                title="Remove seating (unseat)"
                              >
                                <FaUndo />
                              </button>
                            </div>
                          </div>

                          <div className="candidate-name" title={bench.left.Name}>{bench.left.Name}</div>
                          <div className="candidate-ht">{bench.left.HallTicket}</div>

                          <div className="candidate-course-badge">
                            <span>{bench.left.EducationLevel || "Exam"}</span>
                            {bench.left.Branch && <span className="branch-tag">• {bench.left.Branch}</span>}
                          </div>

                          <div className="candidate-college" title={bench.left.CollegeName}>
                            {bench.left.CollegeName || "College"}
                          </div>

                          {bench.left.ExamShift && (
                            <div className="candidate-shift-sm" title={bench.left.ExamShift}>
                              <FaClock style={{ fontSize: "0.7rem", marginRight: "4px" }} />
                              {bench.left.ExamShift.includes("Morning") ? "Morning Shift" : bench.left.ExamShift.includes("Afternoon") ? "Afternoon Shift" : bench.left.ExamShift}
                            </div>
                          )}

                          <div className="attendance-indicator" onClick={(e) => e.stopPropagation()}>
                            <button
                              className={`att-pill-btn ${bench.left.Attendance || "Not Marked"}`}
                              onClick={() => handleToggleAttendance(bench.left.HallTicket, bench.left.Attendance)}
                              title="Click to toggle attendance status"
                            >
                              {bench.left.Attendance === "Present" ? "✓ Present" : bench.left.Attendance === "Absent" ? "✗ Absent" : bench.left.Attendance === "Malpractice" ? "⚠ Malpractice" : "Mark Attendance"}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="vacant-desk-card">
                          <span>+ Vacant Desk (Left)</span>
                        </div>
                      )}
                    </div>

                    {/* Desk Aisle Divider */}
                    <div className="bench-aisle-divider"></div>

                    {/* Right Desk */}
                    <div className="desk-slot">
                      {bench.right ? (
                        <div className="occupied-desk-card" onClick={() => { setSelectedStudentModal(bench.right); setIsEditingModal(false); }}>
                          <div className="desk-card-top">
                            <span className="desk-code">{bench.right.SeatNumber || `B${bench.benchNumber}-R`}</span>
                            <div style={{ display: "flex", gap: "4px", alignItems: "center" }}>
                              <span
                                className="paper-set-pill"
                                style={{ background: getSetColor(bench.right.PaperSet) }}
                              >
                                {bench.right.PaperSet || "Set B"}
                              </span>
                              <button
                                className="desk-quick-action-btn edit"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleOpenEditModal(bench.right);
                                }}
                                title="Edit seating record"
                              >
                                <FaEdit />
                              </button>
                              <button
                                className="desk-quick-action-btn unseat"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleUnseatStudent(bench.right.HallTicket);
                                }}
                                title="Remove seating (unseat)"
                              >
                                <FaUndo />
                              </button>
                            </div>
                          </div>

                          <div className="candidate-name" title={bench.right.Name}>{bench.right.Name}</div>
                          <div className="candidate-ht">{bench.right.HallTicket}</div>

                          <div className="candidate-course-badge">
                            <span>{bench.right.EducationLevel || "Exam"}</span>
                            {bench.right.Branch && <span className="branch-tag">• {bench.right.Branch}</span>}
                          </div>

                          <div className="candidate-college" title={bench.right.CollegeName}>
                            {bench.right.CollegeName || "College"}
                          </div>

                          {bench.right.ExamShift && (
                            <div className="candidate-shift-sm" title={bench.right.ExamShift}>
                              <FaClock style={{ fontSize: "0.7rem", marginRight: "4px" }} />
                              {bench.right.ExamShift.includes("Morning") ? "Morning Shift" : bench.right.ExamShift.includes("Afternoon") ? "Afternoon Shift" : bench.right.ExamShift}
                            </div>
                          )}

                          <div className="attendance-indicator" onClick={(e) => e.stopPropagation()}>
                            <button
                              className={`att-pill-btn ${bench.right.Attendance || "Not Marked"}`}
                              onClick={() => handleToggleAttendance(bench.right.HallTicket, bench.right.Attendance)}
                              title="Click to toggle attendance status"
                            >
                              {bench.right.Attendance === "Present" ? "✓ Present" : bench.right.Attendance === "Absent" ? "✗ Absent" : bench.right.Attendance === "Malpractice" ? "⚠ Malpractice" : "Mark Attendance"}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="vacant-desk-card">
                          <span>+ Vacant Desk (Right)</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════ */}
      {/* ── VIEW 3: FULL MASTER CANDIDATE ROSTER TABLE ─────────────────────── */}
      {/* ══════════════════════════════════════════════════════════════════════ */}
      {viewMode === "all-roster" && (
        <div className="table-view-card no-print">
          <div className="table-card-head">
            <div>
              <h3>Master Uploaded Candidates Roster ({masterFilteredStudents.length} Students)</h3>
              <p style={{ margin: "4px 0 0 0", fontSize: "0.85rem", color: "#64748b" }}>
                Complete consolidated list of created seating records across all exams. You can directly edit seating parameters, unseat candidates, or delete records.
              </p>
            </div>
            <button className="btn-seating-action allocate" onClick={handleAutoAllocate} disabled={isAllocating}>
              <FaCogs /> Re-Run Seating Allocation
            </button>
          </div>

          <div className="table-responsive">
            <table className="clean-candidate-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Hall Ticket</th>
                  <th>Candidate Name</th>
                  <th>Examination Name</th>
                  <th>College / Institution</th>
                  <th>Exam Type</th>
                  <th>Assigned Hall</th>
                  <th>Desk / Seat</th>
                  <th>Paper Set</th>
                  <th>Attendance</th>
                  <th style={{ minWidth: "150px" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {masterFilteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan="11" style={{ textAlign: "center", padding: "36px", color: "#64748b" }}>
                      No candidate records found matching your filters.
                    </td>
                  </tr>
                ) : (
                  masterFilteredStudents.map((st, idx) => (
                    <tr key={st.HallTicket} className={!st.Room || st.Room === "TBD" ? "row-unseated" : ""}>
                      <td>{idx + 1}</td>
                      <td>
                        <strong className="table-ht-code">{st.HallTicket}</strong>
                      </td>
                      <td>
                        <span className="table-student-name">{st.Name}</span>
                      </td>
                      <td>
                        <span style={{ fontWeight: 600, color: "#1e293b" }}>{st.ExamName || "—"}</span>
                      </td>
                      <td>
                        <span className="table-inst-name" title={st.CollegeName}>{st.CollegeName || "—"}</span>
                      </td>
                      <td>
                        <span className={`exam-type-pill ${(st.ExamType || "Regular").toLowerCase()}`}>
                          {st.ExamType || "Regular"}
                        </span>
                      </td>
                      <td>
                        {st.Room && st.Room !== "TBD" ? (
                          <span className="hall-tag-badge">{st.Room}</span>
                        ) : (
                          <span className="unseated-tag">TBD / Unseated</span>
                        )}
                      </td>
                      <td>
                        {st.SeatNumber && st.SeatNumber !== "TBD" ? (
                          <span className="desk-code-pill">{st.SeatNumber}</span>
                        ) : (
                          <span className="unseated-tag">—</span>
                        )}
                      </td>
                      <td>
                        {st.PaperSet ? (
                          <span className="paper-set-pill" style={{ background: getSetColor(st.PaperSet) }}>
                            {st.PaperSet}
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td>
                        <button
                          className={`att-pill-btn-sm ${st.Attendance || "Not Marked"}`}
                          onClick={() => handleToggleAttendance(st.HallTicket, st.Attendance)}
                          title="Click to toggle attendance"
                        >
                          {st.Attendance || "Not Marked"}
                        </button>
                      </td>
                      <td>
                        <div className="table-action-btns">
                          <button
                            className="btn-tbl-action edit"
                            onClick={() => handleOpenEditModal(st)}
                            title="Edit seating parameters"
                          >
                            <FaEdit /> Edit
                          </button>
                          {st.Room && st.Room !== "TBD" && (
                            <button
                              className="btn-tbl-action unseat"
                              onClick={() => handleUnseatStudent(st.HallTicket)}
                              title="Remove from desk (unseat)"
                            >
                              <FaUndo /> Unseat
                            </button>
                          )}
                          <button
                            className="btn-tbl-action delete"
                            onClick={() => handleDeleteStudent(st.HallTicket)}
                            title="Delete candidate completely"
                          >
                            <FaTrash /> Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════ */}
      {/* ── VIEW 4: UNALLOCATED / PENDING QUEUE ─────────────────────────────── */}
      {/* ══════════════════════════════════════════════════════════════════════ */}
      {viewMode === "unallocated" && (
        <div className="table-view-card no-print">
          <div className="table-card-head">
            <div>
              <h3>Pending Seating Allocation Queue ({unallocatedStudents.length} Students)</h3>
              <p style={{ margin: "4px 0 0 0", fontSize: "0.85rem", color: "#64748b" }}>
                Candidates uploaded into database who have not yet been placed into an examination hall desk.
              </p>
            </div>
            {unallocatedStudents.length > 0 && (
              <button className="btn-seating-action allocate" onClick={handleAutoAllocate} disabled={isAllocating}>
                <FaCogs /> Allocate All {unallocatedStudents.length} Candidates
              </button>
            )}
          </div>

          <div className="table-responsive">
            <table className="clean-candidate-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Hall Ticket</th>
                  <th>Candidate Name</th>
                  <th>Examination Name</th>
                  <th>College</th>
                  <th>Education Level</th>
                  <th>Exam Type</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {unallocatedStudents.length === 0 ? (
                  <tr>
                    <td colSpan="8" style={{ textAlign: "center", padding: "36px", color: "#16a34a" }}>
                      <FaCheckCircle style={{ fontSize: "1.5rem", marginBottom: "8px" }} />
                      <p style={{ margin: 0, fontWeight: 600 }}>All registered candidates have been allocated seats!</p>
                    </td>
                  </tr>
                ) : (
                  unallocatedStudents.map((st, idx) => (
                    <tr key={st.HallTicket}>
                      <td>{idx + 1}</td>
                      <td><strong className="table-ht-code">{st.HallTicket}</strong></td>
                      <td>{st.Name}</td>
                      <td>{st.ExamName || "—"}</td>
                      <td>{st.CollegeName || "—"}</td>
                      <td><span className="level-badge-pill">{st.EducationLevel || "Exam"}</span></td>
                      <td>
                        <span className={`exam-type-pill ${(st.ExamType || "Regular").toLowerCase()}`}>
                          {st.ExamType || "Regular"}
                        </span>
                      </td>
                      <td>
                        <div className="table-action-btns">
                          <button
                            className="btn-tbl-action edit"
                            onClick={() => handleOpenEditModal(st)}
                            title="Assign desk manually"
                          >
                            <FaEdit /> Allocate / Edit
                          </button>
                          <button
                            className="btn-tbl-action delete"
                            onClick={() => handleDeleteStudent(st.HallTicket)}
                            title="Delete candidate completely"
                          >
                            <FaTrash /> Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── CANDIDATE DETAILS & SEATING EDIT MODAL ── */}
      {selectedStudentModal && (
        <div className="simple-modal-backdrop no-print" onClick={() => setSelectedStudentModal(null)}>
          <div className="simple-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="simple-modal-head">
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <div className="modal-avatar-circle">
                  {selectedStudentModal.Name ? selectedStudentModal.Name.charAt(0) : "S"}
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: "1.1rem" }}>{selectedStudentModal.Name}</h3>
                  <span style={{ fontSize: "0.85rem", color: "#4338ca", fontWeight: 700 }}>
                    {selectedStudentModal.HallTicket}
                  </span>
                </div>
              </div>
              <button className="simple-modal-close" onClick={() => setSelectedStudentModal(null)}>
                <FaTimes />
              </button>
            </div>

            {isEditingModal ? (
              /* IN-PLACE SEATING RECORD EDIT FORM */
              <div className="edit-seating-form-container">
                <div className="edit-form-notice">
                  <FaEdit style={{ marginRight: "6px" }} />
                  <span>Update seating allocation, hall, desk code, or question paper set.</span>
                </div>

                <div className="edit-form-grid">
                  <div className="edit-form-field">
                    <label>Examination Hall</label>
                    <select
                      value={editFormData.Room}
                      onChange={(e) => setEditFormData({ ...editFormData, Room: e.target.value })}
                    >
                      {hallsList.map(h => (
                        <option key={h} value={h}>{h}</option>
                      ))}
                      <option value="TBD">TBD (Unseat / Put in Pending)</option>
                    </select>
                  </div>

                  <div className="edit-form-field">
                    <label>Bench Number (1 - 15)</label>
                    <input
                      type="number"
                      min="1"
                      max="15"
                      value={editFormData.Bench}
                      onChange={(e) => {
                        const b = e.target.value;
                        const pos = editFormData.SeatPosition === "Right" ? "R" : "L";
                        setEditFormData({
                          ...editFormData,
                          Bench: b,
                          SeatNumber: `B${b}-${pos}`
                        });
                      }}
                    />
                  </div>

                  <div className="edit-form-field">
                    <label>Seat Position</label>
                    <select
                      value={editFormData.SeatPosition}
                      onChange={(e) => {
                        const pos = e.target.value;
                        setEditFormData({
                          ...editFormData,
                          SeatPosition: pos,
                          SeatNumber: `B${editFormData.Bench}-${pos === "Right" ? "R" : "L"}`
                        });
                      }}
                    >
                      <option value="Left">Left Desk (L)</option>
                      <option value="Right">Right Desk (R)</option>
                    </select>
                  </div>

                  <div className="edit-form-field">
                    <label>Desk Code</label>
                    <input
                      type="text"
                      value={editFormData.SeatNumber}
                      onChange={(e) => setEditFormData({ ...editFormData, SeatNumber: e.target.value })}
                      placeholder="e.g. B1-L"
                    />
                  </div>

                  <div className="edit-form-field">
                    <label>Question Paper Set</label>
                    <select
                      value={editFormData.PaperSet}
                      onChange={(e) => setEditFormData({ ...editFormData, PaperSet: e.target.value })}
                    >
                      <option value="Set A">Set A</option>
                      <option value="Set B">Set B</option>
                      <option value="Set C">Set C</option>
                      <option value="Set D">Set D</option>
                    </select>
                  </div>

                  <div className="edit-form-field">
                    <label>Exam Type</label>
                    <select
                      value={editFormData.ExamType}
                      onChange={(e) => setEditFormData({ ...editFormData, ExamType: e.target.value })}
                    >
                      <option value="Regular">Regular</option>
                      <option value="Supply">Supply</option>
                    </select>
                  </div>
                </div>

                <div className="edit-modal-footer">
                  <button
                    className="btn-modal-cancel"
                    onClick={() => setIsEditingModal(false)}
                  >
                    Cancel
                  </button>
                  <button
                    className="btn-modal-save"
                    onClick={handleSaveSeatingEdits}
                  >
                    <FaSave /> Save Changes
                  </button>
                </div>
              </div>
            ) : (
              /* VIEW CANDIDATE & SEATING DETAILS */
              <div className="simple-modal-body">
                <div className="modal-info-grid">
                  <div className="modal-info-item">
                    <span className="lbl">Examination Name</span>
                    <span className="val highlight">{selectedStudentModal.ExamName || "—"}</span>
                  </div>
                  <div className="modal-info-item">
                    <span className="lbl">Exam Type</span>
                    <span className="val">
                      <span className={`exam-type-pill ${(selectedStudentModal.ExamType || "Regular").toLowerCase()}`}>
                        {selectedStudentModal.ExamType || "Regular"}
                      </span>
                    </span>
                  </div>
                  <div className="modal-info-item">
                    <span className="lbl">College / Institution</span>
                    <span className="val">{selectedStudentModal.CollegeName || "N/A"}</span>
                  </div>
                  <div className="modal-info-item">
                    <span className="lbl">Education Level & Course</span>
                    <span className="val">{selectedStudentModal.EducationLevel || "Exam"}</span>
                  </div>
                  <div className="modal-info-item">
                    <span className="lbl">Year & Branch</span>
                    <span className="val">
                      {selectedStudentModal.YearOfStudy ? `${selectedStudentModal.YearOfStudy} • ` : ""}
                      {selectedStudentModal.Branch || "General"}
                    </span>
                  </div>
                  <div className="modal-info-item">
                    <span className="lbl">Allocated Room</span>
                    <span className="val highlight">{selectedStudentModal.Room || "TBD"}</span>
                  </div>
                  <div className="modal-info-item">
                    <span className="lbl">Assigned Desk</span>
                    <span className="val highlight">{selectedStudentModal.SeatNumber || "TBD"}</span>
                  </div>
                  <div className="modal-info-item">
                    <span className="lbl">Question Paper Set</span>
                    <span className="val">
                      <span className="paper-set-pill" style={{ background: getSetColor(selectedStudentModal.PaperSet) }}>
                        {selectedStudentModal.PaperSet || "Set A"}
                      </span>
                    </span>
                  </div>
                  <div className="modal-info-item">
                    <span className="lbl">Exam Shift</span>
                    <span className="val">{selectedStudentModal.ExamShift || "Morning Session (09:00 AM - 12:00 PM)"}</span>
                  </div>
                  <div className="modal-info-item">
                    <span className="lbl">Contact Phone</span>
                    <span className="val">{selectedStudentModal.Phone || "—"}</span>
                  </div>
                </div>

                <div className="modal-bottom-actions">
                  <button
                    className="btn-tbl-action edit"
                    onClick={() => handleOpenEditModal(selectedStudentModal)}
                    style={{ padding: "8px 16px", fontSize: "0.88rem" }}
                  >
                    <FaEdit /> Edit Seating Record
                  </button>
                  {selectedStudentModal.Room && selectedStudentModal.Room !== "TBD" && (
                    <button
                      className="btn-tbl-action unseat"
                      onClick={() => handleUnseatStudent(selectedStudentModal.HallTicket)}
                      style={{ padding: "8px 16px", fontSize: "0.88rem" }}
                    >
                      <FaUndo /> Unseat Candidate
                    </button>
                  )}
                  <button
                    className="btn-tbl-action delete"
                    onClick={() => handleDeleteStudent(selectedStudentModal.HallTicket)}
                    style={{ padding: "8px 16px", fontSize: "0.88rem" }}
                  >
                    <FaTrash /> Delete Candidate
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── PRINT-ONLY SEATING DOSSIER (Visible during Ctrl+P / window.print()) ── */}
      <div className="print-only-dossier">
        <div className="print-dossier-header">
          <h1>EXAMINATION HALL SEATING ALLOCATION PLAN</h1>
          <h2>{selectedHall.toUpperCase()} &bull; CAPACITY: {occupiedCount} CANDIDATES</h2>
          <p>Generated on {new Date().toLocaleDateString()} at {new Date().toLocaleTimeString()} &bull; Official Examination Records</p>
        </div>

        <table className="print-table">
          <thead>
            <tr>
              <th>Desk #</th>
              <th>Hall Ticket</th>
              <th>Candidate Name</th>
              <th>Branch / Stream</th>
              <th>Paper Set</th>
              <th>Invigilator Signature</th>
            </tr>
          </thead>
          <tbody>
            {hallStudents.map((st) => (
              <tr key={st.HallTicket}>
                <td><strong>{st.SeatNumber || `Bench ${st.Bench}`}</strong></td>
                <td>{st.HallTicket}</td>
                <td>{st.Name}</td>
                <td>{st.Branch}</td>
                <td><strong>{st.PaperSet}</strong></td>
                <td style={{ width: "150px" }}></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default StudentAllocation;
