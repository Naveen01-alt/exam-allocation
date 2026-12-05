const mongoose = require("mongoose");

const studentSchema = new mongoose.Schema({
  HallTicket: {
    type: String,
    required: true,
    unique: true // Hall Ticket / Roll Number / Application Number
  },
  Name: {
    type: String,
    default: "N/A"
  },
  CollegeName: {
    type: String,
    default: "Apex Institute of Technology" // College / Institution Name
  },
  ExamCategory: {
    type: String,
    enum: [
      "EAMCET (Engineering)",
      "EAMCET (Agriculture/Medical)",
      "JEE Main",
      "JEE Advanced",
      "NEET-UG",
      "GATE",
      "B.Tech",
      "Degree",
      "Intermediate",
      "SSC"
    ],
    default: "EAMCET (Engineering)"
  },
  ExamName: {
    type: String,
    default: "TS/AP EAMCET Entrance Examination"
  },
  ExamType: {
    type: String, // 'Regular' or 'Supply' (Supplementary)
    default: "Regular"
  },
  EducationLevel: {
    type: String,
    default: "Intermediate"
  },
  YearOfStudy: {
    type: String,
    default: "2nd Year"
  },
  Branch: {
    type: String,
    default: "MPC"
  },
  Email: {
    type: String,
    default: ""
  },
  Phone: {
    type: String,
    default: ""
  },
  Password: {
    type: String,
    default: "student123"
  },
  ExamCenter: {
    type: String,
    default: "Apex University Main Examination Center - Block A"
  },
  ExamShift: {
    type: String,
    default: "Morning Session (09:00 AM - 12:00 PM)"
  },
  PaperSet: {
    type: String, // 'Set A', 'Set B', 'Set C', 'Set D' for competitive exams
    default: "Set A"
  },
  Room: {
    type: String,
    default: "TBD"
  },
  Row: {
    type: Number,
    default: 1
  },
  Bench: {
    type: Number,
    default: 1
  },
  SeatPosition: {
    type: String, // 'Left' or 'Right'
    default: "Left"
  },
  SeatNumber: {
    type: String, // e.g., 'R1-B1-L'
    default: "TBD"
  },
  Subject: {
    type: String,
    default: "Physics, Chemistry & Mathematics"
  },
  ExamDate: {
    type: String,
    default: "15-May-2026"
  },
  ExamTime: {
    type: String,
    default: "09:00 AM - 12:00 PM"
  },
  Attendance: {
    type: String,
    enum: ["Not Marked", "Present", "Absent", "Malpractice"],
    default: "Not Marked"
  },
  BookletNo: {
    type: String,
    default: ""
  },
  NotificationStatus: {
    type: String,
    default: "Registered"
  },
  LastNotifiedAt: {
    type: Date
  }
}, { 
  timestamps: true
});

module.exports = mongoose.model("Student", studentSchema);
