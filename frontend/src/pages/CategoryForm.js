import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import profileUtils from "./profile";

const CategoryForm = ({ user, onComplete }) => {
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState(
    user?.email ? localStorage.getItem(`${user.email}-selectedCategory`) || null : null
  );
  const [formData, setFormData] = useState({});
  const [popup, setPopup] = useState({ show: false, message: "" });

  const categoryFields = {
    "High School": [
      "classGrade",
      "stream",
      "skillsSubjectsInterest",
      "achievementsExtracurricular",
      "smallTermGoal",
      "longTermGoal"
    ],
    College: [
      "degree",
      "semester",
      "majorSpecialization",
      "skillsAreasInterest",
      "smallTermGoal",
      "longTermGoal",
      "projectsInternships"
    ],
    Experience: [
      "companyName",
      "roleJobTitle",
      "skillsCompetencies",
      "yearsOfExperience",
      "keyAchievementsProjects",
      "dreamCompany",
      "dreamRole"
    ],
  };

  const handleCategoryClick = (cat) => {
    setSelectedCategory(cat);
    setFormData({});

    if (user?.email) {
      localStorage.setItem(`${user.email}-selectedCategory`, cat);
      // Set userType
      localStorage.setItem(
        `${user.email}-userType`,
        cat === "High School" || cat === "College" ? "Fresher" : "Experienced"
      );
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const fields = categoryFields[selectedCategory];
    const allFilled = fields.every((f) => formData[f]?.trim());

    if (!allFilled) {
      setPopup({ show: true, message: "⚠️ Please fill all fields before saving." });
      return;
    }

    const safeUser = {
      name: user?.name || user?.displayName || "User",
      email: user?.email || "unknown@example.com",
      uid: user?.uid || null,
    };

    // Save profile
    profileUtils.saveProfile({
      email: safeUser.email,
      username: safeUser.email ? safeUser.email.split("@")[0] : safeUser.name,
      selectedCategory,
      userType: localStorage.getItem(`${safeUser.email}-userType`),
      formData,
      isOnboarded: true,
    });

    // Save form data for Chatbot
    localStorage.setItem(`chatbot_formData_${safeUser.email}`, JSON.stringify(formData));

    if (onComplete) onComplete(selectedCategory);

    // Navigate to dashboard
    navigate("/dashboard", {
      state: {
        user: safeUser,
        category: selectedCategory,
        formData,
        defaultTab: "chatbot",
      },
    });
  };

  const renderInput = (label, name) => (
    <div key={name} style={{ marginBottom: "12px", textAlign: "left" }}>
      <label style={{ fontWeight: "600", marginBottom: "6px", display: "block" }}>{label}</label>
      <input
        type="text"
        name={name}
        value={formData[name] || ""}
        onChange={handleChange}
        style={inputStyle}
        required
      />
    </div>
  );

  const renderForm = () => {
    const fields = categoryFields[selectedCategory];
    return (
      <form style={formContainer} onSubmit={handleSubmit}>
        <h2 style={{ textAlign: "center", marginBottom: "20px", color: "#ff6600" }}>
          As you chose <b>{selectedCategory}</b>, fill the form below.
        </h2>
        {fields.map((field) => {
          const label = field
            .replace(/([A-Z])/g, " $1")
            .replace(/^./, (str) => str.toUpperCase());
          return renderInput(label, field);
        })}
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: "20px" }}>
          <button type="button" style={submitBtn} onClick={() => setSelectedCategory(null)}>Back</button>
          <button type="submit" style={submitBtn}>Save & Continue</button>
        </div>
      </form>
    );
  };

  return (
    <div style={pageStyle}>
      <div style={contentContainer}>
        {!selectedCategory ? (
          <>
            <h1 style={headingStyle}>Hi {user?.name || user?.displayName || "User"}, Select Category</h1>
            <div style={boxesContainer}>
              {["High School", "College", "Experience"].map((cat) => (
                <div
                  key={cat}
                  onClick={() => handleCategoryClick(cat)}
                  style={{ ...boxStyle, background: "linear-gradient(135deg, #ff9966, #ffb366)" }}
                >
                  {cat}
                </div>
              ))}
            </div>
          </>
        ) : (
          renderForm()
        )}
      </div>

      {popup.show && (
        <div style={popupOverlay}>
          <div style={popupBox}>
            <p>{popup.message}</p>
            <button style={popupBtn} onClick={() => setPopup({ show: false, message: "" })}>OK</button>
          </div>
        </div>
      )}
    </div>
  );
};

// ---------------- Styles ----------------
const pageStyle = { minHeight:"100vh", display:"flex", alignItems:"center", justifyContent:"center", padding:"40px 20px" };
const contentContainer = { textAlign:"center", width:"100%", maxWidth:"800px" };
const headingStyle = { color:"white", fontSize:"40px", fontWeight:"700", marginBottom:"30px" };
const boxesContainer = { display:"flex", justifyContent:"center", gap:"25px", flexWrap:"wrap" };
const boxStyle = { padding:"40px", width:"180px", cursor:"pointer", borderRadius:"15px", color:"white", fontWeight:"bold", textAlign:"center", boxShadow:"0 5px 12px rgba(0,0,0,0.2)", transition:"0.3s" };
const formContainer = { background:"#fff", borderRadius:"16px", boxShadow:"0 8px 30px rgba(0,0,0,0.15)", padding:"30px", maxWidth:"650px", width:"100%" };
const inputStyle = { padding:"12px", width:"100%", borderRadius:"10px", border:"1px solid #ddd", backgroundColor:"#fafafa" };
const submitBtn = { padding:"12px 25px", background:"#ff6600", color:"white", fontWeight:"bold", border:"none", borderRadius:"25px", cursor:"pointer" };
const popupOverlay = { position:"fixed", top:0,left:0,right:0,bottom:0, background:"rgba(0,0,0,0.5)", display:"flex", justifyContent:"center", alignItems:"center", zIndex:9999 };
const popupBox = { background:"#fff", padding:"30px", borderRadius:"15px", textAlign:"center", minWidth:"300px" };
const popupBtn = { marginTop:"20px", padding:"10px 25px", background:"#ff6600", color:"white", border:"none", borderRadius:"10px", cursor:"pointer" };

export default CategoryForm;
