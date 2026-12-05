const xlsx = require("xlsx");
const path = require("path");

const students = [
  // B.Tech Students (Various Years)
  { HallTicket: "21BD1A0501", Name: "Aarav Sharma", EducationLevel: "B.Tech", YearOfStudy: "4th Year", Branch: "CSE", Email: "aarav.sharma@college.edu", Phone: "+91 98765 43201", Room: "LH-101" },
  { HallTicket: "22BD1A0502", Name: "Aditi Patel", EducationLevel: "B.Tech", YearOfStudy: "3rd Year", Branch: "CSE", Email: "aditi.patel@college.edu", Phone: "+91 98765 43202", Room: "LH-101" },
  { HallTicket: "23BD1A0401", Name: "Ishaan Reddy", EducationLevel: "B.Tech", YearOfStudy: "2nd Year", Branch: "ECE", Email: "ishaan.reddy@college.edu", Phone: "+91 98765 43203", Room: "LH-101" },
  { HallTicket: "24BD1A1201", Name: "Pooja Hegde", EducationLevel: "B.Tech", YearOfStudy: "1st Year", Branch: "IT", Email: "pooja.hegde@college.edu", Phone: "+91 98765 43204", Room: "LH-101" },
  { HallTicket: "22BD1A0301", Name: "Sneha Menon", EducationLevel: "B.Tech", YearOfStudy: "3rd Year", Branch: "MECH", Email: "sneha.menon@college.edu", Phone: "+91 98765 43205", Room: "LH-101" },
  { HallTicket: "21BD1A6601", Name: "Karan Mehta", EducationLevel: "B.Tech", YearOfStudy: "4th Year", Branch: "CS-AIML", Email: "karan.mehta@college.edu", Phone: "+91 98765 43206", Room: "LH-101" },

  // Degree Students (B.Sc, B.Com, BBA, BCA)
  { HallTicket: "DEG22BSC101", Name: "Rohan Malhotra", EducationLevel: "Degree", YearOfStudy: "3rd Year", Branch: "B.Sc (Comp Sci)", Email: "rohan.m@college.edu", Phone: "+91 98765 43207", Room: "LH-102" },
  { HallTicket: "DEG23BCOM102", Name: "Riya Sen", EducationLevel: "Degree", YearOfStudy: "2nd Year", Branch: "B.Com (Comp)", Email: "riya.sen@college.edu", Phone: "+91 98765 43208", Room: "LH-102" },
  { HallTicket: "DEG24BBA103", Name: "Siddharth Jain", EducationLevel: "Degree", YearOfStudy: "1st Year", Branch: "BBA", Email: "siddharth.j@college.edu", Phone: "+91 98765 43209", Room: "LH-102" },
  { HallTicket: "DEG23BCA104", Name: "Ananya Iyer", EducationLevel: "Degree", YearOfStudy: "2nd Year", Branch: "BCA", Email: "ananya.i@college.edu", Phone: "+91 98765 43210", Room: "LH-102" },
  { HallTicket: "DEG22BA105", Name: "Varun Chopra", EducationLevel: "Degree", YearOfStudy: "3rd Year", Branch: "B.A", Email: "varun.c@college.edu", Phone: "+91 98765 43211", Room: "LH-102" },

  // Intermediate (+2 / 11th & 12th)
  { HallTicket: "INT24MPC201", Name: "Devansh Verma", EducationLevel: "Intermediate", YearOfStudy: "2nd Year", Branch: "MPC", Email: "devansh.v@college.edu", Phone: "+91 98765 43212", Room: "LH-201" },
  { HallTicket: "INT25BIPC202", Name: "Kavya Nair", EducationLevel: "Intermediate", YearOfStudy: "1st Year", Branch: "BiPC", Email: "kavya.n@college.edu", Phone: "+91 98765 43213", Room: "LH-201" },
  { HallTicket: "INT24MEC203", Name: "Manish Gupta", EducationLevel: "Intermediate", YearOfStudy: "2nd Year", Branch: "MEC", Email: "manish.g@college.edu", Phone: "+91 98765 43214", Room: "LH-201" },
  { HallTicket: "INT25CEC204", Name: "Meera Joshi", EducationLevel: "Intermediate", YearOfStudy: "1st Year", Branch: "CEC", Email: "meera.j@college.edu", Phone: "+91 98765 43215", Room: "LH-201" },

  // SSC (10th Class Board)
  { HallTicket: "SSC2026001", Name: "Tanmay Bhat", EducationLevel: "SSC", YearOfStudy: "10th Class", Branch: "English Medium", Email: "tanmay.b@school.edu", Phone: "+91 98765 43216", Room: "LH-202" },
  { HallTicket: "SSC2026002", Name: "Utkarsh Singh", EducationLevel: "SSC", YearOfStudy: "10th Class", Branch: "English Medium", Email: "utkarsh.s@school.edu", Phone: "+91 98765 43217", Room: "LH-202" },
  { HallTicket: "SSC2026003", Name: "Zoya Khan", EducationLevel: "SSC", YearOfStudy: "10th Class", Branch: "CBSE 10th", Email: "zoya.k@school.edu", Phone: "+91 98765 43218", Room: "LH-202" },
  { HallTicket: "SSC2026004", Name: "Neha Pillai", EducationLevel: "SSC", YearOfStudy: "10th Class", Branch: "ICSE 10th", Email: "neha.p@school.edu", Phone: "+91 98765 43219", Room: "LH-202" },
  { HallTicket: "SSC2026005", Name: "Nikhil Kulkarni", EducationLevel: "SSC", YearOfStudy: "10th Class", Branch: "Regional Medium", Email: "nikhil.k@school.edu", Phone: "+91 98765 43220", Room: "LH-202" }
];

const worksheet = xlsx.utils.json_to_sheet(students);
worksheet["!cols"] = [
  { wch: 16 }, // HallTicket
  { wch: 20 }, // Name
  { wch: 16 }, // EducationLevel
  { wch: 14 }, // YearOfStudy
  { wch: 18 }, // Branch
  { wch: 26 }, // Email
  { wch: 18 }, // Phone
  { wch: 10 }  // Room
];

const workbook = xlsx.utils.book_new();
xlsx.utils.book_append_sheet(workbook, worksheet, "Students");

const outputPathRoot = path.join(__dirname, "..", "sample_student_data.xlsx");
const outputPathBackend = path.join(__dirname, "sample_student_data.xlsx");

xlsx.writeFile(workbook, outputPathRoot);
xlsx.writeFile(workbook, outputPathBackend);

console.log("Successfully generated multi-tier student dataset with B.Tech, Degree, Intermediate, and SSC at:", outputPathRoot);
