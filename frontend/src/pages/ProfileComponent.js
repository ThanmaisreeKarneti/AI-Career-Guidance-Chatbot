// src/pages/ProfileComponent.js
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { loadProfile, saveProfile } from "./profile";

// Predefined avatar images
const predefinedImages = [
  "https://cdn3.iconfinder.com/data/icons/avatars-9/145/Avatar_Cat-1024.png",
  "https://www.shutterstock.com/image-vector/cute-cartoon-turtle-profile-avatar-260nw-2432356425.jpg",
  "https://cdn3.iconfinder.com/data/icons/avatars-9/145/Avatar_Panda-512.png",
];

// Default form templates per category
const defaultForms = {
  "High School": {
    classGrade: "",
    stream: "",
    skillsSubjectsInterest: "",
    achievementsExtracurricular: "",
    smallTermGoal: "",
    longTermGoal: "",
  },
  College: {
    degree: "",
    semester: "",
    majorSpecialization: "",
    skillsAreasInterest: "",
    smallTermGoal: "",
    longTermGoal: "",
    projectsInternships: "",
  },
  Experience: {
    companyName: "",
    roleJobTitle: "",
    skillsCompetencies: "",
    yearsOfExperience: "",
    keyAchievementsProjects: "",
    dreamCompany: "",
    dreamRole: "",
  },
};

const ProfileComponent = ({ user, formState, categoryState }) => {
  const navigate = useNavigate();

  const [localProfile, setLocalProfile] = useState(loadProfile(user?.email));
  const [editableData, setEditableData] = useState({});
  const [profilePic, setProfilePic] = useState(localProfile?.profilePic || null);
  const [showAvatarOptions, setShowAvatarOptions] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(
    localProfile?.selectedCategory || categoryState || "High School"
  );

  // Load profile and form data on mount
  useEffect(() => {
    if (!user?.email) return;

    const loadedProfile = loadProfile(user.email) || {};
    if (loadedProfile.email && !loadedProfile.username) {
      loadedProfile.username = loadedProfile.email.split("@")[0];
    }

    const savedFormData = loadedProfile?.formData || {};
    const initialFormData =
      savedFormData[selectedCategory] ||
      (formState && Object.keys(formState).length > 0
        ? formState
        : defaultForms[selectedCategory] || {});

    setLocalProfile(loadedProfile);
    setEditableData(initialFormData);
    setProfilePic(loadedProfile.profilePic || null);
    setSelectedCategory(loadedProfile.selectedCategory || categoryState || "High School");
  }, [user?.email, categoryState, formState]);

  const displayEmail = localProfile.email || user?.email || "Not available";
  const displayUsername =
    localProfile.username || (displayEmail ? displayEmail.split("@")[0] : "User");

  // Handle editing form fields
  const handleEditChange = (key, value) => {
    setEditableData((prev) => ({ ...prev, [key]: value }));

    setLocalProfile((prevProfile) => {
      const updatedFormData = {
        ...prevProfile.formData,
        [selectedCategory]: { ...prevProfile.formData?.[selectedCategory], [key]: value },
      };
      return { ...prevProfile, formData: updatedFormData };
    });
  };

  // Save form per category
  const handleSaveEdit = () => {
    const updatedProfile = {
      ...localProfile,
      formData: {
        ...localProfile.formData,
        [selectedCategory]: editableData,
      },
      selectedCategory,
      profilePic,
    };
    saveProfile(updatedProfile);
    setLocalProfile(updatedProfile);
    setIsEditing(false);
  };

  // Avatar selection
  const handleAvatarSelect = (imgUrl) => {
    setProfilePic(imgUrl);
    setShowAvatarOptions(false);
    const updatedProfile = { ...localProfile, profilePic: imgUrl };
    saveProfile(updatedProfile);
    setLocalProfile(updatedProfile);
  };

// Submit and go to Chatbot
// Submit and go to Chatbot
const handleSubmitAndChat = () => {
  // 1. Save any unsaved edits first
  const updatedProfile = {
    ...localProfile,
    formData: {
      ...localProfile.formData,
      [selectedCategory]: editableData,
    },
    selectedCategory,
    profilePic,
  };

  saveProfile(updatedProfile);
  setLocalProfile(updatedProfile);

  // 2. Save updated form data for Chatbot
  localStorage.setItem(
    `chatbot_formData_${user.email}`,
    JSON.stringify(updatedProfile.formData?.[selectedCategory] || {})
  );
  localStorage.setItem(`${user.email}-selectedCategory`, selectedCategory);
  localStorage.setItem(`skipIntro_${user.email}`, "false");

  // 3. Load previous messages (do not overwrite)
  const previousMessages =
    JSON.parse(localStorage.getItem(`currentChat_${user.email}`)) || [];

  // 4. Add a new “start” message using updated profile
  const newStartMessage = {
    sender: "bot",
    content: `Hello ${updatedProfile.username || "User"}! Your profile has been updated. Let's continue our chat.`,
    timestamp: Date.now(),
  };

  const updatedMessages = [...previousMessages, newStartMessage];

  // 5. Save back to localStorage
  localStorage.setItem(
    `currentChat_${user.email}`,
    JSON.stringify(updatedMessages)
  );

  // 6. Notify Chatbot to reload profile/form data
  window.dispatchEvent(new Event("profileUpdated"));

  // 7. Navigate to Chatbot
  navigate("/chatbot");
};

/*const handleSubmitAndChat = () => {
  // Save any unsaved edits first
  const updatedProfile = {
    ...localProfile,
    formData: {
      ...localProfile.formData,
      [selectedCategory]: editableData,
    },
    selectedCategory,
    profilePic,
  };

  saveProfile(updatedProfile);
  setLocalProfile(updatedProfile);

  // Save data for Chatbot
  localStorage.setItem(
    `chatbot_formData_${user.email}`,
    JSON.stringify(updatedProfile.formData?.[selectedCategory] || {})
  );
  localStorage.setItem(`${user.email}-selectedCategory`, selectedCategory);
  localStorage.setItem(`skipIntro_${user.email}`, "false"); 
  //localStorage.setItem(`currentChat_${user.email}`, JSON.stringify([]));

  // Notify Chatbot
  window.dispatchEvent(new Event("profileUpdated"));

  // Navigate to Chatbot
  navigate("/chatbot");
};
*/

  // Update form when category changes
  const handleCategoryChange = (e) => {
    const newCategory = e.target.value;
    setSelectedCategory(newCategory);

    const savedData = localProfile?.formData || {};
    const newFormData = savedData[newCategory] || defaultForms[newCategory] || {};
    setEditableData(newFormData);
  };

  return (
    <div style={{ display: "flex", justifyContent: "center", padding: "20px" }}>
      <div
        style={{
          backgroundColor: "#1f2937",
          borderRadius: "12px",
          padding: "30px",
          width: "100%",
          maxWidth: "600px",
          boxShadow: "0 4px 20px rgba(0,0,0,0.5)",
        }}
      >
        <h2
          style={{
            color: "#facc15",
            marginBottom: "25px",
            textAlign: "center",
            fontSize: "28px",
            fontWeight: "bold",
          }}
        >
          User Profile
        </h2>

        {/* Profile Picture */}
        <div style={{ marginBottom: "20px", textAlign: "center", position: "relative" }}>
          <div
            onClick={() => setShowAvatarOptions(!showAvatarOptions)}
            style={{
              width: "120px",
              height: "120px",
              borderRadius: "50%",
              overflow: "hidden",
              border: "2px solid #facc15",
              backgroundColor: "#1f2937",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 auto",
              cursor: "pointer",
              position: "relative",
            }}
          >
            {profilePic ? (
              <img
                src={profilePic}
                alt="Profile"
                style={{ width: "100%", height: "100%", objectFit: "cover", zIndex: 1 }}
              />
            ) : (
              <span style={{ fontSize: "48px", color: "#f9fafb", zIndex: 1 }}>👤</span>
            )}
            <div
              style={{
                position: "absolute",
                bottom: "0",
                right: "0",
                width: "36px",
                height: "36px",
                borderRadius: "50%",
                backgroundColor: "#10b981",
                border: "2px solid #1f2937",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "18px",
                color: "white",
                zIndex: 2,
              }}
            >
              📷
            </div>
          </div>

          {showAvatarOptions && (
            <div style={{ display: "flex", justifyContent: "center", gap: "15px", marginTop: "10px" }}>
              {predefinedImages.map((img, index) => (
                <div
                  key={index}
                  onClick={() => handleAvatarSelect(img)}
                  style={{
                    width: "60px",
                    height: "60px",
                    borderRadius: "50%",
                    overflow: "hidden",
                    border: profilePic === img ? "3px solid #facc15" : "2px solid #ccc",
                    cursor: "pointer",
                  }}
                >
                  <img src={img} alt={`Avatar ${index + 1}`} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Profile Info */}
        <div style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
          {[{ label: "Email", value: displayEmail }, { label: "Username", value: displayUsername }].map((item) => (
            <div
              key={item.label}
              style={{
                display: "flex",
                justifyContent: "space-between",
                padding: "12px",
                backgroundColor: "#111827",
                borderRadius: "8px",
              }}
            >
              <span style={{ fontWeight: "bold", color: "#e5e7eb" }}>{item.label}:</span>
              <span style={{ color: "#f9fafb" }}>{item.value}</span>
            </div>
          ))}

          {/* Category Dropdown */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "12px",
              backgroundColor: "#111827",
              borderRadius: "8px",
            }}
          >
            <span style={{ fontWeight: "bold", color: "#e5e7eb" }}>Category:</span>
            <select
              value={selectedCategory}
              onChange={handleCategoryChange}
              style={{
                marginLeft: "10px",
                padding: "6px 8px",
                borderRadius: "6px",
                border: "1px solid #444",
                backgroundColor: "#1f2937",
                color: "#fff",
              }}
            >
              <option value="High School">High School</option>
              <option value="College">College</option>
              <option value="Experience">Experience</option>
            </select>
          </div>
        </div>

        {/* Editable Form Data */}
        {editableData && Object.keys(editableData).length > 0 && (
          <div style={{ marginTop: "25px" }}>
            <h3
              style={{
                color: "#facc15",
                marginBottom: "10px",
                fontWeight: "bold",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span>Form Data</span>
              {!isEditing ? (
                <button style={editBtn} onClick={() => setIsEditing(true)}>✏️ Edit</button>
              ) : (
                <button style={saveBtn} onClick={handleSaveEdit}>💾 Save</button>
              )}
            </h3>
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {Object.entries(editableData).map(([key, value]) => (
                <div
                  key={key}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "10px 12px",
                    backgroundColor: "#111827",
                    borderRadius: "8px",
                  }}
                >
                  <span style={{ fontWeight: "bold", color: "#e5e7eb" }}>
                    {key.replace(/([A-Z])/g, " $1").replace(/^./, (s) => s.toUpperCase())}:
                  </span>
                  {isEditing ? (
                    <input
                      type="text"
                      value={value}
                      onChange={(e) => handleEditChange(key, e.target.value)}
                      style={{
                        padding: "6px 8px",
                        borderRadius: "6px",
                        border: "1px solid #444",
                        backgroundColor: "#1f2937",
                        color: "#fff",
                        flex: "1",
                        marginLeft: "10px",
                      }}
                    />
                  ) : (
                    <span style={{ color: "#f9fafb", marginLeft: "10px" }}>{value || "-"}</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Submit Button */}
        <div style={{ marginTop: "30px", textAlign: "center" }}>
          <button
            onClick={handleSubmitAndChat}
            style={{
              backgroundColor: "#facc15",
              color: "#111827",
              padding: "12px 20px",
              borderRadius: "8px",
              fontWeight: "bold",
              cursor: "pointer",
            }}
          >
            Submit & Go to Chatbot
          </button>
        </div>
      </div>
    </div>
  );
};

const editBtn = {
  backgroundColor: "#10b981",
  border: "none",
  color: "#fff",
  padding: "6px 10px",
  borderRadius: "6px",
  cursor: "pointer",
};

const saveBtn = {
  backgroundColor: "#3b82f6",
  border: "none",
  color: "#fff",
  padding: "6px 10px",
  borderRadius: "6px",
  cursor: "pointer",
};

export default ProfileComponent;
