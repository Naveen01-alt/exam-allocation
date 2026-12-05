import React, { useState, useEffect } from "react";
import "./Profile.css";
import { 
  FaEnvelope, 
  FaPhoneAlt, 
  FaIdCard, 
  FaGraduationCap, 
  FaBook, 
  FaCalendarAlt,
  FaEdit,
  FaSpinner
} from "react-icons/fa";

const Profile = () => {
  const [studentData, setStudentData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showContactPopup, setShowContactPopup] = useState(false);
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactSaving, setContactSaving] = useState(false);
  const [contactError, setContactError] = useState("");

  useEffect(() => {
    const fetchProfileData = async () => {
      try {
        const userStr = localStorage.getItem("currentUser");
        if (!userStr) {
          setLoading(false);
          return;
        }

        const currentUser = JSON.parse(userStr);
        const myHallTicket = currentUser.hallTicket || currentUser.username || currentUser.id;

        const response = await fetch(`http://localhost:5000/api/students/${myHallTicket}`);
        
        if (response.ok) {
          const backendProfile = await response.json();
          const nameToUse = backendProfile.Name && backendProfile.Name !== "N/A" ? backendProfile.Name : (currentUser.name || "Student Name");
          
          const profileData = {
            name: nameToUse,
            rollNumber: backendProfile.HallTicket,
            educationLevel: backendProfile.EducationLevel || currentUser.educationLevel || "B.Tech",
            yearOfStudy: backendProfile.YearOfStudy || currentUser.yearOfStudy || "1st Year",
            department: backendProfile.Branch !== "N/A" ? backendProfile.Branch : (currentUser.branch || "Computer Science & Engineering"),
            email: backendProfile.Email || currentUser.email || `${backendProfile.HallTicket.toLowerCase()}@university.edu`,
            phone: backendProfile.Phone || currentUser.phone || "+91-XXXXXXXXXX",
            room: backendProfile.Room || "LH-101",
            seat: backendProfile.SeatNumber || "R1-B1-L",
            batch: `${new Date().getFullYear()} - ${new Date().getFullYear() + 4}`,
            avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(nameToUse)}&background=4F46E5&color=fff&size=256&font-size=0.33`
          };

          setStudentData(profileData);

          const emailMissing = !profileData.email || profileData.email.includes("XXXXXXXX") || profileData.email.trim() === "";
          const phoneMissing = !profileData.phone || profileData.phone.includes("XXXXXXXX") || profileData.phone.trim() === "";
          if (emailMissing || phoneMissing) {
            setShowContactPopup(true);
          }
        } else {
          const profileData = {
            name: currentUser.name || "Student Name",
            rollNumber: myHallTicket || "N/A",
            educationLevel: currentUser.educationLevel || "B.Tech",
            yearOfStudy: currentUser.yearOfStudy || "1st Year",
            department: currentUser.branch || "Computer Science",
            email: currentUser.email || "student@university.edu",
            phone: currentUser.phone || "+91-XXXXXXXXXX",
            room: "LH-101",
            seat: "R1-B1-L",
            batch: `${new Date().getFullYear()} - ${new Date().getFullYear() + 4}`,
            avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(currentUser.name || 'Student')}&background=4F46E5&color=fff&size=256`
          };

          setStudentData(profileData);

          const emailMissing = !profileData.email || profileData.email.includes("XXXXXXXX") || profileData.email.trim() === "";
          const phoneMissing = !profileData.phone || profileData.phone.includes("XXXXXXXX") || profileData.phone.trim() === "";
          if (emailMissing || phoneMissing) {
            setShowContactPopup(true);
          }
        }
      } catch (err) {
        console.error("Error fetching profile:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchProfileData();
  }, []);

  const handleContactSave = async () => {
    setContactError("");

    if (!contactEmail.trim() && !contactPhone.trim()) {
      setContactError("Please fill in your email or mobile number.");
      return;
    }

    if (contactEmail.trim()) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(contactEmail.trim())) {
        setContactError("Please enter a valid email address.");
        return;
      }
    }

    if (contactPhone.trim()) {
      const phoneRegex = /^[+]?[\d\s-]{10,15}$/;
      if (!phoneRegex.test(contactPhone.trim())) {
        setContactError("Please enter a valid mobile number (10-15 digits).");
        return;
      }
    }

    setContactSaving(true);

    const emailToSave = contactEmail.trim() || studentData?.email || "";
    const phoneToSave = contactPhone.trim() || studentData?.phone || "";

    // 1. Immediately update local state & localStorage so user is NEVER blocked
    setStudentData((prev) => ({
      ...prev,
      email: emailToSave,
      phone: phoneToSave
    }));

    const userStr = localStorage.getItem("currentUser");
    if (userStr) {
      try {
        const currentUser = JSON.parse(userStr);
        currentUser.email = emailToSave;
        currentUser.phone = phoneToSave;
        localStorage.setItem("currentUser", JSON.stringify(currentUser));
      } catch (e) {
        console.log("Local storage update note:", e);
      }
    }

    // 2. Sync with backend server
    try {
      const hallTicket = studentData?.rollNumber || (userStr ? JSON.parse(userStr).hallTicket : "");
      if (hallTicket && hallTicket !== "N/A") {
        await fetch(`http://localhost:5000/api/students/update-contact/${hallTicket}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: emailToSave,
            phone: phoneToSave
          })
        });
      }
    } catch (err) {
      console.log("Backend offline or syncing locally:", err);
    } finally {
      setContactSaving(false);
      setShowContactPopup(false);
    }
  };

  if (loading) {
    return (
      <div className="page-container flex-center">
        <FaSpinner className="spinner-icon" />
        <p className="loading-text">Loading your profile...</p>
      </div>
    );
  }

  if (!studentData) {
    return (
      <div className="page-container flex-center">
        <h2>Profile Not Found</h2>
        <p>Please log in to view your profile.</p>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header profile-header-animate">
        <div>
          <h1 className="page-title">My Academic Profile</h1>
          <p className="page-subtitle">Verified candidate credentials for examination eligibility</p>
        </div>
        <button className="primary-btn glow-effect">
          <FaEdit /> Edit Details
        </button>
      </div>

      <div className="profile-grid">
        {/* Left Column: Identity Card */}
        <div className="card profile-identity-card float-animate">
          <div className="avatar-wrapper">
            <div className="avatar-ring"></div>
            <img src={studentData.avatar} alt="Profile Avatar" className="profile-avatar-large" />
          </div>
          <h2 className="student-name">{studentData.name}</h2>
          <span className="student-badge">{studentData.educationLevel} Candidate</span>
          
          <div className="identity-details">
            <div className="detail-item">
              <div className="icon-wrapper">
                <FaIdCard className="detail-icon" />
              </div>
              <div className="detail-text">
                <label>Roll Number / Hall Ticket</label>
                <p>{studentData.rollNumber}</p>
              </div>
            </div>
            <div className="detail-item">
              <div className="icon-wrapper">
                <FaGraduationCap className="detail-icon" />
              </div>
              <div className="detail-text">
                <label>Program / Level</label>
                <p>{studentData.educationLevel}</p>
              </div>
            </div>
            <div className="detail-item">
              <div className="icon-wrapper">
                <FaCalendarAlt className="detail-icon" />
              </div>
              <div className="detail-text">
                <label>Year of Studying</label>
                <p>{studentData.yearOfStudy}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Detailed Information */}
        <div className="card profile-info-card slide-up-animate">
          <h3 className="card-title">Academic & Contact Information</h3>
          <div className="info-grid">
            
            <div className="info-group">
              <div className="info-icon-wrapper blue-gradient">
                <FaGraduationCap className="info-icon" />
              </div>
              <div className="info-content">
                <label>Course / Program</label>
                <p>{studentData.educationLevel}</p>
              </div>
            </div>

            <div className="info-group">
              <div className="info-icon-wrapper purple-gradient">
                <FaCalendarAlt className="info-icon" />
              </div>
              <div className="info-content">
                <label>Year of Study</label>
                <p>{studentData.yearOfStudy}</p>
              </div>
            </div>

            <div className="info-group">
              <div className="info-icon-wrapper blue-gradient">
                <FaBook className="info-icon" />
              </div>
              <div className="info-content">
                <label>Branch / Stream</label>
                <p>{studentData.department}</p>
              </div>
            </div>

            <div className="info-group">
              <div className="info-icon-wrapper green-gradient">
                <FaEnvelope className="info-icon" />
              </div>
              <div className="info-content">
                <label>Official Email</label>
                <p className="truncate-text" title={studentData.email}>{studentData.email}</p>
              </div>
            </div>

            <div className="info-group">
              <div className="info-icon-wrapper orange-gradient">
                <FaPhoneAlt className="info-icon" />
              </div>
              <div className="info-content">
                <label>Mobile Number (SMS)</label>
                <p>{studentData.phone}</p>
              </div>
            </div>

            <div className="info-group">
              <div className="info-icon-wrapper red-gradient">
                <FaIdCard className="info-icon" />
              </div>
              <div className="info-content">
                <label>Allocated Exam Room & Desk</label>
                <p>{studentData.room} &bull; {studentData.seat}</p>
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* Contact Info Popup */}
      {showContactPopup && (
        <div className="contact-popup-overlay">
          <div className="contact-popup-card">
            <button 
              type="button" 
              className="contact-popup-close-btn"
              onClick={() => setShowContactPopup(false)}
              title="Close popup"
            >
              &times;
            </button>
            <div className="contact-popup-header">
              <h2>📱 Update Your Contact Details</h2>
              <p>To receive instant examination updates via Email &amp; SMS, please provide your verified contact information.</p>
            </div>
            <div className="contact-popup-form">
              {contactError && (
                <div className="contact-popup-error">{contactError}</div>
              )}
              <div className="contact-popup-field">
                <label htmlFor="contactEmail">
                  <FaEnvelope style={{ marginRight: "8px" }} />
                  Gmail / Email Address
                </label>
                <input
                  type="email"
                  id="contactEmail"
                  className="contact-popup-input"
                  placeholder="yourname@gmail.com"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  autoFocus
                />
              </div>
              <div className="contact-popup-field">
                <label htmlFor="contactPhone">
                  <FaPhoneAlt style={{ marginRight: "8px" }} />
                  Mobile Number
                </label>
                <input
                  type="tel"
                  id="contactPhone"
                  className="contact-popup-input"
                  placeholder="+91-9876543210"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                />
              </div>
              <button
                type="button"
                className="contact-popup-btn"
                onClick={handleContactSave}
                disabled={contactSaving}
              >
                {contactSaving ? (
                  <>
                    <FaSpinner className="spinner-icon" style={{ marginRight: "8px" }} />
                    Saving...
                  </>
                ) : (
                  "Save & Continue"
                )}
              </button>
              <button
                type="button"
                className="contact-popup-skip-btn"
                onClick={() => setShowContactPopup(false)}
              >
                Skip for Now &amp; Continue to Dashboard &rarr;
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Contact Popup Styles */}
      <style>{`
        .contact-popup-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.6);
          backdrop-filter: blur(6px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 9999;
          animation: fadeInOverlay 0.3s ease;
        }

        @keyframes fadeInOverlay {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        .contact-popup-card {
          position: relative;
          background: #ffffff;
          border-radius: 20px;
          padding: 40px 36px;
          max-width: 460px;
          width: 90%;
          box-shadow: 0 25px 60px rgba(0, 0, 0, 0.3);
          animation: slideUpPopup 0.4s ease;
        }

        .contact-popup-close-btn {
          position: absolute;
          top: 14px;
          right: 18px;
          background: none;
          border: none;
          font-size: 1.8rem;
          color: #94a3b8;
          cursor: pointer;
          line-height: 1;
          transition: color 0.15s;
        }

        .contact-popup-close-btn:hover {
          color: #1e293b;
        }

        .contact-popup-skip-btn {
          display: block;
          width: 100%;
          background: none;
          border: none;
          color: #64748b;
          font-size: 0.84rem;
          font-weight: 600;
          margin-top: 12px;
          cursor: pointer;
          text-align: center;
          padding: 8px;
          transition: color 0.15s;
        }

        .contact-popup-skip-btn:hover {
          color: #4f46e5;
          text-decoration: underline;
        }

        @keyframes slideUpPopup {
          from {
            opacity: 0;
            transform: translateY(40px) scale(0.95);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        .contact-popup-header {
          text-align: center;
          margin-bottom: 28px;
        }

        .contact-popup-header h2 {
          font-size: 1.5rem;
          font-weight: 700;
          color: #1e293b;
          margin: 0 0 10px 0;
        }

        .contact-popup-header p {
          font-size: 0.9rem;
          color: #64748b;
          line-height: 1.5;
          margin: 0;
        }

        .contact-popup-form {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .contact-popup-error {
          background: #fef2f2;
          color: #dc2626;
          border: 1px solid #fecaca;
          border-radius: 10px;
          padding: 10px 14px;
          font-size: 0.85rem;
          text-align: center;
        }

        .contact-popup-field {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .contact-popup-field label {
          font-size: 0.85rem;
          font-weight: 600;
          color: #374151;
          display: flex;
          align-items: center;
        }

        .contact-popup-input {
          width: 100%;
          padding: 12px 16px;
          border: 2px solid #e2e8f0;
          border-radius: 12px;
          font-size: 1rem;
          color: #1e293b;
          outline: none;
          transition: border-color 0.2s ease, box-shadow 0.2s ease;
          box-sizing: border-box;
        }

        .contact-popup-input:focus {
          border-color: #4F46E5;
          box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.15);
        }

        .contact-popup-input::placeholder {
          color: #94a3b8;
        }

        .contact-popup-btn {
          width: 100%;
          padding: 14px;
          background: linear-gradient(135deg, #4F46E5, #7C3AED);
          color: #ffffff;
          border: none;
          border-radius: 12px;
          font-size: 1rem;
          font-weight: 700;
          cursor: pointer;
          transition: transform 0.2s ease, box-shadow 0.2s ease;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-top: 4px;
        }

        .contact-popup-btn:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 8px 24px rgba(79, 70, 229, 0.4);
        }

        .contact-popup-btn:disabled {
          opacity: 0.7;
          cursor: not-allowed;
        }
      `}</style>
    </div>
  );
};

export default Profile;
