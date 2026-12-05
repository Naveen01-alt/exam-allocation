import React, { useState, useEffect } from "react";
import "./ExamRecords.css";
import {
  FaClipboardList,
  FaGraduationCap,
  FaBuilding,
  FaSearch,
  FaEdit,
  FaTrash,
  FaChevronDown,
  FaChevronUp,
  FaSave,
  FaTimes,
  FaPrint,
  FaCalendarAlt
} from "react-icons/fa";

const ExamRecords = () => {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [expandedIds, setExpandedIds] = useState({});

  // Edit Exam Metadata Modal State
  const [editingExam, setEditingExam] = useState(null);
  const [examForm, setExamForm] = useState({
    examName: "",
    examType: "Regular",
    collegeName: "",
    educationLevel: "",
    examShift: "",
    examCenter: ""
  });

  // Edit Individual Student Seating Modal State
  const [editingStudentCtx, setEditingStudentCtx] = useState(null); // { recordId, student }
  const [studentForm, setStudentForm] = useState({
    Room: "Digital Lab 101",
    Bench: 1,
    SeatPosition: "Left",
    SeatNumber: "B1-L",
    PaperSet: "Set A",
    ExamType: "Regular"
  });

  const hallsList = ["Digital Lab 101", "Digital Lab 102", "Hall 201 (Main)", "Hall 202 (Annex)"];

  const fetchRecords = async () => {
    try {
      setLoading(true);
      const res = await fetch("http://localhost:5000/api/students/exam-records");
      if (res.ok) {
        const data = await res.json();
        const list = Array.isArray(data) ? data : [];
        setRecords(list);
        if (list.length > 0) {
          setExpandedIds(prev => (Object.keys(prev).length === 0 ? { [list[0].recordId]: true } : prev));
        }
      }
    } catch (err) {
      console.error("Failed to fetch exam records:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecords();
  }, []);

  const toggleExpand = (recordId) => {
    setExpandedIds(prev => ({ ...prev, [recordId]: !prev[recordId] }));
  };

  const handleDeleteRecord = async (record) => {
    if (!window.confirm(`Delete exam seating record "${record.examName}" (${record.totalCandidates} students)? This cannot be undone.`)) {
      return;
    }
    try {
      const res = await fetch(`http://localhost:5000/api/students/exam-records/${record.recordId}`, {
        method: "DELETE"
      });
      if (res.ok) {
        setRecords(prev => prev.filter(r => r.recordId !== record.recordId));
      }
    } catch (err) {
      console.error("Delete exam record error:", err);
    }
  };

  const openEditExamModal = (record) => {
    setEditingExam(record);
    setExamForm({
      examName: record.examName || "",
      examType: record.examType || "Regular",
      collegeName: record.collegeName || "",
      educationLevel: record.educationLevel || "",
      examShift: record.examShift || "",
      examCenter: record.examCenter || ""
    });
  };

  const handleSaveExamEdit = async () => {
    if (!editingExam) return;
    try {
      const updatedStudents = (editingExam.students || []).map(st => ({
        ...st,
        ExamName: examForm.examName,
        ExamType: examForm.examType,
        CollegeName: examForm.collegeName
      }));

      const res = await fetch(`http://localhost:5000/api/students/exam-records/${editingExam.recordId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...examForm,
          students: updatedStudents
        })
      });

      if (res.ok) {
        await fetchRecords();
        setEditingExam(null);
      }
    } catch (err) {
      console.error("Failed to update exam record:", err);
    }
  };

  const openEditStudentModal = (recordId, student) => {
    setEditingStudentCtx({ recordId, student });
    setStudentForm({
      Room: student.Room && student.Room !== "TBD" ? student.Room : "Digital Lab 101",
      Bench: student.Bench || 1,
      SeatPosition: student.SeatPosition || "Left",
      SeatNumber: student.SeatNumber && student.SeatNumber !== "TBD" ? student.SeatNumber : `B${student.Bench || 1}-${student.SeatPosition === "Right" ? "R" : "L"}`,
      PaperSet: student.PaperSet || "Set A",
      ExamType: student.ExamType || "Regular"
    });
  };

  const handleSaveStudentEdit = async () => {
    if (!editingStudentCtx) return;
    const { recordId, student } = editingStudentCtx;
    const targetRecord = records.find(r => r.recordId === recordId);
    if (!targetRecord) return;

    const updatedStudents = (targetRecord.students || []).map(st => {
      if (st.HallTicket === student.HallTicket) {
        return {
          ...st,
          Room: studentForm.Room,
          Bench: Number(studentForm.Bench),
          Row: Math.ceil(Number(studentForm.Bench) / 5),
          SeatPosition: studentForm.SeatPosition,
          SeatNumber: studentForm.SeatNumber || `B${studentForm.Bench}-${studentForm.SeatPosition === "Right" ? "R" : "L"}`,
          PaperSet: studentForm.PaperSet,
          ExamType: studentForm.ExamType
        };
      }
      return st;
    });

    try {
      const res = await fetch(`http://localhost:5000/api/students/exam-records/${recordId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ students: updatedStudents })
      });
      if (res.ok) {
        await fetchRecords();
        setEditingStudentCtx(null);
      }
    } catch (err) {
      console.error("Failed to update student in record:", err);
    }
  };

  const handleDeleteStudentFromRecord = async (recordId, hallTicket) => {
    if (!window.confirm(`Remove candidate ${hallTicket} from this exam seating record?`)) return;
    const targetRecord = records.find(r => r.recordId === recordId);
    if (!targetRecord) return;

    const updatedStudents = (targetRecord.students || []).filter(st => st.HallTicket !== hallTicket);
    try {
      const res = await fetch(`http://localhost:5000/api/students/exam-records/${recordId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ students: updatedStudents })
      });
      if (res.ok) {
        await fetchRecords();
      }
    } catch (err) {
      console.error("Failed to remove student from record:", err);
    }
  };

  const getSetColor = (set) => {
    switch (set) {
      case "Set A": case "Set Q1": return "#2563eb";
      case "Set B": case "Set Q2": return "#7c3aed";
      case "Set C": return "#059669";
      case "Set D": return "#d97706";
      default: return "#4f46e5";
    }
  };

  const filteredRecords = records.filter(rec => {
    const matchesType = typeFilter === "All" || (rec.examType || "Regular").toLowerCase() === typeFilter.toLowerCase();
    if (!matchesType) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const inMeta =
      (rec.examName || "").toLowerCase().includes(q) ||
      (rec.collegeName || "").toLowerCase().includes(q) ||
      (rec.educationLevel || "").toLowerCase().includes(q);
    const inStudents = (rec.students || []).some(
      st =>
        (st.HallTicket || "").toLowerCase().includes(q) ||
        (st.Name || "").toLowerCase().includes(q) ||
        (st.Room || "").toLowerCase().includes(q)
    );
    return inMeta || inStudents;
  });

  return (
    <div className="exam-records-page">
      <div className="exam-records-header no-print">
        <div>
          <h2>
            <FaClipboardList style={{ color: "#4f46e5" }} />
            <span>Exam Seating Records</span>
          </h2>
          <p>
            Stored examination seating collections. Every time seating is created on the Command Dashboard, a record is saved here for editing or deletion.
          </p>
        </div>

        <div className="records-summary-chips">
          <div className="rec-chip">
            Total Saved Exams: <strong>{records.length}</strong>
          </div>
          <div className="rec-chip">
            Total Seated Candidates: <strong>{records.reduce((sum, r) => sum + (r.allocatedCount || 0), 0)}</strong>
          </div>
        </div>
      </div>

      <div className="records-filter-bar no-print">
        <div className="records-search-box">
          <FaSearch style={{ color: "#94a3b8" }} />
          <input
            type="text"
            placeholder="Search by Exam Name, College, Room, Hall Ticket, or Student Name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery("")} style={{ border: "none", background: "none", cursor: "pointer", fontSize: "1.1rem" }}>
              &times;
            </button>
          )}
        </div>

        <div className="records-type-pills">
          {["All", "Regular", "Supply"].map(t => (
            <button
              key={t}
              className={`type-pill-btn ${typeFilter === t ? "active" : ""}`}
              onClick={() => setTypeFilter(t)}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="empty-records-box">Loading saved exam seating records...</div>
      ) : filteredRecords.length === 0 ? (
        <div className="empty-records-box">
          <FaGraduationCap style={{ fontSize: "2.5rem", color: "#cbd5e1", marginBottom: "10px" }} />
          <h3 style={{ margin: "0 0 6px 0", color: "#334155" }}>No Exam Seating Records Found</h3>
          <p style={{ margin: 0 }}>
            Go to <strong>Command Dashboard</strong>, upload a student Excel sheet, and click <strong>Run Seating Allocation</strong> to store an exam seating record here.
          </p>
        </div>
      ) : (
        <div className="records-list">
          {filteredRecords.map((rec) => {
            const isExpanded = !!expandedIds[rec.recordId];
            return (
              <div key={rec.recordId} className="record-card">
                <div className="record-card-top">
                  <div className="record-title-block">
                    <div className="record-title-line">
                      <FaGraduationCap style={{ color: "#4f46e5", fontSize: "1.2rem" }} />
                      <h3>{rec.examName}</h3>
                      <span className={`rec-type-badge ${(rec.examType || "Regular").toLowerCase()}`}>
                        {rec.examType || "Regular"}
                      </span>
                    </div>

                    <div className="record-meta-row">
                      <span className="meta-pill">
                        <FaBuilding style={{ color: "#6366f1" }} /> {rec.collegeName}
                      </span>
                      <span className="meta-pill">{rec.educationLevel} {rec.branch ? `• ${rec.branch}` : ""}</span>
                      <span className="meta-pill blue">
                        {rec.allocatedCount} / {rec.totalCandidates} Seated
                      </span>
                      {rec.roomsUsed && rec.roomsUsed.length > 0 && (
                        <span className="meta-pill">Halls: {rec.roomsUsed.join(", ")}</span>
                      )}
                      {rec.createdAt && (
                        <span className="meta-pill">
                          <FaCalendarAlt style={{ color: "#64748b" }} /> {new Date(rec.createdAt).toLocaleString()}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="record-actions-group no-print">
                    <button className="btn-rec" onClick={() => toggleExpand(rec.recordId)}>
                      {isExpanded ? <><FaChevronUp /> Hide Students</> : <><FaChevronDown /> View Students ({rec.totalCandidates})</>}
                    </button>
                    <button className="btn-rec edit" onClick={() => openEditExamModal(rec)}>
                      <FaEdit /> Edit Exam
                    </button>
                    <button className="btn-rec" onClick={() => window.print()}>
                      <FaPrint /> Print
                    </button>
                    <button className="btn-rec delete" onClick={() => handleDeleteRecord(rec)}>
                      <FaTrash /> Delete
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="record-table-wrap">
                    <table className="record-table">
                      <thead>
                        <tr>
                          <th>#</th>
                          <th>Hall Ticket</th>
                          <th>Candidate Name</th>
                          <th>Branch / Stream</th>
                          <th>Allocated Hall</th>
                          <th>Desk Code</th>
                          <th>Paper Set</th>
                          <th className="no-print">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(rec.students || []).map((st, idx) => (
                          <tr key={st.HallTicket}>
                            <td>{idx + 1}</td>
                            <td><strong style={{ color: "#3730a3" }}>{st.HallTicket}</strong></td>
                            <td>{st.Name}</td>
                            <td>{st.Branch || "General"}</td>
                            <td>{st.Room && st.Room !== "TBD" ? st.Room : "Pending"}</td>
                            <td><span className="desk-pill">{st.SeatNumber || "TBD"}</span></td>
                            <td>
                              <span className="set-pill" style={{ background: getSetColor(st.PaperSet) }}>
                                {st.PaperSet || "Set A"}
                              </span>
                            </td>
                            <td className="no-print">
                              <div style={{ display: "flex", gap: "6px" }}>
                                <button
                                  className="btn-rec edit"
                                  style={{ padding: "4px 9px", fontSize: "0.75rem" }}
                                  onClick={() => openEditStudentModal(rec.recordId, st)}
                                >
                                  <FaEdit /> Edit
                                </button>
                                <button
                                  className="btn-rec delete"
                                  style={{ padding: "4px 9px", fontSize: "0.75rem" }}
                                  onClick={() => handleDeleteStudentFromRecord(rec.recordId, st.HallTicket)}
                                >
                                  <FaTrash /> Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Edit Exam Metadata Modal */}
      {editingExam && (
        <div className="rec-modal-backdrop no-print" onClick={() => setEditingExam(null)}>
          <div className="rec-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="rec-modal-head">
              <h3>Edit Exam Record Details</h3>
              <button onClick={() => setEditingExam(null)} style={{ border: "none", background: "none", cursor: "pointer" }}>
                <FaTimes />
              </button>
            </div>
            <div className="rec-modal-body">
              <div className="rec-field full">
                <label>Examination Name</label>
                <input
                  type="text"
                  value={examForm.examName}
                  onChange={(e) => setExamForm({ ...examForm, examName: e.target.value })}
                />
              </div>
              <div className="rec-field">
                <label>Exam Type</label>
                <select
                  value={examForm.examType}
                  onChange={(e) => setExamForm({ ...examForm, examType: e.target.value })}
                >
                  <option value="Regular">Regular</option>
                  <option value="Supply">Supply</option>
                </select>
              </div>
              <div className="rec-field">
                <label>Education Level</label>
                <input
                  type="text"
                  value={examForm.educationLevel}
                  onChange={(e) => setExamForm({ ...examForm, educationLevel: e.target.value })}
                />
              </div>
              <div className="rec-field full">
                <label>College / Institution</label>
                <input
                  type="text"
                  value={examForm.collegeName}
                  onChange={(e) => setExamForm({ ...examForm, collegeName: e.target.value })}
                />
              </div>
              <div className="rec-field full">
                <label>Exam Shift / Timing</label>
                <input
                  type="text"
                  value={examForm.examShift}
                  onChange={(e) => setExamForm({ ...examForm, examShift: e.target.value })}
                />
              </div>
            </div>
            <div className="rec-modal-foot">
              <button className="btn-rec" onClick={() => setEditingExam(null)}>Cancel</button>
              <button className="btn-rec edit" onClick={handleSaveExamEdit}>
                <FaSave /> Save Exam Record
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Student Seating Inside Record Modal */}
      {editingStudentCtx && (
        <div className="rec-modal-backdrop no-print" onClick={() => setEditingStudentCtx(null)}>
          <div className="rec-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="rec-modal-head">
              <h3>Edit Seat: {editingStudentCtx.student.Name} ({editingStudentCtx.student.HallTicket})</h3>
              <button onClick={() => setEditingStudentCtx(null)} style={{ border: "none", background: "none", cursor: "pointer" }}>
                <FaTimes />
              </button>
            </div>
            <div className="rec-modal-body">
              <div className="rec-field full">
                <label>Examination Hall</label>
                <select
                  value={studentForm.Room}
                  onChange={(e) => setStudentForm({ ...studentForm, Room: e.target.value })}
                >
                  {hallsList.map(h => (
                    <option key={h} value={h}>{h}</option>
                  ))}
                  <option value="TBD">TBD (Unseated)</option>
                </select>
              </div>
              <div className="rec-field">
                <label>Bench (1 - 15)</label>
                <input
                  type="number"
                  min="1"
                  max="15"
                  value={studentForm.Bench}
                  onChange={(e) => {
                    const b = e.target.value;
                    const pos = studentForm.SeatPosition === "Right" ? "R" : "L";
                    setStudentForm({ ...studentForm, Bench: b, SeatNumber: `B${b}-${pos}` });
                  }}
                />
              </div>
              <div className="rec-field">
                <label>Seat Position</label>
                <select
                  value={studentForm.SeatPosition}
                  onChange={(e) => {
                    const pos = e.target.value;
                    setStudentForm({
                      ...studentForm,
                      SeatPosition: pos,
                      SeatNumber: `B${studentForm.Bench}-${pos === "Right" ? "R" : "L"}`
                    });
                  }}
                >
                  <option value="Left">Left Desk (L)</option>
                  <option value="Right">Right Desk (R)</option>
                </select>
              </div>
              <div className="rec-field">
                <label>Desk Code</label>
                <input
                  type="text"
                  value={studentForm.SeatNumber}
                  onChange={(e) => setStudentForm({ ...studentForm, SeatNumber: e.target.value })}
                />
              </div>
              <div className="rec-field">
                <label>Paper Set</label>
                <select
                  value={studentForm.PaperSet}
                  onChange={(e) => setStudentForm({ ...studentForm, PaperSet: e.target.value })}
                >
                  <option value="Set A">Set A</option>
                  <option value="Set B">Set B</option>
                  <option value="Set C">Set C</option>
                  <option value="Set D">Set D</option>
                </select>
              </div>
            </div>
            <div className="rec-modal-foot">
              <button className="btn-rec" onClick={() => setEditingStudentCtx(null)}>Cancel</button>
              <button className="btn-rec edit" onClick={handleSaveStudentEdit}>
                <FaSave /> Save Seat Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ExamRecords;
