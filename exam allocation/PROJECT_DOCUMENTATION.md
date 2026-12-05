# Intelligent Examination & Seating Allocation System — Project Documentation

## 1. Project Overview & Goal

The **Intelligent Examination & Seating Allocation System** is a full-stack web application designed to automate, organize, and simplify examination management for educational institutions (Engineering, Degree, Intermediate, SSC, and Competitive Exams).

### Primary Goals
- **Eliminate Manual Seating Errors:** Replace error-prone manual spreadsheet/paper seating charts with automated, conflict-free bench and desk assignment.
- **Prevent Malpractice (Anti-Cheating):** Automatically interleave Question Paper Sets (**Set A, Set B, Set C, Set D**) and separate candidates from the same branch/stream when assigning Left (`L`) and Right (`R`) desks.
- **Centralized Exam Records Management:** Group candidates under clear **Examination Record Collections** (supporting both **Regular** and **Supply** exams) with full in-place editing, unseating, and deletion controls.
- **Seamless Student Experience:** Provide students with an interactive **3D Classroom Seating Locator**, verified **Academic Profile**, and a dynamic, printable **Digital Hall Ticket**.

---

## 2. System Architecture & Tech Stack

### Frontend (`/frontend`)
- **Framework:** React (`^19.2.8`) with React Router DOM (`^7.18.1`)
- **UI & Icons:** Custom responsive CSS3 layouts + `react-icons` (`^5.7.0`)
- **Spreadsheet Parsing:** `xlsx` (`^0.18.5`) for sample template generation and client-side preview
- **Port:** `http://localhost:3000`

### Backend (`/Backend`)
- **Runtime & Framework:** Node.js + Express (`^5.2.1`)
- **Database:** MongoDB via Mongoose (`^9.9.1`) with an automatic **high-speed in-memory store fallback** when MongoDB is unavailable
- **File Handling & Excel Processing:** `multer` (`^2.2.0`) + `xlsx` (`^0.18.5`)
- **Environment & CORS:** `dotenv` (`^17.4.2`), `cors` (`^2.8.6`)
- **Port:** `http://localhost:5000`

---

## 3. How the System Works (End-to-End Workflow)

1. **Roster Upload (Admin):**
   - The Admin logs into the **Command Dashboard** (`/admin`), enters the **College/School Name**, **Course/Education Level**, **Year of Study**, **Department/Branch**, **Examination Name**, and **Exam Type** (`Regular` or `Supply`).
   - The Admin uploads an `.xlsx` student roster file. Uploading a new roster cleanly replaces previous records to prevent ghost/duplicate candidates.
2. **Automated Seating Allocation (Admin):**
   - From **Seating Allocation** (`/admin/seatallocation`), the Admin triggers **Auto-Allocate**.
   - The backend distributes students across configured Examination Halls (e.g., *Digital Lab 101*, *Digital Lab 102*, *Hall 201 (Main)*, *Hall 202 (Annex)*), assigning each student a **Row**, **Bench (1–15)**, **Desk Position (`Left` / `Right`)**, **Seat Code** (e.g., `B1-L`, `B1-R`), and an interleaved **Paper Set** (`Set A`–`Set D`).
3. **Record Review, Editing & Attendance (Admin):**
   - Admins view all candidates grouped under **Examination Record Collections**, inspect individual rooms via the **3D Room Desk Map**, toggle live attendance (`Present`, `Absent`, `Malpractice`), or edit/unseat/delete any candidate or entire exam record.
4. **Student Verification & Seating Lookup (Student):**
   - Students log in at `/login` using their **Hall Ticket Number** (e.g., `23K91A6743`).
   - If contact details are missing, a prompt collects/updates their Email and Mobile Number (`PUT /api/students/update-contact/:hallTicket`).
   - Students can immediately view their **Academic Profile**, locate their exact desk in the **15-bench 3D Classroom Preview**, and print/verify their **Digital Hall Ticket**.

---

## 4. Core Functionalities & Features

### A. Admin Portal (`/admin`)

1. **Command Dashboard (`frontend/src/Pages/Admin/AdminDashboard.jsx`)**
   - **Excel Roster Uploader:** Supports `.xlsx` uploads with dynamic metadata injection (`CollegeName`, `EducationLevel`, `YearOfStudy`, `Branch`, `ExamName`, `ExamType`).
   - **Sample Template Generator:** One-click download of a properly formatted `.xlsx` roster template.
   - **Live Spreadsheet Editor:** View uploaded candidates directly in an editable table—modify `Room`, `Desk Code`, or `Paper Set` inline, or **Unseat** / **Delete** individual rows.

2. **Examination Records & Seating Allocation (`frontend/src/Pages/Admin/StudentAllocation.jsx`)**
   - **All Exam Records View (Default):** Groups candidates by **Examination Name & Type (`Regular` / `Supply`)**. Each exam card displays:
     - Institution, Education Level, Candidate Count, and Seated Count.
     - Room-by-room breakdown chips (e.g., *Digital Lab 101: 5 Desks*) and Paper Set distribution (`Set A`–`Set D`).
     - Exam-level actions: **Auto-Allocate**, **Clear Seating** (moves exam candidates back to pending), and **Delete Exam**.
   - **Room Desk Map View:** Interactive visual layout of 15 benches per hall (30 desks: `B1-L` to `B15-R`) with quick **Edit**, **Unseat**, and **Attendance Toggle** buttons on every occupied desk card.
   - **Master Roster & Pending Queue Views:** Consolidated searchable/filterable table of all candidates and a dedicated queue for unallocated students.
   - **In-Place Seating Edit Modal:** Modify a student's assigned Hall, Bench (`1–15`), Seat Position (`Left`/`Right`), Desk Code, Paper Set, or Exam Type (`Regular`/`Supply`).
   - **Printable Seating Dossier:** Print-ready (`Ctrl+P` / button) hall-wise seating plan with invigilator signature columns.

3. **Manage Halls (`frontend/src/Pages/Admin/Halls.jsx`)**
   - View and manage examination halls and their seating capacities.

---

### B. Student Portal (`/student`)

1. **Login & Contact Verification (`frontend/src/Pages/Login/Login.jsx`)**
   - Role-based login for **Students** (using Hall Ticket) and **Admins**.
   - First-time contact verification popup on Profile to ensure Email and Phone are synced for exam alerts.

2. **My Academic Profile (`frontend/src/Pages/Student/Profile/Profile.jsx`)**
   - Displays verified Hall Ticket, Name, Education Level, Year of Study, Department/Branch, Allocated Room, Seat Code, Email, and Phone.

3. **My Seating — 3D Classroom Locator (`frontend/src/Pages/Student/Seating/Seating.jsx`)**
   - Displays Examination Center, Shift Timing, Assigned Hall, Exact Seating Position (e.g., *Row 2, Bench 9 • Left Desk*), Seat Code (`B9-L`), and Paper Set.
   - **Full 15-Bench 3D Classroom Map:** Renders Rows 1–3 (`B1`–`B15`) with a highlighted beacon on the student's exact assigned desk relative to the **Blackboard & Invigilator Stage** and **Main Entrance**.

4. **Digital Hall Ticket (`frontend/src/Pages/Student/Hallticket/Hallticket.jsx`)**
   - Dynamic header reflecting the student's **College/Institution**, **Examination Name**, and **Exam Type (`Regular` / `Supply`)** badge.
   - Displays Candidate Photo/Initials, **QR Code** for verification, Hall & Desk details, Question Paper Set, and Exam Schedule table with Invigilator Signature column.

---

## 5. Backend API Reference (`/api/students`)

All routes are mounted under `/api/students` in `Backend/Server.js` via `Backend/routes/UploadRoute.js`:

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/students` | Fetch all registered students/candidates |
| `GET` | `/api/students/:hallTicket` | Fetch an individual student by Hall Ticket |
| `POST` | `/api/students/upload` | Upload `.xlsx` roster (clears old data & inserts new batch) |
| `PUT` | `/api/students/student/:hallTicket` | Update student details, seating (`Room`, `Bench`, `SeatNumber`, `PaperSet`, `ExamType`), or `Attendance` |
| `DELETE` | `/api/students/student/:hallTicket` | Permanently delete a candidate record |
| `POST` | `/api/students/unallocate-student/:hallTicket` | Remove seating assignment (`Room: "TBD"`, `SeatNumber: "TBD"`) |
| `DELETE` | `/api/students/exam/:examName` | Delete an entire examination collection and its candidates |
| `POST` | `/api/students/unallocate-exam/:examName` | Clear seating for all candidates in a specific exam |
| `POST` | `/api/students/allocate` | Run automated anti-cheating seating & paper set allocation across halls |
| `POST` | `/api/students/reset-allocation` | Reset seating allocations globally |
| `PUT` | `/api/students/bulk-update` | Bulk update candidate records |
| `PUT` | `/api/students/update-contact/:hallTicket` | Update student's own Email & Phone |
| `PUT` | `/api/students/attendance/:hallTicket` | Update candidate attendance status |
| `POST` | `/api/students/login` | Authenticate student or admin login |
| `POST` | `/api/students/register` | Register a new candidate |
| `GET` | `/api/students/halls` | List available halls and occupancy |
| `GET` | `/api/students/hall/:roomName` | Get candidates seated in a specific hall |
| `GET` | `/api/students/exams` | List examination summaries |
| `GET` | `/api/students/summary` | Get overall system allocation statistics |
| `POST` | `/api/students/notify` | Trigger exam notifications to candidates |

---

## 6. Project Folder Structure

```text
exam allocation/
├── Backend/
│   ├── models/
│   │   └── Student.js              # Mongoose Student & Seating Schema
│   ├── routes/
│   │   └── UploadRoute.js          # All REST APIs (Upload, Allocate, Edit, Delete, Auth)
│   ├── Server.js                   # Express server + MongoDB connection & in-memory fallback
│   ├── generate_sample_excel.js    # Script to generate sample .xlsx student data
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── AdminSidebar/       # Admin portal navigation sidebar
│   │   │   └── StudentSidebar/     # Student portal navigation sidebar
│   │   ├── layouts/
│   │   │   ├── AdminLayout/        # Admin page shell
│   │   │   └── StudentLayout/      # Student page shell
│   │   ├── Pages/
│   │   │   ├── Login/              # Unified Login page
│   │   │   ├── Admin/
│   │   │   │   ├── AdminDashboard.jsx      # Excel upload & inline roster editor
│   │   │   │   ├── StudentAllocation.jsx   # Exam collections, 3D desk map, edit/delete
│   │   │   │   ├── SeatAllocation.css      # Styling for seating grids & exam cards
│   │   │   │   └── Halls.jsx               # Hall management
│   │   │   └── Student/
│   │   │       ├── Profile/Profile.jsx     # Student profile & contact popup
│   │   │       ├── Seating/Seating.jsx     # 3D 15-bench classroom locator
│   │   │       └── Hallticket/Hallticket.jsx # Printable QR hall ticket
│   │   └── App.js                  # Application routing
│   └── package.json
├── sample_student_data.xlsx        # Ready-to-upload sample Excel roster
└── PROJECT_DOCUMENTATION.md        # This documentation file
```

---

## 7. How to Run Locally

1. **Start the Backend Server** (runs on `http://localhost:5000`):
   ```powershell
   node Backend/Server.js
   ```
   *(Connects to MongoDB via `Backend/.env` `MONGO_URI`, or automatically falls back to the in-memory store if MongoDB is offline.)*

2. **Start the Frontend Development Server** (runs on `http://localhost:3000`):
   ```powershell
   cd frontend
   npm start
   ```

3. **Access the Application:**
   - Open `http://localhost:3000` in your browser.
   - **Admin Portal:** `/admin` (Upload Excel, manage Exam Records, run Auto-Allocate, edit/delete seating).
   - **Student Portal:** `/login` (Sign in with a Hall Ticket from your uploaded Excel, e.g., `23K91A6743`).
