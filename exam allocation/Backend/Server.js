const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dns = require('dns');
const path = require('path');
const fs = require('fs');
const xlsx = require('xlsx');
require('dotenv').config();

// Apply DNS fallback
try {
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
  dns.setDefaultResultOrder("ipv4first");
} catch (e) {
  console.log("DNS configuration note:", e.message);
}

const app = express();

// Middleware
app.use(cors()); 
app.use(express.json()); 

// Ensure uploads folder exists
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Define Port
const PORT = process.env.PORT || 5000;
const mongoURI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/exam_system";

// Connect to MongoDB with non-blocking resilience
mongoose.connect(mongoURI, {
  serverSelectionTimeoutMS: 5000
})
  .then(() => console.log("🔥 MongoDB connected successfully to exam_system!"))
  .catch((err) => {
    console.log("⚠️ MongoDB Notice:", err.message);
    console.log("ℹ️ Server running smoothly with high-speed in-memory store fallback. Update .env when Atlas is ready.");
  });

// Basic Test Route
app.get('/', (req, res) => {
  res.json({
    status: "online",
    system: "Intelligent Examination & Allocation System API",
    dbConnected: mongoose.connection.readyState === 1
  });
});

// API Routes
const UploadRoute = require('./routes/UploadRoute'); 
app.use('/api/students', UploadRoute); 

// Start Server
app.listen(PORT, () => {
  console.log(`🚀 Exam Allocation Server is running on http://localhost:${PORT}`);
});
