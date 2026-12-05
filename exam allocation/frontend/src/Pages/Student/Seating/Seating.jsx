import React, { useState, useEffect } from "react";
import "./Seating.css";
import { 
  FaMapMarkerAlt, 
  FaChair, 
  FaDoorOpen, 
  FaInfoCircle, 
  FaChalkboard, 
  FaUserGraduate, 
  FaCheckCircle,
  FaCube,
  FaLayerGroup,
  FaCompass,
  FaClock,
  FaBuilding
} from "react-icons/fa";

const Seating = () => {
  const [seatingDetails, setSeatingDetails] = useState(null);
  const [statusMessage, setStatusMessage] = useState("Checking seating allocations...");
  const [allHallStudents, setAllHallStudents] = useState([]);
  const [viewMode, setViewMode] = useState("3d"); // '3d' or '2d'
  const [tiltAngle, setTiltAngle] = useState(24); // 3D tilt angle in degrees

  useEffect(() => {
    const fetchSeatingData = async () => {
      const userStr = localStorage.getItem("currentUser");
      
      if (!userStr) {
        setStatusMessage("Please log in to view your seating.");
        return;
      }

      const currentUser = JSON.parse(userStr);
      const myHallTicket = currentUser.hallTicket || currentUser.HallTicket || currentUser.username || "23K91A6743";

      try {
        const response = await fetch(`http://localhost:5000/api/students/${myHallTicket}`);
        
        if (response.ok) {
          const mySeat = await response.json();
          setSeatingDetails(mySeat);
          setStatusMessage("");

          if (mySeat.Room && mySeat.Room !== "TBD") {
            try {
              const hallRes = await fetch(`http://localhost:5000/api/students/hall/${mySeat.Room}`);
              if (hallRes.ok) {
                const hallData = await hallRes.json();
                setAllHallStudents(Array.isArray(hallData) ? hallData : []);
              }
            } catch (err) {
              console.log("Hall data note:", err);
            }
          }
        } else if (response.status === 404) {
          setStatusMessage("Your specific seating hasn't been allocated yet. Please check back after admin runs allocation.");
        } else {
          setStatusMessage("Seating allocations could not be retrieved at this time.");
        }
      } catch (error) {
        console.error("Error fetching seating data:", error);
        setStatusMessage("Error connecting to server. Please ensure backend is running.");
      }
    };

    fetchSeatingData();
  }, []);

  const renderClassroom = () => {
    if (!seatingDetails) return null;

    const myHT = (seatingDetails.HallTicket || "").toUpperCase();
    const myBench = Number(seatingDetails.Bench) || 1;
    const myPos = (seatingDetails.SeatPosition || "Left").toLowerCase();
    const mySeatCode = (seatingDetails.SeatNumber || "").toUpperCase();

    // 15 Benches arranged in 3 Rows (Row 1: B1-B5, Row 2: B6-B10, Row 3: B11-B15)
    const roomRows = [
      { rowNum: 1, benches: [1, 2, 3, 4, 5] },
      { rowNum: 2, benches: [6, 7, 8, 9, 10] },
      { rowNum: 3, benches: [11, 12, 13, 14, 15] }
    ];

    const getPaperSetColor = (set) => {
      switch (set) {
        case "Set A": return "#2563eb";
        case "Set B": return "#7c3aed";
        case "Set C": return "#059669";
        case "Set D": return "#d97706";
        default: return "#4f46e5";
      }
    };

    return (
      <div className={`classroom-container ${viewMode === "3d" ? "perspective-3d" : "plan-2d"}`}>
        {/* View Switcher Header */}
        <div className="classroom-view-header">
          <div className="view-title-group">
            <h3>
              {viewMode === "3d" ? <FaCube className="mode-icon cube" /> : <FaLayerGroup className="mode-icon" />}
              {viewMode === "3d" ? "3D Isometric Examination Hall" : "2D Blueprint Seating Plan"}
            </h3>
            <p>Interactive spatial locator for <strong>{seatingDetails.Room || "Main Examination Hall"}</strong> (15 Benches &bull; 30 Desks)</p>
          </div>

          <div className="view-controls">
            <button 
              className={`view-btn ${viewMode === "3d" ? "active" : ""}`}
              onClick={() => setViewMode("3d")}
            >
              <FaCube /> 3D View
            </button>
            <button 
              className={`view-btn ${viewMode === "2d" ? "active" : ""}`}
              onClick={() => setViewMode("2d")}
            >
              <FaLayerGroup /> 2D Plan
            </button>

            {viewMode === "3d" && (
              <div className="tilt-control">
                <FaCompass className="compass-icon" />
                <input 
                  type="range" 
                  min="10" 
                  max="45" 
                  value={tiltAngle} 
                  onChange={(e) => setTiltAngle(Number(e.target.value))}
                  title="Adjust 3D Camera Tilt Angle"
                />
                <span>{tiltAngle}°</span>
              </div>
            )}
          </div>
        </div>

        {/* 3D Isometric Viewport */}
        <div 
          className="classroom-viewport"
          style={viewMode === "3d" ? { transform: `perspective(1100px) rotateX(${tiltAngle}deg)` } : {}}
        >
          {/* Front Stage: 3D Wall & Blackboard */}
          <div className="stage-front">
            <div className="front-board">
              <FaChalkboard style={{ marginRight: "8px" }} />
              <span>BLACKBOARD & INVIGILATOR PODIUM &bull; {seatingDetails.Room || "HALL"}</span>
            </div>
            <div className="entry-archway">
              <FaDoorOpen /> Main Entrance
            </div>
          </div>

          {/* Rows of 3D Benches */}
          <div className="benches-hall">
            {roomRows.map(({ rowNum, benches }) => (
              <div key={rowNum} className="hall-row">
                <div className="row-tag">Row {rowNum}</div>
                <div className="benches-track" style={{ gridTemplateColumns: "repeat(5, 1fr)" }}>
                  {benches.map((benchNum) => {
                    // Check Left Desk
                    const leftStudent = allHallStudents.find(s => 
                      (s.Bench === benchNum && s.SeatPosition?.toLowerCase() === "left") ||
                      s.SeatNumber === `B${benchNum}-L` ||
                      s.SeatNumber === `R${rowNum}-B${((benchNum-1)%5)+1}-L`
                    );

                    // Check Right Desk
                    const rightStudent = allHallStudents.find(s => 
                      (s.Bench === benchNum && s.SeatPosition?.toLowerCase() === "right") ||
                      s.SeatNumber === `B${benchNum}-R` ||
                      s.SeatNumber === `R${rowNum}-B${((benchNum-1)%5)+1}-R`
                    );

                    // Is this MY Left Desk?
                    const isMyLeft = 
                      (leftStudent && leftStudent.HallTicket?.toUpperCase() === myHT) ||
                      mySeatCode === `B${benchNum}-L` ||
                      mySeatCode === `R${rowNum}-B${((benchNum-1)%5)+1}-L` ||
                      (benchNum === myBench && myPos === "left");

                    // Is this MY Right Desk?
                    const isMyRight = 
                      (rightStudent && rightStudent.HallTicket?.toUpperCase() === myHT) ||
                      mySeatCode === `B${benchNum}-R` ||
                      mySeatCode === `R${rowNum}-B${((benchNum-1)%5)+1}-R` ||
                      (benchNum === myBench && myPos === "right");

                    const benchHasMySeat = isMyLeft || isMyRight;

                    return (
                      <div 
                        key={benchNum} 
                        className={`bench-3d-unit ${benchHasMySeat ? "bench-has-my-seat" : ""}`}
                        style={benchHasMySeat ? { outline: "3px solid #2563eb", borderRadius: "10px", boxShadow: "0 0 20px rgba(37, 99, 235, 0.4)" } : {}}
                      >
                        {/* 3D Bench Top Surface */}
                        <div className="bench-surface">
                          <span className="bench-number-badge" style={benchHasMySeat ? { background: "#2563eb", color: "white" } : {}}>
                            B{benchNum}
                          </span>

                          {/* Left Desk */}
                          <div 
                            className={`desk-3d ${isMyLeft ? "my-3d-desk" : leftStudent ? "occupied-3d" : ""}`}
                            style={isMyLeft ? { background: "#dbeafe", borderColor: "#2563eb", borderWidth: "2px" } : {}}
                          >
                            {isMyLeft && (
                              <div className="beacon-container">
                                <div className="beacon-pin">
                                  <FaUserGraduate />
                                </div>
                                <div className="beacon-ring"></div>
                                <span className="beacon-badge">★ YOUR DESK</span>
                              </div>
                            )}
                            <div className="desk-plate">
                              <span className="d-code" style={isMyLeft ? { color: "#1e40af", fontWeight: 800 } : {}}>
                                {leftStudent?.SeatNumber || `B${benchNum}-L`}
                              </span>
                              {isMyLeft ? (
                                <span className="d-branch" style={{ background: "#2563eb", color: "white", fontWeight: 800 }}>
                                  {seatingDetails.PaperSet || "Set A"}
                                </span>
                              ) : leftStudent ? (
                                <span 
                                  className="d-branch" 
                                  style={{ background: getPaperSetColor(leftStudent.PaperSet), color: "white", fontSize: "0.6rem" }}
                                >
                                  {leftStudent.PaperSet || leftStudent.Branch?.slice(0, 4) || "OCC"}
                                </span>
                              ) : (
                                <span className="d-branch" style={{ color: "#94a3b8", background: "#f1f5f9" }}>
                                  VACANT
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Aisle Divider */}
                          <div className="bench-center-divider"></div>

                          {/* Right Desk */}
                          <div 
                            className={`desk-3d ${isMyRight ? "my-3d-desk" : rightStudent ? "occupied-3d" : ""}`}
                            style={isMyRight ? { background: "#dbeafe", borderColor: "#2563eb", borderWidth: "2px" } : {}}
                          >
                            {isMyRight && (
                              <div className="beacon-container">
                                <div className="beacon-pin">
                                  <FaUserGraduate />
                                </div>
                                <div className="beacon-ring"></div>
                                <span className="beacon-badge">★ YOUR DESK</span>
                              </div>
                            )}
                            <div className="desk-plate">
                              <span className="d-code" style={isMyRight ? { color: "#1e40af", fontWeight: 800 } : {}}>
                                {rightStudent?.SeatNumber || `B${benchNum}-R`}
                              </span>
                              {isMyRight ? (
                                <span className="d-branch" style={{ background: "#2563eb", color: "white", fontWeight: 800 }}>
                                  {seatingDetails.PaperSet || "Set B"}
                                </span>
                              ) : rightStudent ? (
                                <span 
                                  className="d-branch" 
                                  style={{ background: getPaperSetColor(rightStudent.PaperSet), color: "white", fontSize: "0.6rem" }}
                                >
                                  {rightStudent.PaperSet || rightStudent.Branch?.slice(0, 4) || "OCC"}
                                </span>
                              ) : (
                                <span className="d-branch" style={{ color: "#94a3b8", background: "#f1f5f9" }}>
                                  VACANT
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* 3D Bench Legs */}
                        <div className="bench-legs">
                          <div className="leg left-leg"></div>
                          <div className="leg right-leg"></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Legend */}
        <div className="classroom-legend">
          <div className="legend-chip">
            <span className="chip-dot my-seat-dot" style={{ background: "#2563eb" }}></span>
            <span><strong>Your Designated Desk</strong></span>
          </div>
          <div className="legend-chip">
            <span className="chip-dot candidate-dot" style={{ background: "#7c3aed" }}></span>
            <span>Allocated Desk (Paper Set)</span>
          </div>
          <div className="legend-chip">
            <span className="chip-dot aisle-dot" style={{ background: "#cbd5e1" }}></span>
            <span>Vacant Desk</span>
          </div>
        </div>
      </div>
    );
  };

  const isAllocated = seatingDetails?.Room && seatingDetails?.Room !== "TBD";
  const examType = seatingDetails?.ExamType || "Regular";

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Examination Seating & 3D Room Locator</h1>
          <p className="page-subtitle">Interactive 3D classroom spatial layout with highlighted desk assignment and paper set verification</p>
        </div>
      </div>

      <div className="seating-content">
        {statusMessage ? (
          <div className="seating-card" style={{ padding: "3rem", textAlign: "center" }}>
            <h3 style={{ color: "#555" }}>{statusMessage}</h3>
          </div>
        ) : (
          <>
            {/* Status Summary Card */}
            <div className="seating-card">
              <div className="seating-card-header">
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                    <FaBuilding style={{ color: "#4f46e5" }} />
                    <span style={{ fontSize: "0.85rem", fontWeight: "700", color: "#64748b" }}>
                      {seatingDetails.CollegeName || "Examination Authority"}
                    </span>
                  </div>
                  <h2 className="exam-target" style={{ margin: "2px 0 6px 0" }}>
                    {seatingDetails.ExamName || seatingDetails.EducationLevel || "Semester End Examinations"}
                  </h2>
                  <p className="exam-timing" style={{ margin: 0 }}>
                    <FaClock style={{ marginRight: "4px" }} />
                    {seatingDetails.ExamShift || "Morning Session (09:00 AM - 12:00 PM)"}
                  </p>
                </div>
                <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
                  <span 
                    style={{
                      background: examType.toLowerCase() === "supply" ? "#ffedd5" : "#dcfce7",
                      color: examType.toLowerCase() === "supply" ? "#c2410c" : "#15803d",
                      border: `1px solid ${examType.toLowerCase() === "supply" ? "#fed7aa" : "#bbf7d0"}`,
                      padding: "4px 10px",
                      borderRadius: "6px",
                      fontWeight: "800",
                      fontSize: "0.8rem",
                      textTransform: "uppercase"
                    }}
                  >
                    {examType === "Supply" ? "SUPPLEMENTARY" : "REGULAR"}
                  </span>

                  {seatingDetails.PaperSet && (
                    <span className="status-badge" style={{ background: "#eff6ff", color: "#1d4ed8", border: "1px solid #bfdbfe", fontWeight: "800" }}>
                      Paper: {seatingDetails.PaperSet}
                    </span>
                  )}

                  {isAllocated ? (
                    <span className="status-badge allocated">
                      <FaCheckCircle style={{ marginRight: "4px" }} /> Confirmed Allocation
                    </span>
                  ) : (
                    <span className="status-badge" style={{ background: "#fff7ed", color: "#c2410c", border: "1px solid #fed7aa" }}>
                      Awaiting Room Allocation
                    </span>
                  )}
                </div>
              </div>

              <div className="location-grid">
                <div className="location-box">
                  <FaMapMarkerAlt className="location-icon" />
                  <div className="location-info">
                    <label>Examination Center & Venue</label>
                    <p>{seatingDetails.ExamCenter || "Campus Main Examination Center"}</p>
                  </div>
                </div>

                <div className="location-box">
                  <FaDoorOpen className="location-icon" />
                  <div className="location-info">
                    <label>Assigned Examination Hall</label>
                    <p style={{ fontWeight: 800, color: "#1e40af" }}>{seatingDetails.Room || "Pending Allocation"}</p>
                  </div>
                </div>
              </div>

              {isAllocated ? (
                <div className="seat-highlight-box">
                  <FaChair className="seat-large-icon" />
                  <div className="seat-exact">
                    <label>Your Confirmed Seating Position</label>
                    <h3>
                      Row {seatingDetails.Row || 1}, Bench {seatingDetails.Bench || 1} &bull; {seatingDetails.SeatPosition || "Left"} Desk
                    </h3>
                    <div className="desk-code-pill">
                      Seat Code: <strong>{seatingDetails.SeatNumber || "B1-L"}</strong> &bull; Paper: <strong>{seatingDetails.PaperSet || "Set A"}</strong>
                    </div>
                  </div>
                </div>
              ) : (
                <div style={{ background: "#fffbeb", border: "1px solid #fef3c7", padding: "16px", borderRadius: "10px", color: "#92400e" }}>
                  <strong>Seating Allocation in Progress:</strong> The examination administrator will publish hall assignments shortly. Please check back.
                </div>
              )}

              <div className="seating-instructions">
                <FaInfoCircle className="info-icon" />
                <p>
                  Candidate <strong>{seatingDetails.Name} ({seatingDetails.HallTicket})</strong> is allocated to <strong>{seatingDetails.Room || "Hall"}</strong>. 
                  In the 3D Classroom View below, your assigned bench and desk are highlighted with a glowing beacon pin so you can easily locate your position upon arrival.
                </p>
              </div>
            </div>

            {/* 3D Classroom Interactive Map */}
            {isAllocated && renderClassroom()}
          </>
        )}
      </div>
    </div>
  );
};

export default Seating;
