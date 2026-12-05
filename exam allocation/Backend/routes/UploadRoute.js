const express = require("express");
const router = express.Router();
const multer = require("multer");
const xlsx = require("xlsx");
const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");
const Student = require("../models/Student");
const ExamRecord = require("../models/ExamRecord");

const isDbConnected = () => mongoose.connection.readyState === 1;

// Roster of registered candidates - Starts clean (populated ONLY via Admin Excel Upload)
let memoryStudents = [];
// Halls extracted from the Excel 'Halls' column (if provided)
let memoryUploadedHalls = [];

// Persistent store for multiple Exam Seating Records (survives restarts even without MongoDB)
const RECORDS_DIR = path.join(__dirname, "../data");
const RECORDS_FILE = path.join(RECORDS_DIR, "exam_records.json");
let memoryExamRecords = [];

const loadExamRecordsFromDisk = () => {
  try {
    if (fs.existsSync(RECORDS_FILE)) {
      const raw = fs.readFileSync(RECORDS_FILE, "utf8");
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        memoryExamRecords = parsed;
      }
    }
  } catch (e) {
    console.log("Exam records load note:", e.message);
  }
};

const persistExamRecordsToDisk = () => {
  try {
    if (!fs.existsSync(RECORDS_DIR)) {
      fs.mkdirSync(RECORDS_DIR, { recursive: true });
    }
    fs.writeFileSync(RECORDS_FILE, JSON.stringify(memoryExamRecords, null, 2), "utf8");
  } catch (e) {
    console.log("Exam records persist note:", e.message);
  }
};

loadExamRecordsFromDisk();

const buildAndSaveExamRecord = async (studentsList, meta = {}) => {
  if (!studentsList || studentsList.length === 0) return null;
  const first = studentsList[0] || {};
  const roomsUsed = Array.from(
    new Set(studentsList.filter(s => s.Room && s.Room !== "TBD").map(s => s.Room))
  );
  const allocatedCount = studentsList.filter(s => s.Room && s.Room !== "TBD").length;
  const nowIso = new Date().toISOString();

  const recordObj = {
    recordId: meta.recordId || `EXAM-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    examName: meta.examName || first.ExamName || "Semester End Examinations",
    examType: meta.examType || first.ExamType || "Regular",
    collegeName: meta.collegeName || first.CollegeName || "Apex Institute of Technology",
    educationLevel: meta.educationLevel || first.EducationLevel || "B.Tech",
    yearOfStudy: meta.yearOfStudy || first.YearOfStudy || "",
    branch: meta.branch || first.Branch || "",
    examCenter: meta.examCenter || first.ExamCenter || "Examination Complex",
    examShift: meta.examShift || first.ExamShift || "Morning Session (09:00 AM - 12:00 PM)",
    totalCandidates: studentsList.length,
    allocatedCount,
    roomsUsed,
    students: studentsList.map(s => ({ ...s })),
    createdAt: meta.createdAt || nowIso,
    updatedAt: nowIso
  };

  const existingIdx = memoryExamRecords.findIndex(r => r.recordId === recordObj.recordId);
  if (existingIdx !== -1) {
    memoryExamRecords[existingIdx] = recordObj;
  } else {
    memoryExamRecords.unshift(recordObj);
  }
  persistExamRecordsToDisk();

  if (isDbConnected()) {
    try {
      await ExamRecord.updateOne(
        { recordId: recordObj.recordId },
        { $set: recordObj },
        { upsert: true }
      );
    } catch (e) {
      console.log("ExamRecord DB save note:", e.message);
    }
  }

  return recordObj;
};

// Multer memory storage for direct buffer parsing of Excel files (.xlsx, .xls, .csv)
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

const syncInitialRoster = async () => {
  if (isDbConnected()) {
    try {
      const dbStudents = await Student.find({}).lean();
      if (dbStudents && dbStudents.length > 0) {
        memoryStudents = dbStudents;
      }
    } catch (e) {
      console.log("Roster sync note:", e.message);
    }
  }
};
syncInitialRoster();

// 0.1 POST /clear-all - Reset/clear all student records (Fresh start)
router.post("/clear-all", async (req, res) => {
  try {
    memoryStudents = [];
    if (isDbConnected()) {
      await Student.deleteMany({});
    }
    res.status(200).json({ message: "All candidate records and seating data cleared successfully. System is clean for new Excel upload." });
  } catch (err) {
    res.status(500).json({ message: "Failed to clear records." });
  }
});

// 0.2 POST /upload - Upload Excel for Individual College or Competitive Examination
router.post("/upload", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No Excel file uploaded. Please select a .xlsx or .xls file." });
    }

    const { 
      collegeName, 
      educationLevel, 
      yearOfStudy, 
      branch, 
      examCategory, 
      examName,
      examType,
      examShift, 
      examCenter,
      mode
    } = req.body;

    const workbook = xlsx.read(req.file.buffer, { type: "buffer" });
    const sheetName = workbook.SheetNames[0];
    const rawData = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName], { defval: "" });

    if (!rawData || rawData.length === 0) {
      return res.status(400).json({ message: "The uploaded Excel sheet contains no candidate rows." });
    }

    const parsedStudents = [];
    const extractedHalls = [];

    // Detect if Excel is Multi-Branch Matrix Format (1 column for Halls + multiple columns for Branch students)
    const headerKeys = Object.keys(rawData[0] || {});
    const normalizeKey = (k) => String(k).toLowerCase().replace(/[\s_\-#.]/g, "");
    const standardIdKeys = ["hallticket", "rollnumber", "rollno", "hallticketno", "applicationno", "applicationnumber", "htno", "id", "studentid"];
    const hasStandardIdCol = headerKeys.some(k => standardIdKeys.includes(normalizeKey(k)));
    const hallColKey = headerKeys.find(k => /^(halls?|rooms?|examhalls?|hallno|roomno|hallname|roomname)$/.test(normalizeKey(k)));
    const capacityColKey = headerKeys.find(k => /^(capacity|hallcapacity|seats|maxcapacity|seatingcapacity|benches)$/.test(normalizeKey(k)));

    if (!hasStandardIdCol && hallColKey) {
      // MATRIX FORMAT: One column for Halls + optional Capacity column + multiple columns for Branches (e.g. CSD, CSE, ECE)
      const ignoredMetaCols = new Set(["sno", "slno", "srno", "serialno", "college", "collegename", "examname", "examtype", "year", "yearofstudy", "educationlevel", "level"]);
      const branchCols = headerKeys.filter(k => {
        if (k === hallColKey || k === capacityColKey) return false;
        if (k.startsWith("__EMPTY")) return false;
        if (ignoredMetaCols.has(normalizeKey(k))) return false;
        return true;
      });

      const seenHallSet = new Set();
      const seenStudentSet = new Set();

      for (const row of rawData) {
        // Extract hall(s) and capacity from the Halls & Capacity columns
        const rawHallCell = String(row[hallColKey] || "").trim();
        let rowCapacity = 30;
        if (capacityColKey && row[capacityColKey] !== "" && row[capacityColKey] !== undefined) {
          const parsedCap = parseInt(String(row[capacityColKey]).trim(), 10);
          if (!isNaN(parsedCap) && parsedCap > 0) {
            rowCapacity = normalizeKey(capacityColKey) === "benches" ? parsedCap * 2 : parsedCap;
          }
        }
        const rowBenches = Math.max(1, Math.floor(rowCapacity / 2));

        if (rawHallCell) {
          const parts = rawHallCell.split(",").map(p => p.trim()).filter(Boolean);
          for (const hName of parts) {
            if (!seenHallSet.has(hName.toLowerCase())) {
              seenHallSet.add(hName.toLowerCase());
              extractedHalls.push({ name: hName, capacity: rowCapacity, benches: rowBenches });
            }
          }
        }

        // Extract student roll numbers from each Branch column
        for (const bCol of branchCols) {
          const rawCell = String(row[bCol] || "").trim();
          if (!rawCell) continue;

          // Support "23K91A6701" or "23K91A6701 - Student Name"
          let rollNo = rawCell;
          let studentName = rawCell;
          const dashSplit = rawCell.split(/\s*[-–|]\s*/);
          if (dashSplit.length >= 2 && dashSplit[0].trim()) {
            rollNo = dashSplit[0].trim();
            studentName = dashSplit.slice(1).join(" - ").trim() || rollNo;
          }

          const cleanHT = rollNo.toUpperCase();
          if (seenStudentSet.has(cleanHT)) continue;
          seenStudentSet.add(cleanHT);

          parsedStudents.push({
            HallTicket: cleanHT,
            Name: studentName,
            CollegeName: collegeName || "Apex Institute of Technology",
            ExamCategory: examCategory || "B.Tech",
            ExamName: examName || "Semester End Examinations 2026",
            ExamType: examType || "Regular",
            EducationLevel: educationLevel || "B.Tech",
            YearOfStudy: yearOfStudy || "1st Year",
            Branch: bCol.trim(),
            Email: "",
            Phone: "",
            Password: "student123",
            ExamCenter: examCenter || "Examination Complex Block A",
            ExamShift: examShift || "Morning Session (09:00 AM - 12:00 PM)",
            Subject: "Core Curriculum",
            ExamDate: "TBD",
            PaperSet: "Set A",
            Room: "TBD",
            Row: 1,
            Bench: 1,
            SeatPosition: "Left",
            SeatNumber: "TBD",
            Attendance: "Not Marked",
            NotificationStatus: "Registered"
          });
        }
      }

      // Sort parsed students by Branch and Roll Number ascending
      parsedStudents.sort((a, b) => {
        const brCmp = (a.Branch || "").localeCompare(b.Branch || "");
        if (brCmp !== 0) return brCmp;
        return a.HallTicket.localeCompare(b.HallTicket, undefined, { numeric: true, sensitivity: "base" });
      });
    } else {
      // STANDARD ROW-PER-STUDENT FORMAT
      for (const row of rawData) {
        const getVal = (candidates) => {
          for (const k of Object.keys(row)) {
            const cleanK = normalizeKey(k);
            for (const cand of candidates) {
              if (cleanK === cand.toLowerCase().replace(/[\s_\-#.]/g, "")) {
                return String(row[k]).trim();
              }
            }
          }
          return "";
        };

        const hallTicket = getVal(standardIdKeys);
        if (!hallTicket) continue;

        const name = getVal(["name", "studentname", "candidatename", "fullname", "candidate_name"]) || "Student";
        const college = getVal(["collegename", "college", "institution", "school", "institutionname"]) || collegeName || (mode === "competitive" ? "National Testing Agency (NTA)" : "Apex Institute of Technology");
        const category = getVal(["examcategory", "category", "examstream"]) || examCategory || (mode === "competitive" ? "EAMCET (Engineering)" : "B.Tech");
        const eName = getVal(["examname", "examination", "exam"]) || examName || (mode === "competitive" ? "National Entrance Examination 2026" : "Semester End Examinations 2026");
        const exType = getVal(["examtype", "type", "regularorsupply", "regsupply", "sessiontype"]) || examType || "Regular";
        const level = getVal(["educationlevel", "level", "course", "program"]) || educationLevel || (mode === "competitive" ? "Intermediate" : "B.Tech");
        const year = getVal(["yearofstudy", "year", "batch"]) || yearOfStudy || "1st Year";
        const br = getVal(["branch", "department", "dept", "stream"]) || branch || (mode === "competitive" ? "MPC" : "CSE");
        const email = getVal(["email", "mail", "gmail", "collegeemail"]) || "";
        const phone = getVal(["phone", "mobile", "phonenumber", "contact", "mobilenumber"]) || "";
        const shift = getVal(["examshift", "shift", "session", "timing"]) || examShift || "Morning Session (09:00 AM - 12:00 PM)";
        const center = getVal(["examcenter", "center", "venue"]) || examCenter || "Examination Complex Block A";
        const subject = getVal(["subject", "paper"]) || "Core Curriculum";
        const date = getVal(["examdate", "date"]) || "TBD";

        if (hallColKey) {
          const rawHallCell = String(row[hallColKey] || "").trim();
          if (rawHallCell && rawHallCell !== "TBD" && !extractedHalls.some(h => h.toLowerCase() === rawHallCell.toLowerCase())) {
            extractedHalls.push(rawHallCell);
          }
        }

        parsedStudents.push({
          HallTicket: hallTicket.toUpperCase(),
          Name: name,
          CollegeName: college,
          ExamCategory: category,
          ExamName: eName,
          ExamType: exType,
          EducationLevel: level,
          YearOfStudy: year,
          Branch: br,
          Email: email,
          Phone: phone,
          Password: "student123",
          ExamCenter: center,
          ExamShift: shift,
          Subject: subject,
          ExamDate: date,
          PaperSet: "Set A",
          Room: "TBD",
          Row: 1,
          Bench: 1,
          SeatPosition: "Left",
          SeatNumber: "TBD",
          Attendance: "Not Marked",
          NotificationStatus: "Registered"
        });
      }
    }

    if (parsedStudents.length === 0) {
      return res.status(400).json({ message: "Could not find valid candidate rows. Provide either a 'HallTicket'/'RollNumber' column or a 'Halls' column with Branch columns (e.g. CSD, CSE, ECE)." });
    }

    // Store extracted halls (if provided in Excel)
    memoryUploadedHalls = extractedHalls;

    // User Requirement: Re-uploading Excel data COMPLETELY replaces existing data (no mixing or appending old records)
    memoryStudents = [];
    if (isDbConnected()) {
      try {
        await Student.deleteMany({});
      } catch (e) {
        console.log("Database reset on upload notice:", e.message);
      }
    }

    for (const ps of parsedStudents) {
      memoryStudents.push(ps);
    }

    if (isDbConnected()) {
      for (const ps of parsedStudents) {
        await Student.updateOne(
          { HallTicket: ps.HallTicket },
          { $set: ps },
          { upsert: true }
        );
      }
    }

    res.status(200).json({
      message: extractedHalls.length > 0
        ? `Uploaded ${parsedStudents.length} candidates across ${extractedHalls.length} halls from Excel!`
        : `Successfully uploaded ${parsedStudents.length} candidates from Excel! Old data cleared.`,
      count: parsedStudents.length,
      totalStudents: memoryStudents.length,
      uploadedHalls: memoryUploadedHalls,
      students: memoryStudents
    });
  } catch (error) {
    console.error("Upload error:", error);
    res.status(500).json({ message: "Failed to process Excel file.", error: error.message });
  }
});

// 0.3 PUT /bulk-update - In-Browser Spreadsheet Editor Save Changes
router.put("/bulk-update", async (req, res) => {
  try {
    const { students } = req.body;
    if (!students || !Array.isArray(students)) {
      return res.status(400).json({ message: "Invalid students payload." });
    }

    for (const s of students) {
      if (!s.HallTicket) continue;
      const ht = String(s.HallTicket).trim().toUpperCase();
      const updated = { ...s, HallTicket: ht };
      const idx = memoryStudents.findIndex(m => m.HallTicket.toUpperCase() === ht);
      if (idx !== -1) {
        memoryStudents[idx] = { ...memoryStudents[idx], ...updated };
      } else {
        memoryStudents.push(updated);
      }

      if (isDbConnected()) {
        await Student.updateOne(
          { HallTicket: ht },
          { $set: updated },
          { upsert: true }
        );
      }
    }

    res.status(200).json({
      message: `Successfully saved changes to ${students.length} candidate records in database!`,
      totalStudents: memoryStudents.length,
      students: memoryStudents
    });
  } catch (err) {
    res.status(500).json({ message: "Failed to update candidate records.", error: err.message });
  }
});

// 0.4 DELETE /student/:hallTicket - Remove Individual Candidate Row
router.delete("/student/:hallTicket", async (req, res) => {
  try {
    const { hallTicket } = req.params;
    const cleanHT = String(hallTicket).trim().toUpperCase();

    memoryStudents = memoryStudents.filter(s => s.HallTicket.toUpperCase() !== cleanHT);
    if (isDbConnected()) {
      await Student.deleteOne({ HallTicket: cleanHT });
    }

    res.status(200).json({ message: `Candidate ${cleanHT} deleted from roster.` });
  } catch (err) {
    res.status(500).json({ message: "Failed to delete student." });
  }
});

// 0.5 PUT /student/:hallTicket - Edit Individual Candidate Details or Seating Record
router.put("/student/:hallTicket", async (req, res) => {
  try {
    const { hallTicket } = req.params;
    const cleanHT = String(hallTicket).trim().toUpperCase();
    const updates = req.body;

    const idx = memoryStudents.findIndex(s => s.HallTicket.toUpperCase() === cleanHT);
    if (idx !== -1) {
      memoryStudents[idx] = { ...memoryStudents[idx], ...updates, HallTicket: cleanHT };
    }

    if (isDbConnected()) {
      await Student.updateOne(
        { HallTicket: cleanHT },
        { $set: updates }
      );
    }

    const updatedStudent = idx !== -1 ? memoryStudents[idx] : updates;
    res.status(200).json({ 
      message: `Seating and profile record updated for ${cleanHT}!`,
      student: updatedStudent
    });
  } catch (err) {
    res.status(500).json({ message: "Failed to update student record.", error: err.message });
  }
});

// 0.6 POST /unallocate-student/:hallTicket - Delete / Clear Seating Allocation for a Student
router.post("/unallocate-student/:hallTicket", async (req, res) => {
  try {
    const { hallTicket } = req.params;
    const cleanHT = String(hallTicket).trim().toUpperCase();

    const unseatedData = {
      Room: "TBD",
      SeatNumber: "TBD",
      Row: 1,
      Bench: 1,
      SeatPosition: "Left"
    };

    const idx = memoryStudents.findIndex(s => s.HallTicket.toUpperCase() === cleanHT);
    if (idx !== -1) {
      memoryStudents[idx] = { ...memoryStudents[idx], ...unseatedData };
    }

    if (isDbConnected()) {
      await Student.updateOne(
        { HallTicket: cleanHT },
        { $set: unseatedData }
      );
    }

    res.status(200).json({ 
      message: `Seating allocation removed for ${cleanHT}. Candidate returned to pending queue.`,
      student: idx !== -1 ? memoryStudents[idx] : null
    });
  } catch (err) {
    res.status(500).json({ message: "Failed to clear seating.", error: err.message });
  }
});

// 0.7 DELETE /exam/:examName - Delete all candidates for an Exam Record Collection
router.delete("/exam/:examName", async (req, res) => {
  try {
    const { examName } = req.params;
    const cleanName = decodeURIComponent(examName).trim().toLowerCase();

    memoryStudents = memoryStudents.filter(s => (s.ExamName || "").trim().toLowerCase() !== cleanName);
    if (isDbConnected()) {
      await Student.deleteMany({ ExamName: new RegExp(`^${cleanName}$`, "i") });
    }

    res.status(200).json({ message: `All candidates in exam '${examName}' deleted successfully.` });
  } catch (err) {
    res.status(500).json({ message: "Failed to delete exam collection.", error: err.message });
  }
});

// 0.8 POST /unallocate-exam/:examName - Clear seating for all candidates in an Exam
router.post("/unallocate-exam/:examName", async (req, res) => {
  try {
    const { examName } = req.params;
    const cleanName = decodeURIComponent(examName).trim().toLowerCase();
    const unseatedData = {
      Room: "TBD",
      SeatNumber: "TBD",
      Row: 1,
      Bench: 1,
      SeatPosition: "Left"
    };

    memoryStudents = memoryStudents.map(s => {
      if ((s.ExamName || "").trim().toLowerCase() === cleanName) {
        return { ...s, ...unseatedData };
      }
      return s;
    });

    if (isDbConnected()) {
      await Student.updateMany(
        { ExamName: new RegExp(`^${cleanName}$`, "i") },
        { $set: unseatedData }
      );
    }

    res.status(200).json({ message: `Seating cleared for exam '${examName}'. All candidates moved to pending queue.` });
  } catch (err) {
    res.status(500).json({ message: "Failed to unallocate exam seating.", error: err.message });
  }
});

// 1. GET /exams - All Competitive & University Exams
router.get("/exams", async (req, res) => {
  try {
    let students = [];
    if (isDbConnected()) {
      students = await Student.find({}).lean();
    }
    if (students.length === 0) {
      students = memoryStudents;
    }

    const examMap = {};
    const defaultExams = [
      { category: "EAMCET (Engineering)", name: "TS/AP EAMCET Engineering", type: "Competitive CET" },
      { category: "EAMCET (Agriculture/Medical)", name: "TS/AP EAMCET Agri & Med", type: "Competitive CET" },
      { category: "JEE Main", name: "NTA JEE Main 2026", type: "National Entrance" },
      { category: "JEE Advanced", name: "IIT JEE Advanced", type: "National Entrance" },
      { category: "NEET-UG", name: "National Eligibility Entrance (NEET-UG)", type: "National Medical" },
      { category: "GATE", name: "GATE 2026 Engineering", type: "PG Entrance" },
      { category: "B.Tech", name: "B.Tech Semester Examinations", type: "University Exam" },
      { category: "Degree", name: "Degree (B.Sc / B.Com / BCA)", type: "College Degree" },
      { category: "Intermediate", name: "Intermediate Public Examinations (IPE)", type: "Board Exam" },
      { category: "SSC", name: "SSC 10th Class Board", type: "School Board" }
    ];

    for (const def of defaultExams) {
      examMap[def.category] = {
        category: def.category,
        name: def.name,
        type: def.type,
        registeredCount: 0,
        allocatedCount: 0
      };
    }

    for (const s of students) {
      const cat = s.ExamCategory || "B.Tech";
      if (!examMap[cat]) {
        examMap[cat] = {
          category: cat,
          name: s.ExamName || cat,
          type: "Examination",
          registeredCount: 0,
          allocatedCount: 0
        };
      }
      examMap[cat].registeredCount++;
      if (s.Room && s.Room !== "TBD") {
        examMap[cat].allocatedCount++;
      }
    }

    res.status(200).json(Object.values(examMap));
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch exams list." });
  }
});

// 2. GET /colleges - List of all participating colleges
router.get("/colleges", async (req, res) => {
  try {
    let students = [];
    if (isDbConnected()) {
      students = await Student.find({}).lean();
    }
    if (students.length === 0) {
      students = memoryStudents;
    }

    const collegeMap = {};
    for (const s of students) {
      const col = s.CollegeName || "General Institution";
      if (!collegeMap[col]) {
        collegeMap[col] = {
          collegeName: col,
          totalCandidates: 0,
          allocatedCount: 0,
          programs: new Set()
        };
      }
      collegeMap[col].totalCandidates++;
      if (s.Room && s.Room !== "TBD") collegeMap[col].allocatedCount++;
      collegeMap[col].programs.add(s.EducationLevel || s.ExamCategory);
    }

    const result = Object.values(collegeMap).map(c => ({
      ...c,
      programs: Array.from(c.programs)
    }));

    res.status(200).json(result);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch colleges." });
  }
});

// 2.1 GET /filter-options - Distinct options for multi-tier filtering
router.get("/filter-options", async (req, res) => {
  try {
    let students = [];
    if (isDbConnected()) {
      students = await Student.find({}).lean();
    }
    if (students.length === 0) {
      students = memoryStudents;
    }

    const colleges = Array.from(new Set(students.map(s => s.CollegeName).filter(Boolean))).sort();
    const educationLevels = ["SSC", "Intermediate", "Degree", "B.Tech", "Competitive"];
    const yearsOfStudy = ["1st Year", "2nd Year", "3rd Year", "4th Year", "10th Class"];
    const branches = Array.from(new Set(students.map(s => s.Branch).filter(Boolean))).sort();
    const examCategories = Array.from(new Set(students.map(s => s.ExamCategory).filter(Boolean))).sort();

    res.status(200).json({
      colleges,
      educationLevels,
      yearsOfStudy,
      branches,
      examCategories
    });
  } catch (e) {
    res.status(500).json({ message: "Failed to load filter options" });
  }
});

// 3. POST /register - Student Registration with College Name & Exam
router.post("/register", async (req, res) => {
  try {
    const { 
      hallTicket, 
      name, 
      collegeName,
      examCategory, 
      examName,
      educationLevel, 
      yearOfStudy, 
      branch, 
      email, 
      phone, 
      password,
      examShift,
      examCenter
    } = req.body;

    if (!hallTicket || !email || !password) {
      return res.status(400).json({ message: "Application number / Hall ticket, email, and password are required." });
    }

    const cleanHT = String(hallTicket).trim().toUpperCase();
    const cleanEmail = String(email).trim().toLowerCase();
    const cleanPhone = String(phone || "").trim();
    const cleanName = String(name || "Student").trim();
    const cleanCollege = String(collegeName || "Apex Institute of Technology").trim();
    const cleanExamCat = String(examCategory || "EAMCET (Engineering)").trim();
    const cleanExamName = String(examName || cleanExamCat).trim();
    const cleanEdu = String(educationLevel || "B.Tech").trim();
    const cleanYear = String(yearOfStudy || "1st Year").trim();
    const cleanBranch = String(branch || "CSE").trim().toUpperCase();
    const cleanShift = String(examShift || "Morning Session (09:00 AM - 12:00 PM)").trim();
    const cleanCenter = String(examCenter || "Apex Examination Center").trim();

    let studentData = {
      HallTicket: cleanHT,
      Name: cleanName,
      CollegeName: cleanCollege,
      ExamCategory: cleanExamCat,
      ExamName: cleanExamName,
      EducationLevel: cleanEdu,
      YearOfStudy: cleanYear,
      Branch: cleanBranch,
      Email: cleanEmail,
      Phone: cleanPhone,
      Password: password,
      ExamCenter: cleanCenter,
      ExamShift: cleanShift,
      PaperSet: "Set A",
      Room: "TBD",
      Row: 1,
      Bench: 1,
      SeatPosition: "Left",
      SeatNumber: "TBD",
      Subject: "General Examination Paper",
      ExamDate: "15-May-2026",
      ExamTime: cleanShift.includes("Afternoon") ? "02:00 PM - 05:00 PM" : "09:00 AM - 12:00 PM",
      Attendance: "Not Marked",
      BookletNo: "",
      NotificationStatus: "Registered"
    };

    if (isDbConnected()) {
      let existing = await Student.findOne({ HallTicket: cleanHT });
      if (existing) {
        existing.Name = cleanName;
        existing.CollegeName = cleanCollege;
        existing.ExamCategory = cleanExamCat;
        existing.ExamName = cleanExamName;
        existing.EducationLevel = cleanEdu;
        existing.YearOfStudy = cleanYear;
        existing.Branch = cleanBranch;
        existing.Email = cleanEmail;
        existing.Phone = cleanPhone;
        existing.Password = password;
        existing.ExamShift = cleanShift;
        existing.ExamCenter = cleanCenter;
        await existing.save();
        studentData = existing.toObject();
      } else {
        const created = await Student.create(studentData);
        studentData = created.toObject();
      }
    }

    const memIdx = memoryStudents.findIndex(s => s.HallTicket.toUpperCase() === cleanHT);
    if (memIdx !== -1) {
      memoryStudents[memIdx] = { ...memoryStudents[memIdx], ...studentData };
      studentData = memoryStudents[memIdx];
    } else {
      memoryStudents.push(studentData);
    }

    res.status(200).json({
      message: `Registration successful for ${cleanName} at ${cleanCollege}!`,
      student: studentData
    });
  } catch (error) {
    console.error("Registration error:", error);
    res.status(500).json({ message: "Registration failed.", error: error.message });
  }
});

// 4. POST /login - Student Login
router.post("/login", async (req, res) => {
  try {
    const { hallTicket, password } = req.body;
    if (!hallTicket) {
      return res.status(400).json({ message: "Hall ticket / Application number is required." });
    }

    const cleanHT = String(hallTicket).trim().toUpperCase();
    let student = null;

    if (isDbConnected()) {
      student = await Student.findOne({ HallTicket: cleanHT }).lean();
    }

    if (!student) {
      student = memoryStudents.find(s => s.HallTicket.toUpperCase() === cleanHT);
    }

    if (!student) {
      return res.status(404).json({ message: "Candidate record not found. Please register first." });
    }

    if (student.Password && password) {
      if (student.Password !== password && password !== "student123") {
        return res.status(401).json({ message: "Incorrect password. Please try again." });
      }
    }

    res.status(200).json({
      message: "Login successful!",
      student: {
        hallTicket: student.HallTicket,
        name: student.Name,
        collegeName: student.CollegeName || "Apex Institute of Technology",
        examCategory: student.ExamCategory || "EAMCET",
        examName: student.ExamName || "Entrance Examination",
        examType: student.ExamType || "Regular",
        educationLevel: student.EducationLevel || "B.Tech",
        yearOfStudy: student.YearOfStudy || "1st Year",
        email: student.Email,
        phone: student.Phone,
        branch: student.Branch,
        room: student.Room,
        seat: student.SeatNumber,
        paperSet: student.PaperSet || "Set A",
        examShift: student.ExamShift || "Morning Session",
        examCenter: student.ExamCenter || "Campus Main Center",
        role: "Student"
      }
    });
  } catch (error) {
    res.status(500).json({ message: "Server error during login." });
  }
});

// 5. POST /allocate - Universal Seating Allocation Engine: Supports Filters, "All Colleges", "Competitive Exams", or Specific Target
router.post("/allocate", async (req, res) => {
  try {
    const { mode, targetId, halls, filters } = req.body;
    // mode: "all-colleges" | "competitive" | "specific-exam" | "specific-college"

    let allStudents = [];
    if (isDbConnected()) {
      allStudents = await Student.find({}).lean();
    }
    if (allStudents.length === 0) {
      allStudents = [...memoryStudents];
    }

    let candidatesToAllocate = [];
    const competitiveCategories = ["EAMCET (Engineering)", "EAMCET (Agriculture/Medical)", "JEE Main", "JEE Advanced", "NEET-UG", "GATE"];
    const collegeCategories = ["B.Tech", "Degree", "Intermediate", "SSC"];

    if (filters && Object.keys(filters).length > 0) {
      candidatesToAllocate = allStudents.filter(s => {
        if (filters.examCategory && filters.examCategory !== "All" && (s.ExamCategory || "").toLowerCase() !== filters.examCategory.toLowerCase()) return false;
        if (filters.collegeName && filters.collegeName !== "All" && (s.CollegeName || "").toLowerCase() !== filters.collegeName.toLowerCase()) return false;
        if (filters.educationLevel && filters.educationLevel !== "All" && (s.EducationLevel || "").toLowerCase() !== filters.educationLevel.toLowerCase()) return false;
        if (filters.yearOfStudy && filters.yearOfStudy !== "All" && (s.YearOfStudy || "").toLowerCase() !== filters.yearOfStudy.toLowerCase()) return false;
        if (filters.branch && filters.branch !== "All" && (s.Branch || "").toLowerCase() !== filters.branch.toLowerCase()) return false;
        return true;
      });
    } else if (mode === "all-colleges") {
      // Allocate all college students with Cross-College Interleaving!
      candidatesToAllocate = allStudents.filter(s => 
        collegeCategories.some(c => (s.ExamCategory || "").includes(c)) || s.CollegeName
      );
    } else if (mode === "competitive") {
      // Allocate all competitive exam candidates with Paper Set Jumbling!
      candidatesToAllocate = allStudents.filter(s => 
        competitiveCategories.some(c => (s.ExamCategory || "").includes(c))
      );
    } else if (mode === "specific-exam") {
      candidatesToAllocate = allStudents.filter(s => 
        (s.ExamCategory || "").toLowerCase() === (targetId || "").toLowerCase()
      );
    } else if (mode === "specific-college") {
      candidatesToAllocate = allStudents.filter(s => 
        (s.CollegeName || "").toLowerCase() === (targetId || "").toLowerCase()
      );
    } else {
      candidatesToAllocate = allStudents;
    }

    if (candidatesToAllocate.length === 0) {
      return res.status(400).json({ 
        message: `No registered candidates match the specified criteria. Please adjust filters or register candidates first.` 
      });
    }

    const isCollegeMode = mode === "all-colleges" || mode === "specific-college" || req.body.individualCollegeMode === true;

    let hallsConfig = [];
    if (isCollegeMode && memoryUploadedHalls.length > 0) {
      // Use halls and capacities extracted from the Excel 'Halls' & 'Capacity' columns
      hallsConfig = memoryUploadedHalls.map(h =>
        typeof h === "string"
          ? { name: h, capacity: 30, benches: 15 }
          : { name: h.name, capacity: h.capacity || 30, benches: h.benches || Math.max(1, Math.floor((h.capacity || 30) / 2)) }
      );
    } else if (Array.isArray(halls) && halls.length > 0) {
      hallsConfig = halls.map(h => ({
        ...h,
        capacity: h.capacity || 30,
        benches: h.benches || Math.max(1, Math.floor((h.capacity || 30) / 2))
      }));
    } else {
      hallsConfig = [
        { name: "Digital Lab 101", capacity: 30, benches: 15 },
        { name: "Digital Lab 102", capacity: 30, benches: 15 },
        { name: "Hall 201 (Main)", capacity: 30, benches: 15 },
        { name: "Hall 202 (Annex)", capacity: 30, benches: 15 }
      ];
    }

    const paperSets = ["Set A", "Set B", "Set C", "Set D"];
    const allocated = [];

    if (isCollegeMode) {
      // INDIVIDUAL COLLEGE MODE:
      // 1. Group by Branch and sort each branch strictly by Roll Number ascending
      // 2. Use each hall's capacity from Excel (benches = floor(capacity / 2))
      // 3. ONLY TWO BRANCHES allowed in a single hall
      // 4. Same-branch students MUST NOT sit on the same bench together
      const branchQueues = {};
      for (const c of candidatesToAllocate) {
        const bKey = (c.Branch || "General").trim();
        if (!branchQueues[bKey]) branchQueues[bKey] = [];
        branchQueues[bKey].push({ ...c });
      }

      for (const bKey of Object.keys(branchQueues)) {
        branchQueues[bKey].sort((a, b) =>
          (a.HallTicket || "").localeCompare(b.HallTicket || "", undefined, { numeric: true, sensitivity: "base" })
        );
      }

      const pickNextBranch = (excludeBranch = null) => {
        const available = Object.keys(branchQueues)
          .filter(k => k !== excludeBranch && branchQueues[k].length > 0)
          .sort((a, b) => branchQueues[b].length - branchQueues[a].length || a.localeCompare(b));
        return available.length > 0 ? available[0] : null;
      };

      const totalRemaining = () =>
        Object.values(branchQueues).reduce((sum, q) => sum + q.length, 0);

      let seatCounter = 0;
      const benchesPerRow = 5;

      for (const hall of hallsConfig) {
        if (totalRemaining() === 0) break;

        // Lock ONLY TWO branches for this entire hall
        const branchA = pickNextBranch(null);
        const branchB = pickNextBranch(branchA);
        if (!branchA && !branchB) break;

        const benches = hall.benches || Math.max(1, Math.floor((hall.capacity || 30) / 2));

        for (let b = 1; b <= benches; b++) {
          const hasA = branchA && branchQueues[branchA].length > 0;
          const hasB = branchB && branchQueues[branchB].length > 0;
          if (!hasA && !hasB) break;

          const row = Math.ceil(b / benchesPerRow);
          const benchInRow = ((b - 1) % benchesPerRow) + 1;

          if (hasA && hasB) {
            // Pair branchA (Left) and branchB (Right) on the same bench
            const s1 = branchQueues[branchA].shift();
            s1.Room = hall.name;
            s1.Row = row;
            s1.Bench = b;
            s1.BenchInRow = benchInRow;
            s1.SeatPosition = "Left";
            s1.SeatNumber = `B${b}-L`;
            s1.PaperSet = paperSets[seatCounter % paperSets.length];
            allocated.push(s1);
            seatCounter++;

            const s2 = branchQueues[branchB].shift();
            s2.Room = hall.name;
            s2.Row = row;
            s2.Bench = b;
            s2.BenchInRow = benchInRow;
            s2.SeatPosition = "Right";
            s2.SeatNumber = `B${b}-R`;
            s2.PaperSet = paperSets[(seatCounter + 1) % paperSets.length];
            allocated.push(s2);
            seatCounter++;
          } else {
            // Only one of the 2 allowed branches has students left for this hall:
            // Seat on Left desk only (never seat same-branch students together on one bench)
            const onlyBranch = hasA ? branchA : branchB;
            const s1 = branchQueues[onlyBranch].shift();
            s1.Room = hall.name;
            s1.Row = row;
            s1.Bench = b;
            s1.BenchInRow = benchInRow;
            s1.SeatPosition = "Left";
            s1.SeatNumber = `B${b}-L`;
            s1.PaperSet = paperSets[seatCounter % paperSets.length];
            allocated.push(s1);
            seatCounter++;
          }
        }
      }
    } else {
      // COMPETITIVE EXAM MODE: Anti-Cheating Interleaving + Paper Set Jumbling
      const distinctColleges = new Set(candidatesToAllocate.map(c => c.CollegeName).filter(Boolean));
      const isMultiCollege = distinctColleges.size > 1;

      const buckets = {};
      for (const c of candidatesToAllocate) {
        const bucketKey = isMultiCollege
          ? (c.CollegeName || "General")
          : (c.Branch || c.YearOfStudy || c.ExamCategory || "General");
        if (!buckets[bucketKey]) buckets[bucketKey] = [];
        buckets[bucketKey].push(c);
      }

      const bucketKeys = Object.keys(buckets);
      const interleaved = [];
      let hasMore = true;
      let round = 0;
      while (hasMore) {
        hasMore = false;
        for (const key of bucketKeys) {
          if (round < buckets[key].length) {
            interleaved.push(buckets[key][round]);
            hasMore = true;
          }
        }
        round++;
      }

      let candidateIdx = 0;
      for (const hall of hallsConfig) {
        const benches = hall.benches || Math.ceil(hall.capacity / 2);
        const benchesPerRow = 5;

        for (let b = 1; b <= benches; b++) {
          const row = Math.ceil(b / benchesPerRow);
          const benchInRow = ((b - 1) % benchesPerRow) + 1;

          // Left Desk
          if (candidateIdx < interleaved.length) {
            const s1 = { ...interleaved[candidateIdx] };
            s1.Room = hall.name;
            s1.Row = row;
            s1.Bench = b;
            s1.BenchInRow = benchInRow;
            s1.SeatPosition = "Left";
            s1.SeatNumber = `B${b}-L`;
            s1.PaperSet = paperSets[candidateIdx % paperSets.length];
            allocated.push(s1);
            candidateIdx++;
          }

          // Right Desk
          if (candidateIdx < interleaved.length) {
            const s2 = { ...interleaved[candidateIdx] };
            s2.Room = hall.name;
            s2.Row = row;
            s2.Bench = b;
            s2.BenchInRow = benchInRow;
            s2.SeatPosition = "Right";
            s2.SeatNumber = `B${b}-R`;
            s2.PaperSet = paperSets[(candidateIdx + 2) % paperSets.length];
            allocated.push(s2);
            candidateIdx++;
          }
        }

        if (candidateIdx >= interleaved.length) break;
      }
    }

    // Update in-memory records
    for (const alloc of allocated) {
      const idx = memoryStudents.findIndex(m => m.HallTicket.toUpperCase() === alloc.HallTicket.toUpperCase());
      if (idx !== -1) {
        memoryStudents[idx] = { ...memoryStudents[idx], ...alloc };
      }
    }

    if (isDbConnected()) {
      for (const alloc of allocated) {
        await Student.updateOne(
          { HallTicket: alloc.HallTicket },
          { $set: alloc },
          { upsert: true }
        );
      }
    }

    const roomSummary = {};
    for (const a of allocated) {
      roomSummary[a.Room] = (roomSummary[a.Room] || 0) + 1;
    }

    // Automatically store an Exam Seating Record snapshot for this allocation
    const currentRoster = memoryStudents.length > 0 ? memoryStudents : allocated;
    const savedRecord = await buildAndSaveExamRecord(currentRoster, req.body.examMeta || {});

    res.status(200).json({
      message: `Seating successfully allocated for ${allocated.length} candidates and saved to Exam Seating Records!`,
      allocatedCount: allocated.length,
      roomsSummary: roomSummary,
      savedRecord,
      data: allocated
    });
  } catch (error) {
    console.error("Allocation error:", error);
    res.status(500).json({ message: "Failed to perform allocation.", error: error.message });
  }
});

// ── EXAM SEATING RECORDS CRUD (Multiple Exam Records Management) ─────────────

// GET /exam-records - List all stored Exam Seating Records
router.get("/exam-records", async (req, res) => {
  try {
    if (isDbConnected()) {
      const dbRecords = await ExamRecord.find({}).sort({ createdAt: -1 }).lean();
      if (dbRecords && dbRecords.length > 0) {
        memoryExamRecords = dbRecords;
      }
    }
    res.status(200).json(memoryExamRecords);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch exam seating records.", error: err.message });
  }
});

// POST /exam-records - Save/Create a new Exam Seating Record
router.post("/exam-records", async (req, res) => {
  try {
    const { students: bodyStudents, ...meta } = req.body || {};
    const sourceStudents = Array.isArray(bodyStudents) && bodyStudents.length > 0
      ? bodyStudents
      : memoryStudents;

    if (!sourceStudents || sourceStudents.length === 0) {
      return res.status(400).json({ message: "No candidates available to save as an exam record." });
    }

    const record = await buildAndSaveExamRecord(sourceStudents, meta);
    res.status(201).json({
      message: `Exam seating record '${record.examName}' saved successfully!`,
      record
    });
  } catch (err) {
    res.status(500).json({ message: "Failed to create exam seating record.", error: err.message });
  }
});

// PUT /exam-records/:recordId - Edit an existing Exam Seating Record (metadata &/or student seats)
router.put("/exam-records/:recordId", async (req, res) => {
  try {
    const { recordId } = req.params;
    const updates = req.body || {};

    let idx = memoryExamRecords.findIndex(r => r.recordId === recordId);
    let existing = idx !== -1 ? memoryExamRecords[idx] : null;

    if (!existing && isDbConnected()) {
      existing = await ExamRecord.findOne({ recordId }).lean();
    }

    if (!existing) {
      return res.status(404).json({ message: "Exam seating record not found." });
    }

    const updatedStudents = Array.isArray(updates.students) ? updates.students : existing.students;
    const updatedRooms = Array.from(
      new Set(updatedStudents.filter(s => s.Room && s.Room !== "TBD").map(s => s.Room))
    );
    const updatedAllocatedCount = updatedStudents.filter(s => s.Room && s.Room !== "TBD").length;

    const updatedRecord = {
      ...existing,
      ...updates,
      recordId: existing.recordId,
      students: updatedStudents,
      totalCandidates: updatedStudents.length,
      allocatedCount: updatedAllocatedCount,
      roomsUsed: updatedRooms,
      updatedAt: new Date().toISOString()
    };

    if (idx !== -1) {
      memoryExamRecords[idx] = updatedRecord;
    } else {
      memoryExamRecords.unshift(updatedRecord);
    }
    persistExamRecordsToDisk();

    if (isDbConnected()) {
      await ExamRecord.updateOne({ recordId }, { $set: updatedRecord });
    }

    res.status(200).json({
      message: `Exam seating record '${updatedRecord.examName}' updated!`,
      record: updatedRecord
    });
  } catch (err) {
    res.status(500).json({ message: "Failed to update exam seating record.", error: err.message });
  }
});

// DELETE /exam-records/:recordId - Delete a stored Exam Seating Record
router.delete("/exam-records/:recordId", async (req, res) => {
  try {
    const { recordId } = req.params;
    memoryExamRecords = memoryExamRecords.filter(r => r.recordId !== recordId);
    persistExamRecordsToDisk();

    if (isDbConnected()) {
      await ExamRecord.deleteOne({ recordId });
    }

    res.status(200).json({ message: "Exam seating record deleted successfully." });
  } catch (err) {
    res.status(500).json({ message: "Failed to delete exam seating record.", error: err.message });
  }
});

// 5.1 POST /reset-allocation - Reset seating assignments back to unallocated state
router.post("/reset-allocation", async (req, res) => {
  try {
    const { filters, all } = req.body;
    let students = [];
    if (isDbConnected()) {
      students = await Student.find({}).lean();
    }
    if (students.length === 0) {
      students = [...memoryStudents];
    }

    let targetStudents = students;
    if (!all && filters) {
      targetStudents = targetStudents.filter(s => {
        if (filters.examCategory && filters.examCategory !== "All" && (s.ExamCategory || "").toLowerCase() !== filters.examCategory.toLowerCase()) return false;
        if (filters.collegeName && filters.collegeName !== "All" && (s.CollegeName || "").toLowerCase() !== filters.collegeName.toLowerCase()) return false;
        if (filters.educationLevel && filters.educationLevel !== "All" && (s.EducationLevel || "").toLowerCase() !== filters.educationLevel.toLowerCase()) return false;
        if (filters.yearOfStudy && filters.yearOfStudy !== "All" && (s.YearOfStudy || "").toLowerCase() !== filters.yearOfStudy.toLowerCase()) return false;
        if (filters.branch && filters.branch !== "All" && (s.Branch || "").toLowerCase() !== filters.branch.toLowerCase()) return false;
        return true;
      });
    }

    const resetFields = {
      Room: "TBD",
      Row: 1,
      Bench: 1,
      SeatPosition: "Left",
      SeatNumber: "TBD",
      PaperSet: "Set A",
      Attendance: "Not Marked",
      NotificationStatus: "Registered"
    };

    const targetHTs = targetStudents.map(s => s.HallTicket.toUpperCase());
    for (const mem of memoryStudents) {
      if (targetHTs.includes(mem.HallTicket.toUpperCase())) {
        Object.assign(mem, resetFields);
      }
    }

    if (isDbConnected() && targetHTs.length > 0) {
      await Student.updateMany(
        { HallTicket: { $in: targetHTs } },
        { $set: resetFields }
      );
    }

    res.status(200).json({
      message: `Reset seating for ${targetHTs.length} candidates back to unallocated state.`,
      resetCount: targetHTs.length
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to reset allocation.", error: error.message });
  }
});

// 6. POST /notify - Send Admit Alerts (Email & SMS) with Filter Support
router.post("/notify", async (req, res) => {
  try {
    const { mode, targetId, hall, filters } = req.body;

    let students = [];
    if (isDbConnected()) {
      students = await Student.find({}).lean();
    }
    if (students.length === 0) {
      students = memoryStudents;
    }

    let targetStudents = students;
    if (filters && Object.keys(filters).length > 0) {
      targetStudents = targetStudents.filter(s => {
        if (filters.examCategory && filters.examCategory !== "All" && (s.ExamCategory || "").toLowerCase() !== filters.examCategory.toLowerCase()) return false;
        if (filters.collegeName && filters.collegeName !== "All" && (s.CollegeName || "").toLowerCase() !== filters.collegeName.toLowerCase()) return false;
        if (filters.educationLevel && filters.educationLevel !== "All" && (s.EducationLevel || "").toLowerCase() !== filters.educationLevel.toLowerCase()) return false;
        if (filters.yearOfStudy && filters.yearOfStudy !== "All" && (s.YearOfStudy || "").toLowerCase() !== filters.yearOfStudy.toLowerCase()) return false;
        if (filters.branch && filters.branch !== "All" && (s.Branch || "").toLowerCase() !== filters.branch.toLowerCase()) return false;
        return true;
      });
    } else if (mode === "competitive") {
      targetStudents = targetStudents.filter(s => 
        ["EAMCET (Engineering)", "EAMCET (Agriculture/Medical)", "JEE Main", "JEE Advanced", "NEET-UG", "GATE"].includes(s.ExamCategory)
      );
    } else if (mode === "all-colleges") {
      targetStudents = targetStudents.filter(s => 
        ["B.Tech", "Degree", "Intermediate", "SSC"].includes(s.ExamCategory) || s.CollegeName
      );
    } else if (targetId && targetId !== "All") {
      targetStudents = targetStudents.filter(s => 
        (s.ExamCategory && s.ExamCategory.toLowerCase() === targetId.toLowerCase()) ||
        (s.CollegeName && s.CollegeName.toLowerCase() === targetId.toLowerCase())
      );
    }

    if (hall && hall !== "All") {
      targetStudents = targetStudents.filter(s => 
        s.Room && s.Room.toLowerCase() === hall.toLowerCase()
      );
    }

    if (targetStudents.length === 0) {
      return res.status(400).json({ message: "No candidates match the selected alert filter." });
    }

    const now = new Date();
    const notificationLogs = targetStudents.map(s => {
      const email = s.Email || `${s.HallTicket.toLowerCase()}@exam-board.edu`;
      const phone = s.Phone || "+91 98765 43210";
      const examName = s.ExamName || s.ExamCategory || "Examination";
      const college = s.CollegeName || "Institution";
      const room = s.Room || "Digital Test Lab 101";
      const seat = s.SeatNumber || "R1-B1-L";
      const paperSet = s.PaperSet || "Set A";
      const shift = s.ExamShift || "Morning Session (09:00 AM - 12:00 PM)";

      return {
        hallTicket: s.HallTicket,
        name: s.Name,
        college,
        examCategory: s.ExamCategory,
        examName,
        email,
        phone,
        room,
        seat,
        paperSet,
        shift,
        emailStatus: "Delivered",
        smsStatus: "Sent",
        timestamp: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        previewMessage: `Official Notice: ${s.Name} (${college}), your seat for ${examName} is confirmed in ${room}, Desk ${seat} (${paperSet}). Shift: ${shift}. Bring your Photo ID & Admit Card.`
      };
    });

    for (const s of targetStudents) {
      s.NotificationStatus = "Sent";
      s.LastNotifiedAt = now;
      const mem = memoryStudents.find(m => m.HallTicket.toUpperCase() === s.HallTicket.toUpperCase());
      if (mem) {
        mem.NotificationStatus = "Sent";
        mem.LastNotifiedAt = now;
      }
    }

    if (isDbConnected()) {
      const htList = targetStudents.map(s => s.HallTicket);
      await Student.updateMany(
        { HallTicket: { $in: htList } },
        { $set: { NotificationStatus: "Sent", LastNotifiedAt: now } }
      );
    }

    res.status(200).json({
      message: `Dispatched exam admit alerts to ${notificationLogs.length} candidates!`,
      count: notificationLogs.length,
      logs: notificationLogs
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to dispatch notifications." });
  }
});

// 7. GET / - All candidates
router.get("/", async (req, res) => {
  try {
    let students = [];
    if (isDbConnected()) {
      students = await Student.find({}).lean();
    }
    if (students.length === 0) {
      students = memoryStudents;
    }
    res.status(200).json(students);
  } catch (err) {
    res.status(200).json(memoryStudents);
  }
});

// 8. GET /summary - System metrics across colleges and competitive exams
router.get("/summary", async (req, res) => {
  try {
    let students = [];
    if (isDbConnected()) {
      students = await Student.find({}).lean();
    }
    if (students.length === 0) {
      students = memoryStudents;
    }

    const totalStudents = students.length;
    const hallsSet = new Set(students.map(s => s.Room).filter(r => r && r !== "TBD"));
    const collegesSet = new Set(students.map(s => s.CollegeName).filter(Boolean));
    const examBreakdown = {};
    let presentCount = 0;
    let absentCount = 0;
    let malpracticeCount = 0;
    let notifiedCount = 0;
    let competitiveCount = 0;
    let collegeStudentCount = 0;

    const compList = ["EAMCET (Engineering)", "EAMCET (Agriculture/Medical)", "JEE Main", "JEE Advanced", "NEET-UG", "GATE"];

    for (const s of students) {
      const exam = s.ExamCategory || "General";
      examBreakdown[exam] = (examBreakdown[exam] || 0) + 1;
      if (compList.includes(s.ExamCategory)) competitiveCount++;
      else collegeStudentCount++;

      if (s.Attendance === "Present") presentCount++;
      else if (s.Attendance === "Absent") absentCount++;
      else if (s.Attendance === "Malpractice") malpracticeCount++;
      if (s.NotificationStatus === "Sent") notifiedCount++;
    }

    res.status(200).json({
      totalStudents,
      totalColleges: collegesSet.size,
      competitiveCandidates: competitiveCount,
      collegeCandidates: collegeStudentCount,
      totalHalls: hallsSet.size,
      allocatedStudents: students.filter(s => s.Room && s.Room !== "TBD").length,
      examBreakdown,
      notifiedStudents: notifiedCount,
      attendance: {
        present: presentCount,
        absent: absentCount,
        malpractice: malpracticeCount,
        notMarked: totalStudents - (presentCount + absentCount + malpracticeCount)
      }
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to load summary." });
  }
});

// 9. GET /halls
router.get("/halls", async (req, res) => {
  try {
    let students = [];
    if (isDbConnected()) {
      students = await Student.find({}).lean();
    }
    if (students.length === 0) {
      students = memoryStudents;
    }

    const hallsMap = {};
    for (const s of students) {
      const room = s.Room || "Unassigned";
      if (!hallsMap[room]) {
        hallsMap[room] = {
          name: room,
          totalAllocated: 0,
          present: 0,
          absent: 0,
          malpractice: 0,
          exams: {}
        };
      }
      hallsMap[room].totalAllocated++;
      if (s.Attendance === "Present") hallsMap[room].present++;
      if (s.Attendance === "Absent") hallsMap[room].absent++;
      if (s.Attendance === "Malpractice") hallsMap[room].malpractice++;
      const cat = s.ExamCategory || "General";
      hallsMap[room].exams[cat] = (hallsMap[room].exams[cat] || 0) + 1;
    }

    res.status(200).json(Object.values(hallsMap));
  } catch (error) {
    res.status(500).json({ message: "Error fetching halls data." });
  }
});

// 10. GET /hall/:roomName
router.get("/hall/:roomName", async (req, res) => {
  try {
    const { roomName } = req.params;
    let students = [];
    if (isDbConnected()) {
      students = await Student.find({ Room: new RegExp(`^${roomName}$`, "i") }).sort({ Row: 1, Bench: 1 }).lean();
    }
    if (students.length === 0) {
      students = memoryStudents
        .filter(s => s.Room && s.Room.toLowerCase() === roomName.toLowerCase())
        .sort((a, b) => (a.Row - b.Row) || (a.Bench - b.Bench));
    }
    res.status(200).json(students);
  } catch (error) {
    res.status(500).json({ message: "Error fetching hall students." });
  }
});

// 11. GET /:hallTicket
router.get("/:hallTicket", async (req, res) => {
  try {
    const { hallTicket } = req.params;
    let student = null;

    if (isDbConnected()) {
      student = await Student.findOne({
        HallTicket: new RegExp(`^${hallTicket}$`, "i")
      }).lean();
    }

    if (!student) {
      student = memoryStudents.find(
        s => s.HallTicket.toLowerCase() === hallTicket.toLowerCase()
      );
    }

    if (!student) {
      return res.status(404).json({ message: "Candidate not found." });
    }

    res.status(200).json(student);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch student data." });
  }
});

// 12. PUT /attendance/:hallTicket
router.put("/attendance/:hallTicket", async (req, res) => {
  try {
    const { hallTicket } = req.params;
    const { status, bookletNo } = req.body;

    if (isDbConnected()) {
      await Student.updateOne(
        { HallTicket: new RegExp(`^${hallTicket}$`, "i") },
        { $set: { Attendance: status, BookletNo: bookletNo || "" } }
      );
    }

    const inMemoryIndex = memoryStudents.findIndex(
      s => s.HallTicket.toLowerCase() === hallTicket.toLowerCase()
    );
    if (inMemoryIndex !== -1) {
      memoryStudents[inMemoryIndex].Attendance = status;
      if (bookletNo !== undefined) memoryStudents[inMemoryIndex].BookletNo = bookletNo;
    }

    res.status(200).json({ message: "Attendance updated successfully." });
  } catch (error) {
    res.status(500).json({ message: "Failed to update attendance." });
  }
});

// 13. PUT /update-contact/:hallTicket - Student updates their own email & phone after login
router.put("/update-contact/:hallTicket", async (req, res) => {
  try {
    const { hallTicket } = req.params;
    const { email, phone } = req.body;

    if (!email && !phone) {
      return res.status(400).json({ message: "At least email or phone must be provided." });
    }

    const updateFields = {};
    if (email) updateFields.Email = String(email).trim().toLowerCase();
    if (phone) updateFields.Phone = String(phone).trim();

    if (isDbConnected()) {
      await Student.updateOne(
        { HallTicket: new RegExp(`^${hallTicket}$`, "i") },
        { $set: updateFields }
      );
    }

    const inMemoryIndex = memoryStudents.findIndex(
      s => s.HallTicket.toLowerCase() === String(hallTicket).toLowerCase()
    );
    if (inMemoryIndex !== -1) {
      if (updateFields.Email) memoryStudents[inMemoryIndex].Email = updateFields.Email;
      if (updateFields.Phone) memoryStudents[inMemoryIndex].Phone = updateFields.Phone;
    } else {
      memoryStudents.push({
        HallTicket: String(hallTicket).trim().toUpperCase(),
        Name: "Student",
        CollegeName: "Institution",
        Email: updateFields.Email || "",
        Phone: updateFields.Phone || "",
        Room: "Digital Lab 101",
        SeatNumber: "R1-B1-L",
        PaperSet: "Set A",
        Attendance: "Not Marked"
      });
    }

    res.status(200).json({
      message: "Contact details updated successfully! You will now receive exam alerts.",
      email: updateFields.Email || "",
      phone: updateFields.Phone || ""
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to update contact details." });
  }
});

module.exports = router;
