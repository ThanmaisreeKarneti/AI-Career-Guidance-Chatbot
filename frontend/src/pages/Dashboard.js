import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { FaRobot, FaBook, FaUser, FaBell, FaHistory, FaBriefcase, FaBars, FaSignOutAlt } from "react-icons/fa";
import Chatbot from "./Chatbot";
import ProfileComponent from "./ProfileComponent";
import ChatHistory from "./ChatHistory";
import Learning from "./Learning";
import { loadProfile } from "./profile";
import JobApplication from "./JobApplication";

export default function Dashboard({ setUser }) {
  const navigate = useNavigate();
  const location = useLocation();

  const [user, setLocalUser] = useState(location.state?.user || loadProfile());
  const userId = user?.email || "default_user";

  const [activeTab, setActiveTab] = useState(location.state?.defaultTab || "chatbot");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [learningCourses, setLearningCourses] = useState(
    JSON.parse(localStorage.getItem(`learningCourses_${userId}`)) || []
  );
  const [clickedLinks, setClickedLinks] = useState(
    JSON.parse(localStorage.getItem(`clickedLinks_${userId}`)) || []
  );
  const [deadlines, setDeadlines] = useState(
    JSON.parse(localStorage.getItem(`deadlines_${userId}`)) || {}
  );
  const [notifications, setNotifications] = useState(
    JSON.parse(localStorage.getItem(`notifications_${userId}`)) || []
  );
  const [historyChat, setHistoryChat] = useState([]);
  const [deadlineModal, setDeadlineModal] = useState(false);
  const [coursesProgress, setCoursesProgress] = useState(
    JSON.parse(localStorage.getItem(`courses_${userId}`)) || {}
  );

  // ---------------- Persist state to localStorage ----------------
  useEffect(() => localStorage.setItem(`learningCourses_${userId}`, JSON.stringify(learningCourses)), [learningCourses]);
  useEffect(() => localStorage.setItem(`clickedLinks_${userId}`, JSON.stringify(clickedLinks)), [clickedLinks]);
  useEffect(() => localStorage.setItem(`deadlines_${userId}`, JSON.stringify(deadlines)), [deadlines]);
  useEffect(() => localStorage.setItem(`notifications_${userId}`, JSON.stringify(notifications)), [notifications]);
  useEffect(() => localStorage.setItem(`courses_${userId}`, JSON.stringify(coursesProgress)), [coursesProgress]);

  // ---------------- Notification Helpers ----------------
  const markAsRead = (id) => {
    const updated = notifications.map(n => n.id === id ? { ...n, read: true } : n);
    setNotifications(updated);
  };

  const markAsUnread = (id) => {
    const updated = notifications.map(n => n.id === id ? { ...n, read: false } : n);
    setNotifications(updated);
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  const addProgressNotification = (courseName, progress) => {
    const newNotification = {
      id: Date.now(),
      message: `${courseName} is ${progress}% complete!`,
      date: new Date(),
      read: false
    };
    setNotifications(prev => [newNotification, ...prev]);
  };

  // ---------------- Update course progress with notification ----------------
  const updateCourseProgress = (courseName, progress) => {
    const updatedCourses = { ...coursesProgress, [courseName]: progress };
    setCoursesProgress(updatedCourses);
    addProgressNotification(courseName, progress); // automatic notification
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem("user");
    navigate("/");
  };

  return (
    <div style={{ display: "flex", height: "100vh", width: "100vw", backgroundColor: "#000", color: "white" }}>
      {/* Sidebar */}
      <div style={{
        width: sidebarOpen ? "250px" : "60px",
        backgroundColor: "#111827",
        padding: "20px",
        display: "flex",
        flexDirection: "column",
        transition: "width 0.3s"
      }}>
        {/* Sidebar Header */}
        <div style={{ display: "flex", alignItems: "center", marginBottom: "30px" }}>
          {sidebarOpen && <h2 style={{ flex: 1, fontSize: "18px", fontWeight: "bold" }}>Dashboard</h2>}
          <button onClick={() => setSidebarOpen(!sidebarOpen)} style={iconButtonStyle}>
            <FaBars />
          </button>
        </div>

        {/* Sidebar Buttons */}
        <SidebarButton icon={<FaRobot />} label="Chatbot" active={activeTab === "chatbot"} onClick={() => setActiveTab("chatbot")} sidebarOpen={sidebarOpen} />
        <SidebarButton icon={<FaBook />} label="Learning" active={activeTab === "learning"} onClick={() => setActiveTab("learning")} sidebarOpen={sidebarOpen} />
        <SidebarButton icon={<FaUser />} label="Profile" active={activeTab === "profile"} onClick={() => setActiveTab("profile")} sidebarOpen={sidebarOpen} />
        <SidebarButton
          icon={
            <div style={{ position: "relative" }}>
              <FaBell />
              {unreadCount > 0 && (
                <span style={{
                  position: "absolute",
                  top: "-4px",
                  right: "-4px",
                  background: "#f43f5e",
                  color: "#fff",
                  borderRadius: "50%",
                  padding: "2px 6px",
                  fontSize: "10px",
                  fontWeight: "bold"
                }}>
                  {unreadCount}
                </span>
              )}
            </div>
          }
          label="Notifications"
          active={activeTab === "notifications"}
          onClick={() => setActiveTab("notifications")}
          sidebarOpen={sidebarOpen}
        />
        <SidebarButton icon={<FaHistory />} label="History" active={activeTab === "history"} onClick={() => setActiveTab("history")} sidebarOpen={sidebarOpen} />
        <SidebarButton icon={<FaBriefcase />} label="Job Application" active={activeTab === "job"} onClick={() => setActiveTab("job")} sidebarOpen={sidebarOpen} />
         
        {/* Logout */}
        <div style={{ marginTop: "auto" }}>
          <SidebarButton icon={<FaSignOutAlt />} label="Logout" active={false} onClick={handleLogout} sidebarOpen={sidebarOpen} />
        </div>
      </div>

      {/* Main Content */}
      <div style={{ flex: 1, padding: "30px", overflowY: "auto" }}>
        {activeTab === "chatbot" && (
          <Chatbot
            user={user}
            clickedLinks={clickedLinks}
            chatToOpen={historyChat}
            setClickedLinks={setClickedLinks}
            learningCourses={learningCourses}
            setLearningCourses={setLearningCourses}
            deadlines={deadlines}
            notifications={notifications}
            setNotifications={setNotifications}
          />
        )}
        {activeTab === "learning" && (
          <Learning
            user={user}
            learningCourses={learningCourses}
            setLearningCourses={setLearningCourses}
            courses={coursesProgress}
            setCourses={updateCourseProgress} // updated function
            deadlines={deadlines}
            setDeadlines={setDeadlines}
            notifications={notifications}
            setNotifications={setNotifications}
            deadlineModal={deadlineModal}
            setDeadlineModal={setDeadlineModal}
          />
        )}
        {activeTab === "profile" && <ProfileComponent user={user} formState={location.state?.formData} categoryState={location.state?.category} />}

        {/* Notifications Tab */}
{activeTab === "notifications" && (
  <div style={{ padding: "20px" }}>
    <h2 style={{ marginBottom: "20px", color: "#facc15" }}>🔔 Notifications</h2>

    {notifications.length > 0 && (
      <button
        onClick={() => setNotifications([])}
        style={{
          marginBottom: "15px",
          padding: "6px 12px",
          backgroundColor: "#ef4444",
          color: "#fff",
          border: "none",
          borderRadius: "6px",
          cursor: "pointer",
        }}
      >
        Delete All
      </button>
    )}

    {notifications.length === 0 ? (
      <p>No notifications yet.</p>
    ) : (
      notifications.map((n) => (
        <div
          key={n.id}
          style={{
            marginBottom: "10px",
            background: n.read ? "#111827" : "#374151",
            padding: "10px 15px",
            borderRadius: "6px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            color: "#fff",
          }}
        >
          <div style={{ flex: 1, marginRight: "10px" }}>
            <p style={{ margin: 0 }}>{n.message}</p>
            <div style={{ fontSize: "10px", color: "#888" }}>
              {new Date(n.date).toLocaleString()}
            </div>
          </div>
          <div style={{ display: "flex", gap: "6px" }}>
            <button
              onClick={() => markAsRead(n.id)}
              style={{
                padding: "4px 10px",
                backgroundColor: "#10b981",
                color: "#fff",
                border: "none",
                borderRadius: "4px",
                cursor: "pointer",
              }}
            >
              OK
            </button>
            <button
              onClick={() => markAsUnread(n.id)}
              style={{
                padding: "4px 10px",
                backgroundColor: "#f43f5e",
                color: "#fff",
                border: "none",
                borderRadius: "4px",
                cursor: "pointer",
              }}
            >
              Cancel
            </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === "history" && <ChatHistory user={user} openChatSession={() => {}} />}
        {activeTab === "job" && <JobApplication user={user} learningData={JSON.parse(localStorage.getItem(`learningData_${user?.email}`) || '{}')} 
        addNotification={(message) => {
      const newNotification = {
        id: Date.now(),
        message,
        date: new Date(),
        read: false,
      };
      setNotifications((prev) => [newNotification, ...prev]);}}/>}
      </div>
    </div>
  );
}

// ----------------- Sidebar Button Component -----------------
const SidebarButton = ({ icon, label, active, onClick, sidebarOpen }) => (
  <button onClick={onClick} style={{ ...buttonStyle(active), display: "flex", alignItems: "center" }}>
    <span style={{ fontSize: "18px", marginRight: sidebarOpen ? "10px" : "0", color: active ? "#facc15" : "#fff" }}>{icon}</span>
    {sidebarOpen && <span>{label}</span>}
  </button>
);

// ---------------- STYLES ----------------
const buttonStyle = (active) => ({
  width: "100%",
  background: active ? "#4f46e5" : "transparent",
  color: "white",
  padding: "12px",
  textAlign: "left",
  border: "none",
  borderRadius: "8px",
  marginBottom: "10px",
  cursor: "pointer",
  fontWeight: active ? "bold" : "normal",
  transition: "0.3s",
});

const iconButtonStyle = {
  background: "transparent",
  color: "white",
  border: "none",
  cursor: "pointer",
  fontSize: "18px",
};
