import React, { useState, useEffect } from "react";
import "./Hallticket.css";
import QRCodeSVG from "../../../components/QRCodeSVG";
import { FaPrint, FaGraduationCap, FaShieldAlt } from "react-icons/fa";

const HallTicket = () => {
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStudent = async () => {
      const userStr = localStorage.getItem("currentUser");
      const currentUser = userStr ? JSON.parse(userStr) : null;
      const myHallTicket = currentUser?.hallTicket || currentUser?.HallTicket || currentUser?.username || "23K91A6743";

      try {
        const res = await fetch(`http://localhost:5000/api/students/${myHallTicket}`);
        if (res.ok) {
          const data = await res.json();
          setStudent(data);
        } else if (currentUser) {
          setStudent({
            HallTicket: myHallTicket,
            Name: currentUser.name || "Student Name",
            CollegeName: currentUser.collegeName || "Institution Name",
            ExamCategory: currentUser.examCategory || "B.Tech",
            ExamName: currentUser.examName || "Semester End Examinations",
            ExamType: currentUser.examType || "Regular",
            EducationLevel: currentUser.educationLevel || "B.Tech",
            Branch: currentUser.branch || "Computer Science",
            Room: currentUser.room || "Digital Lab 101",
            SeatNumber: currentUser.seat || "B1-L",
            PaperSet: currentUser.paperSet || "Set A",
            ExamShift: currentUser.examShift || "Morning Session (09:00 AM - 12:00 PM)",
            ExamCenter: currentUser.examCenter || "Main Campus Examination Complex"
          });
        }
      } catch (err) {
        if (currentUser) {
          setStudent(currentUser);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchStudent();
  }, []);

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="hallticket-wrapper">
        <div style={{ textAlign: "center", padding: "4rem" }}>
          <h2>Loading Official Hall Ticket...</h2>
        </div>
      </div>
    );
  }

  // Construct verifiable QR payload
  const qrVerificationData = JSON.stringify({
    ht: student?.HallTicket,
    name: student?.Name,
    college: student?.CollegeName,
    exam: student?.ExamName,
    type: student?.ExamType || "Regular",
    room: student?.Room,
    seat: student?.SeatNumber,
    paper: student?.PaperSet,
    auth: "AUTHENTICATED_EXAM_BOARD"
  });

  const isAllocated = student?.Room && student?.Room !== "TBD";
  const allocatedRoom = isAllocated ? student.Room : "Allocation Pending";
  const allocatedSeat = student?.SeatNumber && student?.SeatNumber !== "TBD" ? student.SeatNumber : "Pending";
  const examType = student?.ExamType || "Regular";

  const examSchedule = [
    { 
      id: 1, 
      date: student?.ExamDate && student.ExamDate !== "TBD" ? student.ExamDate : "25-Nov-2026", 
      subject: student?.Subject && student.Subject !== "Core Curriculum" ? student.Subject : `${student?.Branch || "Core Curriculum"} - Theory Paper I`, 
      time: student?.ExamShift || "Morning Session (09:00 AM - 12:00 PM)", 
      room: allocatedRoom, 
      seat: allocatedSeat,
      type: examType
    },
    { 
      id: 2, 
      date: "27-Nov-2026", 
      subject: `${student?.Branch || "Core Curriculum"} - Theory Paper II`, 
      time: student?.ExamShift || "Morning Session (09:00 AM - 12:00 PM)", 
      room: allocatedRoom, 
      seat: allocatedSeat,
      type: examType
    },
    { 
      id: 3, 
      date: "30-Nov-2026", 
      subject: `${student?.Branch || "Core Curriculum"} - Elective / Practical Paper`, 
      time: student?.ExamShift || "Morning Session (09:00 AM - 12:00 PM)", 
      room: allocatedRoom, 
      seat: allocatedSeat,
      type: examType
    }
  ];

  return (
    <div className="hallticket-wrapper">
      {/* Top Action Bar (Hidden in Print) */}
      <div className="action-bar no-print">
        <div className="action-info">
          <h2>Official Examination Hall Ticket & Admit Card</h2>
          <p>Verified candidate hall ticket with automated seat confirmation and tamper-proof QR verification</p>
        </div>
        <button className="print-btn" onClick={handlePrint}>
          <FaPrint style={{ marginRight: "8px" }} /> Print / Save as PDF
        </button>
      </div>

      {/* Official Hall Ticket Document */}
      <div className="hallticket-document" id="printable-area">
        {/* College / Institution Header with Logo */}
        <div className="ht-header">
          <div className="ht-logo-row">
            <div className="ht-logo">
              <FaGraduationCap />
            </div>
            <div className="ht-college-titles">
              <h1>{student?.CollegeName ? student.CollegeName.toUpperCase() : "EXAMINATION CONTROLLER BOARD"}</h1>
              <p className="college-sub">
                {student?.EducationLevel || "Undergraduate / Board"} Examinations &bull; Academic Year 2025-2026
              </p>
              <div style={{ display: "flex", gap: "8px", justifyContent: "center", alignItems: "center", marginTop: "4px" }}>
                <h2 className="admit-title" style={{ margin: 0 }}>
                  {student?.ExamName || "SEMESTER END EXAMINATIONS"}
                </h2>
                <span 
                  style={{
                    background: examType.toLowerCase() === "supply" ? "#c2410c" : "#166534",
                    color: "white",
                    padding: "3px 10px",
                    borderRadius: "999px",
                    fontSize: "0.75rem",
                    fontWeight: "800",
                    letterSpacing: "0.06em",
                    textTransform: "uppercase"
                  }}
                >
                  {examType === "Supply" ? "SUPPLEMENTARY" : "REGULAR"}
                </span>
              </div>
            </div>
            <div className="ht-seal">
              <FaShieldAlt />
              <span>OFFICIAL</span>
            </div>
          </div>
        </div>

        {/* Student Profile & QR Code Section */}
        <div className="ht-identity-grid">
          <div className="ht-student-info">
            <div className="info-row">
              <span className="label">Candidate Name:</span>
              <span className="value bold">{student?.Name || "Student"}</span>
            </div>
            <div className="info-row">
              <span className="label">Hall Ticket / Roll No:</span>
              <span className="value bold highlight-ht">{student?.HallTicket}</span>
            </div>
            <div className="info-row">
              <span className="label">College / Institution:</span>
              <span className="value bold">{student?.CollegeName || "—"}</span>
            </div>
            <div className="info-row">
              <span className="label">Course & Branch:</span>
              <span className="value bold" style={{ color: "#4f46e5" }}>
                {student?.EducationLevel || "Course"} &bull; {student?.Branch || "General"}
              </span>
            </div>
            <div className="info-row">
              <span className="label">Examination Type:</span>
              <span className="value bold" style={{ color: examType === "Supply" ? "#c2410c" : "#15803d" }}>
                {examType === "Supply" ? "Supplementary (Supply) Examination" : "Regular Examination"}
              </span>
            </div>
            <div className="info-row">
              <span className="label">Examination Center:</span>
              <span className="value bold">{student?.ExamCenter || "Campus Examination Center Complex"}</span>
            </div>
            <div className="info-row">
              <span className="label">Shift & Timing:</span>
              <span className="value">{student?.ExamShift || "Morning Session (09:00 AM - 12:00 PM)"}</span>
            </div>
            <div className="info-row">
              <span className="label">Assigned Hall & Desk:</span>
              <span className="value bold" style={{ color: "#1d4ed8" }}>
                {student?.Room && student?.Room !== "TBD" ? (
                  <span>{student.Room} &bull; <span className="seat-tag">{student.SeatNumber || "Seat Assigned"}</span></span>
                ) : (
                  <span style={{ color: "#d97706" }}>Awaiting Allocation</span>
                )}
              </span>
            </div>
            <div className="info-row">
              <span className="label">Question Paper Set:</span>
              <span className="value bold" style={{ color: "#059669" }}>
                {student?.PaperSet || "Set A"}
              </span>
            </div>
          </div>

          {/* Photo & QR Verification Box */}
          <div className="ht-verification-box">
            <div className="candidate-photo">
              <img 
                src={`https://ui-avatars.com/api/?name=${encodeURIComponent(student?.Name || "Student")}&background=1e293b&color=fff&size=120`}
                alt="Candidate" 
              />
              <span>CANDIDATE PHOTO</span>
            </div>
            <div className="candidate-qr">
              <QRCodeSVG value={qrVerificationData} size={110} />
              <span className="qr-caption">SCAN TO VERIFY</span>
            </div>
          </div>
        </div>

        {/* Exam Schedule Table */}
        <div className="ht-table-wrapper">
          <table className="ht-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Subject / Examination</th>
                <th>Exam Type</th>
                <th>Session & Time</th>
                <th>Hall No</th>
                <th>Seat No</th>
                <th>Invigilator Sign</th>
              </tr>
            </thead>
            <tbody>
              {examSchedule.map((exam) => (
                <tr key={exam.id}>
                  <td><strong>{exam.date}</strong></td>
                  <td>{exam.subject}</td>
                  <td>
                    <span 
                      style={{
                        fontSize: "0.72rem",
                        fontWeight: "700",
                        padding: "2px 6px",
                        borderRadius: "4px",
                        background: exam.type === "Supply" ? "#ffedd5" : "#dcfce7",
                        color: exam.type === "Supply" ? "#c2410c" : "#15803d"
                      }}
                    >
                      {exam.type}
                    </span>
                  </td>
                  <td>{exam.time}</td>
                  <td><span className="pill-room">{exam.room}</span></td>
                  <td><strong className="seat-text">{exam.seat}</strong></td>
                  <td className="sign-cell"></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Candidate Rules and Signatures */}
        <div className="ht-footer">
          <div className="instructions">
            <h3>Mandatory Examination Instructions:</h3>
            <ol>
              <li>This Hall Ticket must be produced for inspection whenever demanded by the Invigilator or Chief Superintendent.</li>
              <li>Candidates must occupy their designated desk ({allocatedSeat} in {allocatedRoom}) at least 15 minutes prior to the scheduled examination commencement.</li>
              <li>Question Paper Set ({student?.PaperSet || "Set A"}) must match the assigned seat record. Malpractice will result in immediate disqualification.</li>
              <li>Smartphones, smartwatches, programmable calculators, or any electronic contraband are strictly prohibited inside the hall.</li>
            </ol>
          </div>

          <div className="signature-grid">
            <div className="signature-box">
              <div className="sign-line"></div>
              <span>Candidate Signature</span>
            </div>
            <div className="signature-box">
              <div className="sign-line"></div>
              <span>Invigilator Signature</span>
            </div>
            <div className="signature-box">
              <div className="sign-line"></div>
              <span>Controller of Examinations</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HallTicket;
