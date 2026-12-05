import React, { useState, useEffect } from "react";
import "./Halls.css";
import { FaSearch, FaBuilding, FaPrint, FaUsers, FaCheckSquare, FaSquare, FaEdit, FaSave, FaTimes } from "react-icons/fa";

const Halls = () => {
  const [halls, setHalls] = useState(() => {
    try {
      const saved = localStorage.getItem("exam_configured_halls");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [newHall, setNewHall] = useState({ hallNo: "", capacity: "" });
  const [editingHallId, setEditingHallId] = useState(null);
  const [editHallForm, setEditHallForm] = useState({ hallNo: "", capacity: "" });

  useEffect(() => {
    try {
      localStorage.setItem("exam_configured_halls", JSON.stringify(halls));
    } catch (e) {
      console.error("Failed to save halls locally:", e);
    }
  }, [halls]);

  // Student Finder by Allocated Hall State
  const [activeStudents, setActiveStudents] = useState([]);
  const [examRecords, setExamRecords] = useState([]);
  const [selectedSource, setSelectedSource] = useState("active"); // "active" | recordId
  const [selectionMode, setSelectionMode] = useState("single"); // "single" | "multiple"
  const [selectedHallDropdown, setSelectedHallDropdown] = useState("ALL");
  const [selectedMultiHalls, setSelectedMultiHalls] = useState([]);
  const [studentSearch, setStudentSearch] = useState("");

  // Edit Student Seat Modal State (inside Hall Finder)
  const [editingStudent, setEditingStudent] = useState(null);
  const [studentEditForm, setStudentEditForm] = useState({
    Room: "",
    Bench: 1,
    SeatPosition: "Left",
    SeatNumber: "B1-L",
    PaperSet: "Set A"
  });

  // Parent-Level Edit Entire Hall Modal State
  const [editingParentHall, setEditingParentHall] = useState(false);
  const [parentHallForm, setParentHallForm] = useState({
    targetHall: "",
    newHallName: "",
    examShift: "",
    examCenter: ""
  });

  const fetchAllocationData = async () => {
    try {
      const [stRes, recRes] = await Promise.all([
        fetch("http://localhost:5000/api/students"),
        fetch("http://localhost:5000/api/students/exam-records")
      ]);
      if (stRes.ok) {
        const stData = await stRes.json();
        setActiveStudents(Array.isArray(stData) ? stData : []);
      }
      if (recRes.ok) {
        const recData = await recRes.json();
        setExamRecords(Array.isArray(recData) ? recData : []);
      }
    } catch (err) {
      console.error("Failed to load allocated students for hall finder:", err);
    }
  };

  useEffect(() => {
    fetchAllocationData();
  }, []);

  // Determine which student dataset is active for lookup
  const sourceStudents =
    selectedSource === "active"
      ? activeStudents
      : (examRecords.find((r) => r.recordId === selectedSource)?.students || []);

  // Only students with an assigned hall (Room !== "TBD")
  const allocatedStudents = sourceStudents.filter((s) => s.Room && s.Room !== "TBD");

  // Unique allocated halls sorted naturally
  const availableAllocatedHalls = Array.from(
    new Set(allocatedStudents.map((s) => s.Room))
  ).sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" }));

  const handleHallDropdownChange = (e) => {
    const val = e.target.value;
    if (val === "__MULTI__") {
      setSelectionMode("multiple");
      if (selectedMultiHalls.length === 0 && availableAllocatedHalls.length > 0) {
        setSelectedMultiHalls([availableAllocatedHalls[0]]);
      }
    } else {
      setSelectionMode("single");
      setSelectedHallDropdown(val);
    }
  };

  const toggleMultiHall = (hallName) => {
    setSelectedMultiHalls((prev) =>
      prev.includes(hallName)
        ? prev.filter((h) => h !== hallName)
        : [...prev, hallName]
    );
  };

  // Filter students based on selected hall(s) and search query
  const filteredAllocatedStudents = allocatedStudents
    .filter((s) => {
      if (selectionMode === "multiple") {
        if (selectedMultiHalls.length === 0) return false;
        return selectedMultiHalls.includes(s.Room);
      }
      if (selectedHallDropdown === "ALL") return true;
      return s.Room === selectedHallDropdown;
    })
    .filter((s) => {
      if (!studentSearch.trim()) return true;
      const q = studentSearch.toLowerCase();
      return (
        (s.HallTicket || "").toLowerCase().includes(q) ||
        (s.Name || "").toLowerCase().includes(q) ||
        (s.Branch || "").toLowerCase().includes(q) ||
        (s.Room || "").toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      const roomCmp = (a.Room || "").localeCompare(b.Room || "", undefined, { numeric: true, sensitivity: "base" });
      if (roomCmp !== 0) return roomCmp;
      if ((a.Bench || 0) !== (b.Bench || 0)) return (a.Bench || 0) - (b.Bench || 0);
      return (a.SeatPosition || "").localeCompare(b.SeatPosition || "");
    });

  // Branch count summary for filtered students
  const branchCounts = filteredAllocatedStudents.reduce((acc, s) => {
    const b = s.Branch || "General";
    acc[b] = (acc[b] || 0) + 1;
    return acc;
  }, {});

  const openStudentEditModal = (st) => {
    setEditingStudent(st);
    setStudentEditForm({
      Room: st.Room || "",
      Bench: st.Bench || 1,
      SeatPosition: st.SeatPosition || "Left",
      SeatNumber: st.SeatNumber || `B${st.Bench || 1}-${st.SeatPosition === "Right" ? "R" : "L"}`,
      PaperSet: st.PaperSet || "Set A"
    });
  };

  const handleSaveStudentSeat = async () => {
    if (!editingStudent) return;
    const updatedFields = {
      Room: studentEditForm.Room.trim() || "TBD",
      Bench: Number(studentEditForm.Bench),
      Row: Math.ceil(Number(studentEditForm.Bench) / 5),
      SeatPosition: studentEditForm.SeatPosition,
      SeatNumber: studentEditForm.SeatNumber || `B${studentEditForm.Bench}-${studentEditForm.SeatPosition === "Right" ? "R" : "L"}`,
      PaperSet: studentEditForm.PaperSet
    };

    try {
      if (selectedSource === "active") {
        const res = await fetch(`http://localhost:5000/api/students/student/${editingStudent.HallTicket}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updatedFields)
        });
        if (res.ok) {
          await fetchAllocationData();
          setEditingStudent(null);
        }
      } else {
        const targetRecord = examRecords.find((r) => r.recordId === selectedSource);
        if (!targetRecord) return;
        const updatedStudents = (targetRecord.students || []).map((s) =>
          s.HallTicket === editingStudent.HallTicket ? { ...s, ...updatedFields } : s
        );
        const res = await fetch(`http://localhost:5000/api/students/exam-records/${selectedSource}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ students: updatedStudents })
        });
        if (res.ok) {
          await fetchAllocationData();
          setEditingStudent(null);
        }
      }
    } catch (err) {
      console.error("Failed to update student seat:", err);
    }
  };

  const handleDeleteStudentSeat = async (hallTicket) => {
    if (!window.confirm(`Remove student ${hallTicket} from this hall allocation?`)) return;
    try {
      if (selectedSource === "active") {
        const res = await fetch(`http://localhost:5000/api/students/student/${hallTicket}`, {
          method: "DELETE"
        });
        if (res.ok) await fetchAllocationData();
      } else {
        const targetRecord = examRecords.find((r) => r.recordId === selectedSource);
        if (!targetRecord) return;
        const updatedStudents = (targetRecord.students || []).filter((s) => s.HallTicket !== hallTicket);
        const res = await fetch(`http://localhost:5000/api/students/exam-records/${selectedSource}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ students: updatedStudents })
        });
        if (res.ok) await fetchAllocationData();
      }
    } catch (err) {
      console.error("Failed to remove student:", err);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setNewHall({ ...newHall, [name]: value });
  };

  const handleAddHall = (e) => {
    e.preventDefault();
    if (!newHall.hallNo || !newHall.capacity) return;

    const hallToAdd = {
      id: Date.now(),
      hallNo: newHall.hallNo.trim(),
      capacity: parseInt(newHall.capacity, 10),
    };

    setHalls([...halls, hallToAdd]);
    setNewHall({ hallNo: "", capacity: "" });
  };

  const handleStartEditHall = (hall) => {
    setEditingHallId(hall.id);
    setEditHallForm({ hallNo: hall.hallNo, capacity: String(hall.capacity) });
  };

  const handleSaveEditHall = (id) => {
    if (!editHallForm.hallNo.trim() || !editHallForm.capacity) return;
    setHalls((prev) =>
      prev.map((h) =>
        h.id === id
          ? { ...h, hallNo: editHallForm.hallNo.trim(), capacity: parseInt(editHallForm.capacity, 10) }
          : h
      )
    );
    setEditingHallId(null);
  };

  const handleCancelEditHall = () => {
    setEditingHallId(null);
    setEditHallForm({ hallNo: "", capacity: "" });
  };

  const openParentHallEdit = () => {
    const defaultHall =
      selectionMode === "single" && selectedHallDropdown !== "ALL"
        ? selectedHallDropdown
        : selectionMode === "multiple" && selectedMultiHalls.length > 0
        ? selectedMultiHalls[0]
        : availableAllocatedHalls[0] || "";
    const sampleStudent = allocatedStudents.find((s) => s.Room === defaultHall) || {};
    setParentHallForm({
      targetHall: defaultHall,
      newHallName: defaultHall,
      examShift: sampleStudent.ExamShift || "Morning Session (09:00 AM - 12:00 PM)",
      examCenter: sampleStudent.ExamCenter || "Examination Complex"
    });
    setEditingParentHall(true);
  };

  const handleSaveParentHallEdit = async () => {
    const { targetHall, newHallName, examShift, examCenter } = parentHallForm;
    if (!targetHall || !newHallName.trim()) return;
    const cleanNewHall = newHallName.trim();

    try {
      if (selectedSource === "active") {
        const affected = activeStudents
          .filter((s) => s.Room === targetHall)
          .map((s) => ({
            ...s,
            Room: cleanNewHall,
            ExamShift: examShift,
            ExamCenter: examCenter
          }));
        if (affected.length > 0) {
          const res = await fetch("http://localhost:5000/api/students/bulk-update", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ students: affected })
          });
          if (res.ok) {
            await fetchAllocationData();
          }
        }
      } else {
        const targetRecord = examRecords.find((r) => r.recordId === selectedSource);
        if (!targetRecord) return;
        const updatedStudents = (targetRecord.students || []).map((s) =>
          s.Room === targetHall
            ? { ...s, Room: cleanNewHall, ExamShift: examShift, ExamCenter: examCenter }
            : s
        );
        const res = await fetch(`http://localhost:5000/api/students/exam-records/${selectedSource}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ students: updatedStudents })
        });
        if (res.ok) {
          await fetchAllocationData();
        }
      }

      if (selectedHallDropdown === targetHall) setSelectedHallDropdown(cleanNewHall);
      if (selectedMultiHalls.includes(targetHall)) {
        setSelectedMultiHalls((prev) => prev.map((h) => (h === targetHall ? cleanNewHall : h)));
      }
      setEditingParentHall(false);
    } catch (err) {
      console.error("Failed to update entire hall:", err);
    }
  };

  const handleUnseatEntireHall = async () => {
    const { targetHall } = parentHallForm;
    if (!targetHall) return;
    if (!window.confirm(`Unseat all students currently assigned to "${targetHall}"?`)) return;

    try {
      if (selectedSource === "active") {
        const affected = activeStudents
          .filter((s) => s.Room === targetHall)
          .map((s) => ({ ...s, Room: "TBD", SeatNumber: "TBD", Row: 1, Bench: 1, SeatPosition: "Left" }));
        if (affected.length > 0) {
          const res = await fetch("http://localhost:5000/api/students/bulk-update", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ students: affected })
          });
          if (res.ok) await fetchAllocationData();
        }
      } else {
        const targetRecord = examRecords.find((r) => r.recordId === selectedSource);
        if (!targetRecord) return;
        const updatedStudents = (targetRecord.students || []).map((s) =>
          s.Room === targetHall
            ? { ...s, Room: "TBD", SeatNumber: "TBD", Row: 1, Bench: 1, SeatPosition: "Left" }
            : s
        );
        const res = await fetch(`http://localhost:5000/api/students/exam-records/${selectedSource}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ students: updatedStudents })
        });
        if (res.ok) await fetchAllocationData();
      }
      setSelectedHallDropdown("ALL");
      setEditingParentHall(false);
    } catch (err) {
      console.error("Failed to unseat entire hall:", err);
    }
  };

  const handleDeleteHall = (id) => {
    const updatedHalls = halls.filter((hall) => hall.id !== id);
    setHalls(updatedHalls);
    if (editingHallId === id) {
      setEditingHallId(null);
    }
  };

  return (
    <div className="page-container">
      <div className="page-header no-print">
        <h2>Manage Examination Halls &amp; Student Hall Finder</h2>
        <p>Find students by allocated seating in one or multiple halls, and manage exam rooms.</p>
      </div>

      {/* ── FIND STUDENTS BY ALLOCATED HALL ── */}
      <div className="card hall-finder-card">
        <div className="finder-header-row">
          <h3>
            <FaUsers style={{ color: "#4f46e5" }} />
            <span>Find Students by Allocated Hall</span>
          </h3>
          <div className="no-print" style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn-edit-hall"
              onClick={openParentHallEdit}
              disabled={availableAllocatedHalls.length === 0}
              style={{ padding: "7px 14px", borderRadius: "6px" }}
            >
              <FaEdit /> Edit Entire Hall
            </button>
            <button
              type="button"
              className="btn-mini"
              onClick={() => window.print()}
              disabled={filteredAllocatedStudents.length === 0}
              style={{ display: "inline-flex", alignItems: "center", gap: "6px", padding: "7px 14px" }}
            >
              <FaPrint /> Print Hall List
            </button>
          </div>
        </div>

        <div className="finder-controls-grid no-print">
          {/* Dataset / Exam Record Selector */}
          <div className="finder-control-group">
            <label>Exam Source</label>
            <select
              className="finder-select"
              value={selectedSource}
              onChange={(e) => {
                setSelectedSource(e.target.value);
                setSelectedHallDropdown("ALL");
                setSelectedMultiHalls([]);
                setSelectionMode("single");
              }}
            >
              <option value="active">Active Seating Roster ({activeStudents.filter(s => s.Room && s.Room !== "TBD").length} seated)</option>
              {examRecords.map((rec) => (
                <option key={rec.recordId} value={rec.recordId}>
                  {rec.examName} ({rec.examType}) — {rec.allocatedCount} seated
                </option>
              ))}
            </select>
          </div>

          {/* Hall Selection Dropdown (Single / All / Multiple) */}
          <div className="finder-control-group">
            <label>Select Hall (One or Multiple)</label>
            <select
              className="finder-select"
              value={selectionMode === "multiple" ? "__MULTI__" : selectedHallDropdown}
              onChange={handleHallDropdownChange}
            >
              <option value="ALL">All Allocated Halls ({allocatedStudents.length} students)</option>
              <option value="__MULTI__">Select Multiple Halls...</option>
              {availableAllocatedHalls.map((h) => {
                const count = allocatedStudents.filter((s) => s.Room === h).length;
                return (
                  <option key={h} value={h}>
                    {h} ({count} students)
                  </option>
                );
              })}
            </select>
          </div>

          {/* Search within selected hall(s) */}
          <div className="finder-control-group">
            <label>Search Roll No / Name / Branch</label>
            <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
              <FaSearch style={{ position: "absolute", left: "10px", color: "#94a3b8", fontSize: "0.85rem" }} />
              <input
                type="text"
                className="finder-input"
                style={{ paddingLeft: "32px", width: "100%" }}
                placeholder="e.g. 23K91A6701, CSD..."
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Multi-Hall Selection Panel */}
        {selectionMode === "multiple" && (
          <div className="multi-hall-panel no-print">
            <div className="multi-hall-top">
              <span>Choose Multiple Halls ({selectedMultiHalls.length} selected):</span>
              <div className="multi-hall-actions">
                <button
                  type="button"
                  className="btn-mini"
                  onClick={() => setSelectedMultiHalls([...availableAllocatedHalls])}
                >
                  Select All
                </button>
                <button
                  type="button"
                  className="btn-mini"
                  onClick={() => setSelectedMultiHalls([])}
                >
                  Clear
                </button>
              </div>
            </div>
            {availableAllocatedHalls.length === 0 ? (
              <p style={{ margin: 0, color: "#64748b", fontSize: "0.85rem" }}>No allocated halls available yet.</p>
            ) : (
              <div className="multi-hall-pills">
                {availableAllocatedHalls.map((h) => {
                  const isSelected = selectedMultiHalls.includes(h);
                  const count = allocatedStudents.filter((s) => s.Room === h).length;
                  return (
                    <button
                      type="button"
                      key={h}
                      className={`hall-check-pill ${isSelected ? "selected" : ""}`}
                      onClick={() => toggleMultiHall(h)}
                    >
                      {isSelected ? <FaCheckSquare /> : <FaSquare />}
                      <span>{h} ({count})</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Summary & Branch Breakdown */}
        <div className="finder-summary-bar">
          <div>
            Showing <strong>{filteredAllocatedStudents.length}</strong> allocated student(s)
            {selectionMode === "multiple"
              ? ` across ${selectedMultiHalls.length} selected hall(s)`
              : selectedHallDropdown !== "ALL"
              ? ` in ${selectedHallDropdown}`
              : ` across ${availableAllocatedHalls.length} hall(s)`}
          </div>
          <div className="branch-chips-row">
            {Object.entries(branchCounts).map(([br, cnt]) => (
              <span key={br} className="branch-mini-chip">
                {br}: {cnt}
              </span>
            ))}
          </div>
        </div>

        {/* Allocated Students Table */}
        {filteredAllocatedStudents.length === 0 ? (
          <p className="no-data" style={{ textAlign: "center", padding: "24px", color: "#64748b" }}>
            {allocatedStudents.length === 0
              ? "No students have been allocated to halls yet. Run Seating Allocation from Command Dashboard first."
              : "No students match the selected hall(s) or search filter."}
          </p>
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Allocated Hall</th>
                  <th>Bench &amp; Desk</th>
                  <th>Roll Number</th>
                  <th>Student Name</th>
                  <th>Branch</th>
                  <th>Paper Set</th>
                  <th className="no-print">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredAllocatedStudents.map((st, idx) => (
                  <tr key={`${st.Room}-${st.HallTicket}-${idx}`}>
                    <td>{idx + 1}</td>
                    <td>
                      <span className="hall-badge">
                        <FaBuilding style={{ marginRight: "4px", fontSize: "0.72rem" }} />
                        {st.Room}
                      </span>
                    </td>
                    <td>
                      <span className="seat-badge">
                        Bench {st.Bench || 1} &bull; {st.SeatPosition || "Left"} ({st.SeatNumber || "TBD"})
                      </span>
                    </td>
                    <td><strong>{st.HallTicket}</strong></td>
                    <td>{st.Name}</td>
                    <td>{st.Branch || "General"}</td>
                    <td>{st.PaperSet || "Set A"}</td>
                    <td className="no-print">
                      <div style={{ display: "flex", gap: "6px" }}>
                        <button
                          type="button"
                          className="btn-edit-hall"
                          style={{ padding: "4px 10px", fontSize: "0.78rem" }}
                          onClick={() => openStudentEditModal(st)}
                        >
                          <FaEdit /> Edit
                        </button>
                        <button
                          type="button"
                          className="btn-danger"
                          style={{ padding: "4px 10px", fontSize: "0.78rem" }}
                          onClick={() => handleDeleteStudentSeat(st.HallTicket)}
                        >
                          Delete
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

      {/* ── ADD & MANAGE HALLS ── */}
      <div className="card form-card no-print">
        <h3>Add New Hall</h3>
        <form onSubmit={handleAddHall} className="add-hall-form">
          <div className="form-group">
            <label>Hall Number / Name:</label>
            <input
              type="text"
              name="hallNo"
              value={newHall.hallNo}
              onChange={handleInputChange}
              placeholder="e.g., Block A - 101"
              required
            />
          </div>
          <div className="form-group">
            <label>Seating Capacity:</label>
            <input
              type="number"
              name="capacity"
              value={newHall.capacity}
              onChange={handleInputChange}
              placeholder="e.g., 30"
              required
              min="1"
            />
          </div>
          <button type="submit" className="btn-primary">Add Hall</button>
        </form>
      </div>

      <div className="card list-card no-print">
        <h3>Configured Halls</h3>
        {halls.length === 0 ? (
          <p className="no-data">No halls added yet.</p>
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>S.No</th>
                  <th>Hall Number</th>
                  <th>Capacity</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {halls.map((hall, index) => {
                  const isEditing = editingHallId === hall.id;
                  return (
                    <tr key={hall.id}>
                      <td>{index + 1}</td>
                      <td>
                        {isEditing ? (
                          <input
                            type="text"
                            className="finder-input"
                            style={{ padding: "6px 10px", width: "100%" }}
                            value={editHallForm.hallNo}
                            onChange={(e) => setEditHallForm({ ...editHallForm, hallNo: e.target.value })}
                          />
                        ) : (
                          hall.hallNo
                        )}
                      </td>
                      <td>
                        {isEditing ? (
                          <input
                            type="number"
                            min="1"
                            className="finder-input"
                            style={{ padding: "6px 10px", width: "110px" }}
                            value={editHallForm.capacity}
                            onChange={(e) => setEditHallForm({ ...editHallForm, capacity: e.target.value })}
                          />
                        ) : (
                          `${hall.capacity} seats`
                        )}
                      </td>
                      <td>
                        <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                          {isEditing ? (
                            <>
                              <button
                                type="button"
                                className="btn-edit-save"
                                onClick={() => handleSaveEditHall(hall.id)}
                              >
                                <FaSave /> Save
                              </button>
                              <button
                                type="button"
                                className="btn-mini"
                                onClick={handleCancelEditHall}
                                style={{ padding: "6px 12px", display: "inline-flex", alignItems: "center", gap: "4px" }}
                              >
                                <FaTimes /> Cancel
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                className="btn-edit-hall"
                                onClick={() => handleStartEditHall(hall)}
                              >
                                <FaEdit /> Edit
                              </button>
                              <button
                                type="button"
                                className="btn-danger"
                                onClick={() => handleDeleteHall(hall.id)}
                              >
                                Delete
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Parent-Level Edit Entire Exam Hall Modal */}
      {editingParentHall && (
        <div
          className="no-print"
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.55)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: "16px"
          }}
          onClick={() => setEditingParentHall(false)}
        >
          <div
            style={{
              background: "#fff",
              borderRadius: "12px",
              width: "100%",
              maxWidth: "480px",
              boxShadow: "0 20px 45px rgba(0,0,0,0.2)",
              overflow: "hidden"
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ padding: "14px 18px", borderBottom: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "center", background: "#f8fafc" }}>
              <h3 style={{ margin: 0, fontSize: "1.02rem" }}>Edit Complete Exam Hall</h3>
              <button type="button" onClick={() => setEditingParentHall(false)} style={{ border: "none", background: "none", cursor: "pointer" }}>
                <FaTimes />
              </button>
            </div>
            <div style={{ padding: "18px", display: "flex", flexDirection: "column", gap: "12px" }}>
              <div style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
                <label style={{ fontSize: "0.75rem", fontWeight: 700, color: "#475569" }}>SELECT HALL TO EDIT</label>
                <select
                  className="finder-select"
                  value={parentHallForm.targetHall}
                  onChange={(e) => {
                    const h = e.target.value;
                    const sample = allocatedStudents.find((s) => s.Room === h) || {};
                    setParentHallForm({
                      targetHall: h,
                      newHallName: h,
                      examShift: sample.ExamShift || parentHallForm.examShift,
                      examCenter: sample.ExamCenter || parentHallForm.examCenter
                    });
                  }}
                >
                  {availableAllocatedHalls.map((h) => (
                    <option key={h} value={h}>
                      {h} ({allocatedStudents.filter((s) => s.Room === h).length} students)
                    </option>
                  ))}
                </select>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
                <label style={{ fontSize: "0.75rem", fontWeight: 700, color: "#475569" }}>NEW HALL NAME / ROOM</label>
                <input
                  type="text"
                  className="finder-input"
                  value={parentHallForm.newHallName}
                  onChange={(e) => setParentHallForm({ ...parentHallForm, newHallName: e.target.value })}
                  placeholder="e.g., Block A - 101"
                />
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
                <label style={{ fontSize: "0.75rem", fontWeight: 700, color: "#475569" }}>EXAM SHIFT / TIMING (ALL STUDENTS IN HALL)</label>
                <input
                  type="text"
                  className="finder-input"
                  value={parentHallForm.examShift}
                  onChange={(e) => setParentHallForm({ ...parentHallForm, examShift: e.target.value })}
                />
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
                <label style={{ fontSize: "0.75rem", fontWeight: 700, color: "#475569" }}>EXAM CENTER / VENUE (ALL STUDENTS IN HALL)</label>
                <input
                  type="text"
                  className="finder-input"
                  value={parentHallForm.examCenter}
                  onChange={(e) => setParentHallForm({ ...parentHallForm, examCenter: e.target.value })}
                />
              </div>
            </div>
            <div style={{ padding: "12px 18px", borderTop: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", background: "#f8fafc", flexWrap: "wrap" }}>
              <button
                type="button"
                className="btn-danger"
                style={{ padding: "7px 12px" }}
                onClick={handleUnseatEntireHall}
              >
                Unseat Entire Hall
              </button>
              <div style={{ display: "flex", gap: "8px" }}>
                <button type="button" className="btn-mini" style={{ padding: "7px 14px" }} onClick={() => setEditingParentHall(false)}>
                  Cancel
                </button>
                <button type="button" className="btn-edit-save" style={{ padding: "7px 14px" }} onClick={handleSaveParentHallEdit}>
                  <FaSave /> Save Hall
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Student Seat Modal */}
      {editingStudent && (
        <div
          className="no-print"
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.55)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: "16px"
          }}
          onClick={() => setEditingStudent(null)}
        >
          <div
            style={{
              background: "#fff",
              borderRadius: "12px",
              width: "100%",
              maxWidth: "460px",
              boxShadow: "0 20px 45px rgba(0,0,0,0.2)",
              overflow: "hidden"
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ padding: "14px 18px", borderBottom: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "center", background: "#f8fafc" }}>
              <h3 style={{ margin: 0, fontSize: "1rem" }}>Edit Seat: {editingStudent.HallTicket}</h3>
              <button type="button" onClick={() => setEditingStudent(null)} style={{ border: "none", background: "none", cursor: "pointer" }}>
                <FaTimes />
              </button>
            </div>
            <div style={{ padding: "18px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
              <div style={{ gridColumn: "1 / -1", display: "flex", flexDirection: "column", gap: "5px" }}>
                <label style={{ fontSize: "0.75rem", fontWeight: 700, color: "#475569" }}>ALLOCATED HALL</label>
                <input
                  type="text"
                  className="finder-input"
                  value={studentEditForm.Room}
                  onChange={(e) => setStudentEditForm({ ...studentEditForm, Room: e.target.value })}
                />
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
                <label style={{ fontSize: "0.75rem", fontWeight: 700, color: "#475569" }}>BENCH</label>
                <input
                  type="number"
                  min="1"
                  className="finder-input"
                  value={studentEditForm.Bench}
                  onChange={(e) => {
                    const b = e.target.value;
                    const pos = studentEditForm.SeatPosition === "Right" ? "R" : "L";
                    setStudentEditForm({ ...studentEditForm, Bench: b, SeatNumber: `B${b}-${pos}` });
                  }}
                />
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
                <label style={{ fontSize: "0.75rem", fontWeight: 700, color: "#475569" }}>SEAT POSITION</label>
                <select
                  className="finder-select"
                  value={studentEditForm.SeatPosition}
                  onChange={(e) => {
                    const pos = e.target.value;
                    setStudentEditForm({
                      ...studentEditForm,
                      SeatPosition: pos,
                      SeatNumber: `B${studentEditForm.Bench}-${pos === "Right" ? "R" : "L"}`
                    });
                  }}
                >
                  <option value="Left">Left</option>
                  <option value="Right">Right</option>
                </select>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
                <label style={{ fontSize: "0.75rem", fontWeight: 700, color: "#475569" }}>DESK CODE</label>
                <input
                  type="text"
                  className="finder-input"
                  value={studentEditForm.SeatNumber}
                  onChange={(e) => setStudentEditForm({ ...studentEditForm, SeatNumber: e.target.value })}
                />
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
                <label style={{ fontSize: "0.75rem", fontWeight: 700, color: "#475569" }}>PAPER SET</label>
                <select
                  className="finder-select"
                  value={studentEditForm.PaperSet}
                  onChange={(e) => setStudentEditForm({ ...studentEditForm, PaperSet: e.target.value })}
                >
                  <option value="Set A">Set A</option>
                  <option value="Set B">Set B</option>
                  <option value="Set C">Set C</option>
                  <option value="Set D">Set D</option>
                </select>
              </div>
            </div>
            <div style={{ padding: "12px 18px", borderTop: "1px solid #e2e8f0", display: "flex", justifyContent: "flex-end", gap: "8px", background: "#f8fafc" }}>
              <button type="button" className="btn-mini" style={{ padding: "7px 14px" }} onClick={() => setEditingStudent(null)}>
                Cancel
              </button>
              <button type="button" className="btn-edit-save" style={{ padding: "7px 14px" }} onClick={handleSaveStudentSeat}>
                <FaSave /> Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Halls;
