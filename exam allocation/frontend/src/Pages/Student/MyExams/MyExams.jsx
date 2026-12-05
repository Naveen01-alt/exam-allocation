import React, { useState, useEffect } from "react";
import "./MyExams.css";
import { FaCalendarAlt, FaClock, FaMapMarkerAlt, FaChair, FaFileAlt, FaCheckCircle } from "react-icons/fa";

const MyExams = () => {
  const [student, setStudent] = useState(null);

  useEffect(() => {
    const fetchExamDetails = async () => {
      const userStr = localStorage.getItem("currentUser");
      const currentUser = userStr ? JSON.parse(userStr) : null;
      const myHallTicket = currentUser?.hallTicket || currentUser?.username || "21BD1A0501";

      try {
        const res = await fetch(`http://localhost:5000/api/students/${myHallTicket}`);
        if (res.ok) {
          const data = await res.json();
          setStudent(data);
        }
      } catch (err) {
        console.log("Exam schedule fetch error:", err);
      }
    };

    fetchExamDetails();
  }, []);

  const allocatedRoom = student?.Room && student?.Room !== "TBD" ? student.Room : "LH-101";
  const allocatedSeat = student?.SeatNumber && student?.SeatNumber !== "TBD" ? student.SeatNumber : "R1-B1-L";

  const examSchedule = [
    {
      id: 1,
      subject: student?.Subject || "Web Technologies & Systems",
      code: "CS401",
      date: student?.ExamDate || "25-Nov-2026",
      time: student?.ExamTime || "10:00 AM - 01:00 PM",
      venue: `${allocatedRoom}, Science Block`,
      seat: allocatedSeat,
      status: "allocated"
    },
    {
      id: 2,
      subject: "Distributed Database Systems",
      code: "CS402",
      date: "27-Nov-2026",
      time: "10:00 AM - 01:00 PM",
      venue: `${allocatedRoom}, Science Block`,
      seat: allocatedSeat,
      status: "allocated"
    },
    {
      id: 3,
      subject: "Artificial Intelligence & Robotics",
      code: "CS403",
      date: "30-Nov-2026",
      time: "10:00 AM - 01:00 PM",
      venue: `${allocatedRoom}, Science Block`,
      seat: allocatedSeat,
      status: "allocated"
    }
  ];

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">My Exams</h1>
          <p className="page-subtitle">View your verified exam schedule, assigned venues, and confirmed desk allocations</p>
        </div>
      </div>

      <div className="exams-grid">
        {examSchedule.map((exam) => (
          <div className="exam-card" key={exam.id}>
            <div className="exam-card-header">
              <div className="exam-title-group">
                <FaFileAlt className="exam-icon-main" />
                <div>
                  <h2 className="exam-subject">{exam.subject}</h2>
                  <span className="exam-code">{exam.code}</span>
                </div>
              </div>
              <span className="status-badge upcoming">
                <FaCheckCircle style={{ marginRight: "4px" }} /> Confirmed
              </span>
            </div>

            <div className="exam-card-body">
              <div className="info-item">
                <FaCalendarAlt className="info-icon" />
                <span>{exam.date}</span>
              </div>
              <div className="info-item">
                <FaClock className="info-icon" />
                <span>{exam.time}</span>
              </div>
              <div className="info-item">
                <FaMapMarkerAlt className="info-icon" />
                <span>{exam.venue}</span>
              </div>
            </div>

            <div className="exam-card-footer">
              <div className="seat-badge">
                <FaChair className="seat-icon" />
                <span>Desk: <strong>{exam.seat}</strong></span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default MyExams;
