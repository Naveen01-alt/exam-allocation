import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import StudentLayout from "./layouts/StudentLayout/StudentLayout";
import AdminLayout from "./layouts/AdminLayout/AdminLayout";
import Login from "./Pages/Login/Login";
import Profile from "./Pages/Student/Profile/Profile";
import Seating from "./Pages/Student/Seating/Seating";
import Hallticket from "./Pages/Student/Hallticket/Hallticket";
import Halls from "./Pages/Admin/Halls";
import ExamRecords from "./Pages/Admin/ExamRecords";
import AdminDashboard from "./Pages/Admin/AdminDashboard";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/student" element={<StudentLayout />}>
          <Route index element={<Navigate to="profile" replace />} />
          <Route path="profile" element={<Profile />} />
          <Route path="myexams" element={<Navigate to="/student/seating" replace />} />
          <Route path="seating" element={<Seating />} />
          <Route path="hallticket" element={<Hallticket />} />
        </Route>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminDashboard />} />
          <Route path="exam-records" element={<ExamRecords />} />
          <Route path="halls" element={<Halls />} />
          <Route path="seatallocation" element={<Navigate to="/admin" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
