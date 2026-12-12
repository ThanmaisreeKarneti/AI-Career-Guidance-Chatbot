import React, { useState, useEffect } from "react";
import { Bar, Line, Pie } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  ArcElement,
  Tooltip,
  Legend,
} from "chart.js";

ChartJS.register(CategoryScale, LinearScale, BarElement, PointElement, LineElement, ArcElement, Tooltip, Legend);

function Learning({ user, learningCourses, setLearningCourses, courses, setCourses, notifications, setNotifications }) {
  const storageKey = `learningData_${user?.email}`;

  const [learningData, setLearningData] = useState(() => {
    const saved = JSON.parse(localStorage.getItem(storageKey)) || { folders: {}, individualCourses: [], completedFolders: [] };
    if (!saved.completedFolders) saved.completedFolders = [];
    return saved;
  });
  const [foldersDropdown, setFoldersDropdown] = useState(true); // or false if you want it closed initially
  const [activeTab, setActiveTab] = useState("learning");
  const [newFolderName, setNewFolderName] = useState("");
  const [showNewFolderInput, setShowNewFolderInput] = useState(false);
  const [folderOpenState, setFolderOpenState] = useState({});
  const [individualOpen, setIndividualOpen] = useState(false);
  const [modal, setModal] = useState({ visible: false, message: "", onConfirm: null });
  const [deadlineModal, setDeadlineModal] = useState({ visible: false, courseIndex: null, folderName: null, date: "" });

  // --------------------- UTILS ---------------------
  const getProgressColor = (percent) => {
    if (percent < 40) return "linear-gradient(90deg, #22d3ee, #3b82f6)";
    if (percent < 70) return "linear-gradient(90deg, #34d399, #10b981)";
    return "linear-gradient(90deg, #f59e0b, #ef4444)";
  };

  const saveData = (updated) => {
    setLearningData(updated);
    localStorage.setItem(storageKey, JSON.stringify(updated));
  };

  const pushNotification = (message) => {
    const notification = {
      id: Date.now() + Math.floor(Math.random() * 1000),
      message,
      date: new Date(),
      read: false,
    };
    setNotifications(prev => [notification, ...prev]);
  };

  // ------------------ LOAD DATA -------------------
  useEffect(() => {
    const saved = JSON.parse(localStorage.getItem(storageKey)) || { folders: {}, individualCourses: [], completedFolders: [] };
    if (!saved.completedFolders) saved.completedFolders = [];
    setLearningData(saved);
    setLearningCourses([...Object.values(saved.folders).flat(), ...saved.individualCourses]);
  }, [storageKey, setLearningCourses]);

  // ------------------ FOLDERS -------------------
  const createFolder = () => {
    if (!newFolderName.trim()) return alert("Enter a folder name!");
    if (learningData.folders[newFolderName]) return alert("Folder already exists!");
    const updated = { ...learningData, folders: { ...learningData.folders, [newFolderName]: [] } };
    saveData(updated);
    pushNotification(`Folder "${newFolderName}" created.`);
    setNewFolderName("");
    setShowNewFolderInput(false);
  };

  const toggleFolder = (folderName) => setFolderOpenState(prev => ({ ...prev, [folderName]: !prev[folderName] }));

  const markFolderComplete = (folder) => {
    if (!(learningData.completedFolders || []).includes(folder)) {
      const updated = { ...learningData, completedFolders: [...(learningData.completedFolders || []), folder] };

        // Update lastAssessed for all courses in this folder
      const coursesInFolder = updated.folders[folder] || [];
      coursesInFolder.forEach((c) => (c.lastAssessed = new Date().toISOString()));

      saveData(updated);
      pushNotification(`Folder "${folder}" marked as completed ✅`);
    }
  };

  const confirmDeleteFolder = (folderName) => {
    setModal({
      visible: true,
      message: `Are you sure you want to delete folder "${folderName}"?`,
      onConfirm: () => {
        const updatedFolders = { ...learningData.folders };
        delete updatedFolders[folderName];
        const updatedLearningData = { ...learningData, folders: updatedFolders };
        saveData(updatedLearningData);
        setLearningCourses([...Object.values(updatedLearningData.folders).flat(), ...updatedLearningData.individualCourses]);
        pushNotification(`Folder "${folderName}" deleted.`);
        setModal({ ...modal, visible: false });
      },
    });
  };

  // ------------------ COURSES -------------------
  const addCourse = (folderName, course) => {
    if (!course?.name) return;

    const newCourse = {
      ...course,
      daysSpent: 0,
      hoursPerDay: [],
      progress: course.progress || 0,
      color: "#" + Math.floor(Math.random() * 16777215).toString(16),
      deadline: null,
      lastAssessed: new Date().toISOString(),
      timesAssessed: 0,
    };

    const updatedLearningData = folderName
      ? { ...learningData, folders: { ...learningData.folders, [folderName]: [...(learningData.folders[folderName] || []), newCourse] } }
      : { ...learningData, individualCourses: [...learningData.individualCourses, newCourse] };

    saveData(updatedLearningData);
    setLearningCourses([...Object.values(updatedLearningData.folders).flat(), ...updatedLearningData.individualCourses]);
    pushNotification(`Course "${newCourse.name}" added.`);
  };

  const handleAssess = (folderName, index) => {
    const updated = { ...learningData };
    const courseList = folderName ? updated.folders[folderName] : updated.individualCourses;
    const course = courseList?.[index];
    if (!course) return;

    course.progress = Math.min((course.progress || 0) + 10, 100);
    course.daysSpent = (course.daysSpent || 0) + 1;
    course.timesAssessed = (course.timesAssessed || 0) + 1;
    course.hoursPerDay = [...(course.hoursPerDay || []), 1];
    course.lastAssessed = new Date().toISOString();

    if (folderName) updated.folders[folderName] = courseList;
    else updated.individualCourses = courseList;

    saveData(updated);
    // keep your original setCourses call (signature uncertain)
    setCourses?.(course.name, course.progress);

    if (course.link) window.open(course.link, "_blank");

    
  };

  const restartCourse = (folderName, index) => {
    const updated = { ...learningData };
    const courseList = folderName ? updated.folders[folderName] : updated.individualCourses;
    if (!courseList || !courseList[index]) return;
    const course = courseList[index];
    course.progress = 0;
    course.daysSpent = 0;
    course.hoursPerDay = [];
    course.lastAssessed = new Date().toISOString();
    course.deadline = null;
    course.timesAssessed = 0;

    if (folderName) updated.folders[folderName] = courseList;
    else updated.individualCourses = courseList;

    saveData(updated);
    setLearningCourses([...Object.values(updated.folders).flat(), ...updated.individualCourses]);
    pushNotification(`Course "${course.name}" restarted.`);
  };

  const confirmDeleteCourse = (index) => {
    setModal({
      visible: true,
      message: `Are you sure you want to delete course "${learningData.individualCourses[index].name}"?`,
      onConfirm: () => {
        const updatedCourses = [...learningData.individualCourses];
        const deleted = updatedCourses.splice(index, 1);
        const updatedLearningData = { ...learningData, individualCourses: updatedCourses };
        saveData(updatedLearningData);
        setLearningCourses([...Object.values(updatedLearningData.folders).flat(), ...updatedLearningData.individualCourses]);
        pushNotification(`Course "${deleted[0].name}" deleted.`);
        setModal({ ...modal, visible: false });
      },
    });
  };

  // ------------------ DEADLINE -------------------
  const openDeadlineModal = (folderName, index) => {
    const courseList = folderName ? learningData.folders[folderName] : learningData.individualCourses;
    const course = courseList[index];
    setDeadlineModal({ visible: true, folderName, courseIndex: index, date: course.deadline || "" });
  };

  const saveDeadline = () => {
    const updated = { ...learningData };
    const { folderName, courseIndex, date } = deadlineModal;
    const courseList = folderName ? updated.folders[folderName] : updated.individualCourses;
    const course = courseList[courseIndex];
    course.deadline = date || null;
    saveData(updated);
    setDeadlineModal({ ...deadlineModal, visible: false });
    pushNotification(`Deadline set for "${course.name}" to ${date}`);
  };

  // ------------------ REMINDERS -------------------
  useEffect(() => {
    const checkReminders = () => {
      const now = new Date();

      // ----- Folder courses -----
      Object.keys(learningData.folders).forEach((folderName) => {
        const coursesInFolder = learningData.folders[folderName] || [];
        coursesInFolder.forEach((course, i) => {
          if (!course) return;
          
          const progress = Number(course.progress || 0);

          // If deadline exists
          if (course.deadline) {
            const deadline = new Date(course.deadline);
            const diff = (deadline - now) / (1000 * 60 * 60 * 24); // days (fractional)

            // Tomorrow (0 < diff <= 1)
            if (diff <= 1 && diff > 0) {
              pushNotification(`⏰ Reminder: "${course.name}" in "${folderName}" is due tomorrow!`);
            }

            // Today (0 >= diff > -1)
            if (diff <= 0 && diff > -1 && course.progress < 100) {
              pushNotification(`⚠️ Deadline for "${course.name}" in "${folderName}" is TODAY!`);
            }

            if (Math.floor(diff) <= -1 && course.progress < 100) {
  pushNotification(`❌ You missed the deadline for "${course.name}".`);

  // prevent multiple modals
  if (!modal.visible) {
    setModal({
      visible: true,
      message: `You missed the deadline for "${course.name}". Restart course?`,
      onConfirm: () => {
        restartCourse(folderName || null, i); // ✅ pass correct folder context
        setModal((prev) => ({ ...prev, visible: false }));
      },
   

                });
              }
            }
          } else {
            // No deadline: check inactivity
            const last = course.lastAssessed ? new Date(course.lastAssessed) : null;
            const diffDays = last ? (now - last) / (1000 * 60 * 60 * 24) : Infinity;
            if (diffDays >= 2 && course.progress < 100) {
              pushNotification(`📌 No activity on "${course.name}" in "${folderName}" for 2 days. Time to study!`);
            }
          }
        });
      });

      // ----- Individual courses -----
      (learningData.individualCourses || []).forEach((course, i) => {
        if (!course) return;
         
        const progress = Number(course.progress || 0);
         
        if (course.deadline) {
          const deadline = new Date(course.deadline);
          const diff = (deadline - now) / (1000 * 60 * 60 * 24);

          if (diff <= 1 && diff > 0) {
            pushNotification(`⏰ Reminder: "${course.name}" is due tomorrow!`);
          }

          if (diff <= 0 && diff > -1 && course.progress < 100) {
            pushNotification(`⚠️ Deadline for "${course.name}" is TODAY!`);
             if (!modal.visible) {
              setModal({
                visible: true,
                message: `You missed the deadline for "${course.name}". Restart course?`,
                onConfirm: () => {
                  restartCourse(null, i);
                  setModal({ ...modal, visible: false });
                },
              });
            }
          }

          if (diff <= -1 && course.progress < 100) {
            pushNotification(`❌ You missed deadline for "${course.name}".`);
            if (!modal.visible) {
              setModal({
                visible: true,
                message: `You missed the deadline for "${course.name}". Restart course?`,
                onConfirm: () => {
                  restartCourse(null, i);
                  setModal({ ...modal, visible: false });
                },
              });
            }
          }
        } else {
          const last = course.lastAssessed ? new Date(course.lastAssessed) : null;
          const diffDays = last ? (now - last) / (1000 * 60 * 60 * 24) : Infinity;
          if (diffDays >= 2 && course.progress < 100) {
            pushNotification(`📌 No activity on "${course.name}" for 2 days. Time to study!`);
          }
        }
      });
    };

    // run immediately once
    checkReminders();
    // then run every minute while page is open
    const interval = setInterval(checkReminders, 60 * 1000);
    return () => clearInterval(interval);
  }, [learningData, modal.visible]); // re-run when learningData or modal visibility changes

   return (
  <div style={{ padding: "16px", color: "#fff" }}>
    {/* Create Folder */}
    <div style={{ marginBottom: "20px" }}>
      <h2> 🎓 My Learning </h2>
      <button
        onClick={() => setShowNewFolderInput(!showNewFolderInput)}
        style={{
          background: "#2563eb",
          color: "#fff",
          padding: "8px 12px",
          border: "none",
          borderRadius: "6px",
          cursor: "pointer",
          marginRight: "10px",
        }}
      >
        {showNewFolderInput ? "Cancel" : "Create Folder"}
      </button>
      {showNewFolderInput && (
        <div style={{ display: "inline-flex", gap: "10px" }}>
          <input
            type="text"
            value={newFolderName}
            placeholder="Enter folder name..."
            onChange={(e) => setNewFolderName(e.target.value)}
            style={{
              padding: "6px",
              borderRadius: "4px",
              border: "1px solid #ccc",
            }}
          />
          <button
            onClick={createFolder}
            style={{
              background: "#10b981",
              color: "#fff",
              border: "none",
              borderRadius: "6px",
              padding: "6px 12px",
              cursor: "pointer",
            }}
          >
            Create
          </button>
        </div>
      )}
    </div>

    {/* Folders and Individual Courses Side by Side */}
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gap: "24px",
        alignItems: "start",
      }}
    >
      {/* -------- Folders Section -------- */}
      <div>
        <h2
  onClick={() => setFoldersDropdown(!foldersDropdown)}
  style={{
    fontSize: "20px",
    color: "#fff",
    marginRight: "8px",
    cursor: "pointer",
  }}
>
  📁 Folders {foldersDropdown ? "▲" : "▼"}
</h2>
{foldersDropdown && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: "20px",
          }}
        >
          {Object.keys(learningData.folders).length === 0 && (
            <p>No folders created yet.</p>
          )}
          {Object.keys(learningData.folders).map((folder) => {
            const coursesInFolder = learningData.folders[folder] || [];
            const allCompleted =
              coursesInFolder.length > 0 &&
              coursesInFolder.every((c) => (c.progress || 0) === 100);
            const completed = learningData.completedFolders.includes(folder);
            return (
              <div
                key={folder}
                style={{
                  background: "#fff",
                  borderRadius: "12px",
                  padding: "16px",
                  color: "#111827",
                  boxShadow: "0 4px 8px rgba(0,0,0,0.1)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    cursor: "pointer",
                  }}
                >
                  <h3 onClick={() => toggleFolder(folder)}>📂 {folder}</h3>
                  <div>
                    <span onClick={() => toggleFolder(folder)}>
                      {folderOpenState[folder] ? "▲" : "▼"}
                    </span>
                    <button
                      onClick={() => confirmDeleteFolder(folder)}
                      style={{
                        marginLeft: "8px",
                        background: "#e8496eff",
                        color: "#ebe7e7ff",
                        border: "none",
                        borderRadius: "6px",
                        padding: "4px 8px",
                        cursor: "pointer",
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </div>
                {folderOpenState[folder] &&
                  coursesInFolder.map((course, i) => (
                    <div key={i} style={{ marginTop: "12px" }}>
                      <div style={{ fontSize: "14px", fontWeight: 600 }}>
                        {course.name}
                      </div>
                      <div
                        style={{
                          height: "12px",
                          background: "#8faadeff",
                          borderRadius: "6px",
                          overflow: "hidden",
                        }}
                      >
                        <div
                          style={{
                            width: `${course.progress}%`,
                            height: "100%",
                            background: getProgressColor(course.progress),
                            transition: "width 0.4s ease-in-out",
                          }}
                        />
                      </div>
                      <small>
                        {course.progress}% complete{" "}
                        {course.deadline &&
                          `| Deadline: ${new Date(
                            course.deadline
                          ).toLocaleDateString()}`}
                      </small>
                      <div
                        style={{
                          marginTop: "6px",
                          display: "flex",
                          gap: "6px",
                        }}
                      >
                        <button
                          onClick={() => handleAssess(folder, i)}
                          style={{
                            background: "#3b82f6",
                            color: "#f0e4e4ff",
                            border: "none",
                            borderRadius: "6px",
                            padding: "4px 10px",
                            cursor: "pointer",
                          }}
                        >
                          Assess
                        </button>
                        {!course.deadline && (
                          <button
                            onClick={() => openDeadlineModal(folder, i)}
                            style={{
                              background: "#fbbf24",
                              color: "#e5dedeff",
                              border: "none",
                              borderRadius: "6px",
                              padding: "4px 10px",
                              cursor: "pointer",
                            }}
                          >
                            Set Deadline
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                {allCompleted && !completed && (
                  <button
                    onClick={() => markFolderComplete(folder)}
                    style={{
                      marginTop: "10px",
                      background: "#10b981",
                      color: "#ae6f6fff",
                      border: "none",
                      borderRadius: "6px",
                      padding: "6px 12px",
                      cursor: "pointer",
                    }}
                  >
                    Mark as Completed ✅
                  </button>
                )}
                {completed && (
                  <div
                    style={{
                      marginTop: "10px",
                      color: "#10b981",
                      fontWeight: "bold",
                    }}
                  >
                    ✅ Folder Completed
                  </div>
                )}
              </div>
            );
          })}
        </div>
)}
      </div>

      {/* -------- Individual Courses Section -------- */}
      <div>
        <h2
          onClick={() => setIndividualOpen(!individualOpen)}
          style={{
            fontSize: "20px",
            marginBottom: "12px",
            cursor: "pointer",
          }}
        >
          📖 Individual Courses {individualOpen ? "▲" : "▼"}
        </h2>
        {individualOpen && (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
              gap: "20px",
            }}
          >
            {learningData.individualCourses.length === 0 && (
              <p>No individual courses added yet.</p>
            )}
            {learningData.individualCourses.map((course, i) => (
              <div
                key={i}
                style={{
                  background: "#f2ededff",
                  borderRadius: "12px",
                  padding: "16px",
                  color: "#111827",
                  boxShadow: "0 4px 8px rgba(0,0,0,0.1)",
                }}
              >
                <div style={{ fontSize: "14px", fontWeight: 600 }}>
                  {course.name}
                </div>
                <div
                  style={{
                    height: "12px",
                    background: "#8eace8ff",
                    borderRadius: "6px",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      width: `${course.progress}%`,
                      height: "100%",
                      background: getProgressColor(course.progress),
                      transition: "width 0.4s ease-in-out",
                    }}
                  />
                </div>
                <small>
                  {course.progress}% complete{" "}
                  {course.deadline &&
                    `| Deadline: ${new Date(
                      course.deadline
                    ).toLocaleDateString()}`}
                </small>
                <div
                  style={{
                    marginTop: "6px",
                    display: "flex",
                    gap: "6px",
                    flexWrap: "wrap",
                  }}
                >
                  <button
                    onClick={() => handleAssess(null, i)}
                    style={{
                      background: "#3b82f6",
                      color: "#e6ddddff",
                      border: "none",
                      borderRadius: "6px",
                      padding: "4px 10px",
                      cursor: "pointer",
                    }}
                  >
                    Assess
                  </button>
                  {!course.deadline && (
                    <button
                      onClick={() => openDeadlineModal(null, i)}
                      style={{
                        background: "#fbbf24",
                        color: "#f0e3e3ff",
                        border: "none",
                        borderRadius: "6px",
                        padding: "4px 10px",
                        cursor: "pointer",
                      }}
                    >
                      Set Deadline
                    </button>
                  )}
                  <button
                    onClick={() => confirmDeleteCourse(i)}
                    style={{
                      background: "#f43f5e",
                      color: "#f1ebebff",
                      border: "none",
                      borderRadius: "6px",
                      padding: "4px 10px",
                      cursor: "pointer",
                    }}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>

    {/* Progress Summary stays below */}
    {learningCourses.length > 0 && (
      <div
        style={{
          marginTop: "24px",
          //background: "#fff",
          padding: "20px",
          borderRadius: "12px",
          color: "#e6eaf4ff",
        }}
      >
        <h2>📊 Progress Summary</h2>
        {/* Chart Section (unchanged) */}
        {(() => {
          const activeCourses = learningCourses.filter(
            (c) => (c.progress || 0) < 100
          );
          const labels = activeCourses.map((c) => c.name || "Unknown");
          return (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                gap: "20px",
                justifyItems: "center",
              }}
            >
              <div
                style={{
                  width: "100%",
                  background: "#031424ff",
                  padding: "12px",
                  borderRadius: "8px",
                }}
              >
                <h4 style={{ textAlign: "center", color: "#fff" }}>
                  Days Spent
                </h4>
                <Bar
                  data={{
                    labels,
                    datasets: [
                      {
                        label: "Days Spent",
                        data: activeCourses.map((c) => c.daysSpent || 0),
                        backgroundColor: "#4f46e5",
                        borderRadius: 5,
                      },
                    ],
                  }}
                />
              </div>
              <div
                style={{
                  width: "100%",
                  background: "#1e2125ff",
                  padding: "12px",
                  borderRadius: "8px",
                }}
              >
                <h4 style={{ textAlign: "center", color: "#fff" }}>
                  Hours Spent
                </h4>
                <Line
                  data={{
                    labels,
                    datasets: [
                      {
                        label: "Hours Spent",
                        data: activeCourses.map((c) =>
                          (c.hoursPerDay || []).reduce((a, b) => a + b, 0)
                        ),
                        fill: false,
                        borderColor: "#10b981",
                        backgroundColor: "#10b981",
                        tension: 0.4,
                      },
                    ],
                  }}
                />
              </div>
              <div
                style={{
                  width: "100%",
                  background: "#293b4dff",
                  padding: "12px",
                  borderRadius: "8px",
                }}
              >
                <h4 style={{ textAlign: "center", color: "#f5f0f0ff" }}>
                  Progress
                </h4>
                <Pie
                  data={{
                    labels,
                    datasets: [
                      {
                        data: activeCourses.map((c) => c.progress || 0),
                        backgroundColor: activeCourses.map(
                          (c) => c.color || "#4f46e5"
                        ),
                        borderWidth: 1,
                      },
                    ],
                  }}
                />
              </div>
            </div>
          );
        })()}
      </div>
    )}

      {/* Deadline Modal */}
      {deadlineModal.visible && (
        <div style={{ position: "fixed", top: 0, left: 0, width: "100%", height: "100%", background: "rgba(0,0,0,0.5)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 3000 }}>
          <div style={{ background: "#141515ff", padding: "20px", borderRadius: "12px", width: "350px", textAlign: "center" }}>
            <h3>Set Deadline</h3>
            <input type="date" value={deadlineModal.date} onChange={(e) => setDeadlineModal({ ...deadlineModal, date: e.target.value })} style={{ padding: "6px", marginTop: "12px" }} />
            <div style={{ marginTop: "20px", display: "flex", justifyContent: "space-around" }}>
              <button onClick={saveDeadline} style={{ background: "#f43f5e", color: "#ebe1e1ff", border: "none", borderRadius: "6px", padding: "6px 12px", cursor: "pointer" }}>Save</button>
              <button onClick={() => setDeadlineModal({ ...deadlineModal, visible: false })} style={{ background: "#f43f5e", color: "#faf0f0ff", border: "none", borderRadius: "6px", padding: "6px 12px", cursor: "pointer" }}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {modal.visible && (
        <div style={{ position: "fixed", top: 0, left: 0, width: "100%", height: "100%", background: "rgba(0,0,0,0.5)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 3000 }}>
          <div style={{ background: "#141313ff", padding: "20px", borderRadius: "12px", width: "350px", textAlign: "center" }}>
            <p>{modal.message}</p>
            <div style={{ marginTop: "20px", display: "flex", justifyContent: "space-around" }}>
              <button onClick={() => modal.onConfirm?.()} style={{ background: "#f43f5e", color: "#e3dbdbff", border: "none", borderRadius: "6px", padding: "6px 12px", cursor: "pointer" }}>Yes</button>
              <button onClick={() => setModal({ ...modal, visible: false })} style={{ background: "#2563eb", color: "#ebe4e4ff", border: "none", borderRadius: "6px", padding: "6px 12px", cursor: "pointer" }}>No</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Learning;
