const mongoose = require("mongoose");

const examRecordSchema = new mongoose.Schema(
  {
    recordId: {
      type: String,
      required: true,
      unique: true
    },
    examName: {
      type: String,
      required: true
    },
    examType: {
      type: String,
      default: "Regular"
    },
    collegeName: {
      type: String,
      default: "Apex Institute of Technology"
    },
    educationLevel: {
      type: String,
      default: "B.Tech"
    },
    yearOfStudy: {
      type: String,
      default: ""
    },
    branch: {
      type: String,
      default: ""
    },
    examCenter: {
      type: String,
      default: "Examination Complex"
    },
    examShift: {
      type: String,
      default: "Morning Session (09:00 AM - 12:00 PM)"
    },
    totalCandidates: {
      type: Number,
      default: 0
    },
    allocatedCount: {
      type: Number,
      default: 0
    },
    roomsUsed: {
      type: [String],
      default: []
    },
    students: {
      type: Array,
      default: []
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("ExamRecord", examRecordSchema);
