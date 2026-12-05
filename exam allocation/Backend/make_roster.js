const XLSX = require('xlsx');
const path = require('path');

const candidates = [
  {
    'HallTicket': '23K91A6743',
    'Name': 'K. Sai Teja',
    'CollegeName': 'TKR College of Engineering and Technology',
    'EducationLevel': 'B.Tech',
    'YearOfStudy': '2nd Year',
    'Branch': 'Computer Science & Engineering',
    'Email': '23k91a6743@tkrcet.com',
    'Phone': '+91 6302245284',
    'ExamShift': 'Morning Session (09:00 AM - 12:00 PM)',
    'ExamCenter': 'Campus Main Complex - Hall 101'
  },
  {
    'HallTicket': '23K91A6701',
    'Name': 'A. Rahul Varma',
    'CollegeName': 'TKR College of Engineering and Technology',
    'EducationLevel': 'B.Tech',
    'YearOfStudy': '2nd Year',
    'Branch': 'Computer Science & Engineering',
    'Email': '23k91a6701@tkrcet.com',
    'Phone': '+91 9876543210',
    'ExamShift': 'Morning Session (09:00 AM - 12:00 PM)',
    'ExamCenter': 'Campus Main Complex - Hall 101'
  },
  {
    'HallTicket': '23K91A6715',
    'Name': 'B. Sneha Reddy',
    'CollegeName': 'TKR College of Engineering and Technology',
    'EducationLevel': 'B.Tech',
    'YearOfStudy': '2nd Year',
    'Branch': 'Artificial Intelligence & ML',
    'Email': 'sneha.reddy@gmail.com',
    'Phone': '+91 9848022338',
    'ExamShift': 'Morning Session (09:00 AM - 12:00 PM)',
    'ExamCenter': 'Campus Main Complex - Hall 101'
  },
  {
    'HallTicket': '22K91A0412',
    'Name': 'Ch. Vikram Kumar',
    'CollegeName': 'TKR College of Engineering and Technology',
    'EducationLevel': 'B.Tech',
    'YearOfStudy': '3rd Year',
    'Branch': 'Electronics & Communication',
    'Email': 'vikram.ch@gmail.com',
    'Phone': '+91 9123456789',
    'ExamShift': 'Morning Session (09:00 AM - 12:00 PM)',
    'ExamCenter': 'Campus Main Complex - Hall 102'
  },
  {
    'HallTicket': 'DEG202401',
    'Name': 'G. Naveen Kumar',
    'CollegeName': 'Bhavans Vivekananda Degree College',
    'EducationLevel': 'Degree',
    'YearOfStudy': '2nd Year',
    'Branch': 'B.Sc Computer Science',
    'Email': 'naveen.g@bhavans.ac.in',
    'Phone': '+91 9988776655',
    'ExamShift': 'Morning Session (09:00 AM - 12:00 PM)',
    'ExamCenter': 'Degree Science Block - Room 201'
  },
  {
    'HallTicket': 'DEG202402',
    'Name': 'M. Divya Sree',
    'CollegeName': 'Bhavans Vivekananda Degree College',
    'EducationLevel': 'Degree',
    'YearOfStudy': '3rd Year',
    'Branch': 'B.Com Computers',
    'Email': 'divya.sree@gmail.com',
    'Phone': '+91 9876501234',
    'ExamShift': 'Afternoon Session (02:00 PM - 05:00 PM)',
    'ExamCenter': 'Commerce Block - Room 202'
  },
  {
    'HallTicket': 'INT24MPC089',
    'Name': 'P. Karthik Reddy',
    'CollegeName': 'Narayana Junior College',
    'EducationLevel': 'Intermediate',
    'YearOfStudy': '2nd Year',
    'Branch': 'MPC (Maths, Physics, Chemistry)',
    'Email': 'karthik.p@narayanagroup.com',
    'Phone': '+91 9440123456',
    'ExamShift': 'Morning Session (09:00 AM - 12:00 PM)',
    'ExamCenter': 'Central Block - Hall 301'
  },
  {
    'HallTicket': 'SSC2024981',
    'Name': 'V. Tarun Aditya',
    'CollegeName': 'St. Pauls High School',
    'EducationLevel': 'SSC',
    'YearOfStudy': '10th Standard',
    'Branch': 'General SSC Board',
    'Email': 'tarun.aditya@gmail.com',
    'Phone': '+91 9000123456',
    'ExamShift': 'Morning Session (09:30 AM - 12:15 PM)',
    'ExamCenter': 'Junior Wing - Room 01'
  },
  {
    'HallTicket': 'TS24EAM10982',
    'Name': 'R. Manoj Varma',
    'CollegeName': 'TS EAMCET 2024 Engineering',
    'EducationLevel': 'Competitive Exam',
    'YearOfStudy': 'Entrance Aspirant',
    'Branch': 'Engineering & Agriculture Stream',
    'Email': 'manoj.varma24@gmail.com',
    'Phone': '+91 9652011223',
    'ExamShift': 'Shift 1 (09:00 AM - 12:00 PM)',
    'ExamCenter': 'iON Digital Zone - Hall A'
  },
  {
    'HallTicket': 'JEE2024MN0541',
    'Name': 'N. Akhil Kumar',
    'CollegeName': 'JEE Main 2024 (NTA)',
    'EducationLevel': 'Competitive Exam',
    'YearOfStudy': 'Entrance Aspirant',
    'Branch': 'Paper 1 (B.E./B.Tech)',
    'Email': 'akhil.jee2024@gmail.com',
    'Phone': '+91 9553012345',
    'ExamShift': 'Shift 1 (09:00 AM - 12:00 PM)',
    'ExamCenter': 'iON Digital Zone - Hall B'
  }
];

const wb = XLSX.utils.book_new();
const ws = XLSX.utils.json_to_sheet(candidates);

ws['!cols'] = [
  { wch: 16 }, // HallTicket
  { wch: 22 }, // Name
  { wch: 42 }, // CollegeName
  { wch: 18 }, // EducationLevel
  { wch: 20 }, // YearOfStudy
  { wch: 32 }, // Branch
  { wch: 30 }, // Email
  { wch: 18 }, // Phone
  { wch: 38 }, // ExamShift
  { wch: 36 }  // ExamCenter
];

XLSX.utils.book_append_sheet(wb, ws, 'Students_Roster');

const rootPath = path.join(__dirname, '..', 'student_exam_roster.xlsx');
const samplePath = path.join(__dirname, '..', 'sample_student_data.xlsx');
const backendPath = path.join(__dirname, 'sample_student_data.xlsx');
const publicPath = path.join(__dirname, '..', 'frontend', 'public', 'student_template.xlsx');

XLSX.writeFile(wb, rootPath);
XLSX.writeFile(wb, samplePath);
XLSX.writeFile(wb, backendPath);
try {
  XLSX.writeFile(wb, publicPath);
} catch (e) {}

console.log('SUCCESS: Generated 10 student roster Excel files:');
console.log('File 1:', rootPath);
console.log('File 2:', samplePath);
console.log('Total students:', candidates.length);
