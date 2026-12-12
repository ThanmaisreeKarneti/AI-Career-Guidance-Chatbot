
import React, { useState, useRef, useEffect } from "react";
import { FiEdit, FiRefreshCcw, FiCopy } from "react-icons/fi";

const MAX_SESSIONS = 20;

const Chatbot = ({
  user,
  clickedLinks,
  setClickedLinks,
  courses,
  setCourses,
  learningCourses,
  setLearningCourses,
  addGoal,
  notifications,
  setNotifications,
  addCourse,
}) => {
  const userName =
    user?.displayName || user?.email?.split("@")[0] || "User";

  const [internalChat, setInternalChat] = useState(() => {
    const savedSessions = JSON.parse(
      localStorage.getItem(`chatSessions_${user?.email}`) || "[]"
    );

    const runningSession = savedSessions.find(
      (session) => session.id === "running"
    );

    if (runningSession?.messages?.length) {
      return runningSession.messages;
    }

    return JSON.parse(
      localStorage.getItem(`currentChat_${user?.email}`) || "[]"
    );
  });

  const [editingIndex, setEditingIndex] = useState(null);
  const [folderPopupOpen, setFolderPopupOpen] = useState(false);
  const [individualModalOpen, setIndividualModalOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedFolderForCourse, setSelectedFolderForCourse] = useState("");
  const [input, setInput] = useState("");
  const [modalCourse, setModalCourse] = useState("");
  const [tempLink, setTempLink] = useState("");

  const [skipIntro, setSkipIntro] = useState(
    () => localStorage.getItem(`skipIntro_${user?.email}`) === "true"
  );

  const [learningData, setLearningData] = useState(() => {
    return (
      JSON.parse(localStorage.getItem(`learningData_${user?.email}`)) || {
        folders: {},
        individualCourses: [],
      }
    );
  });

  const chatEndRef = useRef(null);
  const hasRunIntro = useRef(false);

  // -------------------- SCROLL EFFECT --------------------

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [internalChat]);

  // -------------------- SAVE CURRENT CHAT --------------------

  useEffect(() => {
    localStorage.setItem(
      `currentChat_${user.email}`,
      JSON.stringify(internalChat)
    );
  }, [internalChat, user.email]);

  // -------------------- INTRO EFFECT --------------------

  useEffect(() => {
    if (hasRunIntro.current || skipIntro) return;

    hasRunIntro.current = true;

    // Do not overwrite an existing conversation.
    const savedChat = JSON.parse(
      localStorage.getItem(`currentChat_${user?.email}`) || "[]"
    );

    if (savedChat.length > 0) {
      setInternalChat(savedChat);
      setSkipIntro(true);
      return;
    }

    const formData =
      JSON.parse(
        localStorage.getItem(`chatbot_formData_${user?.email}`)
      ) || {};

    const selectedCategory =
      localStorage.getItem(`${user?.email}-selectedCategory`) ||
      "High School";

    let introMessage = `Hi ${userName}! Ready to learn?`;
    let shortTerm = "";
    let longTerm = "";

    if (selectedCategory === "High School") {
      introMessage = `Hi ${userName}! 👋 Interested in ${
        formData.skillsSubjectsInterest || "various skills"
      }.\nSmall-term goal: ${
        formData.smallTermGoal || "not set"
      }.\nLong-term goal: ${formData.longTermGoal || "not set"}.`;

      shortTerm = formData.smallTermGoal || "";
      longTerm = formData.longTermGoal || "";
    } else if (selectedCategory === "College") {
      introMessage = `Hi ${userName}! 👋 Interested in ${
        formData.skillsAreasInterest || "various areas"
      }.\nSmall-term goal: ${
        formData.smallTermGoal || "not set"
      }.\nLong-term goal: ${formData.longTermGoal || "not set"}.`;

      shortTerm = formData.smallTermGoal || "";
      longTerm = formData.longTermGoal || "";
    } else if (selectedCategory === "Experience") {
      introMessage = `Hi ${userName}! 👋 Currently working as ${
        formData.roleJobTitle || "your role"
      } at ${formData.companyName || "your company"}.\nSkills: ${
        formData.skillsCompetencies || "various skills"
      }.\nDream role: ${formData.dreamRole || "not set"} at ${
        formData.dreamCompany || "your dream company"
      }.`;

      shortTerm = formData.skillsCompetencies || "";
      longTerm = formData.dreamRole || "";
    }

    const bulletIntro = introMessage
      .split("\n")
      .map((line) => `• ${line}`)
      .join("\n");

    setInternalChat([
      {
        sender: "bot",
        message: bulletIntro,
        timestamp: new Date().toISOString(),
      },
    ]);

    if (shortTerm || longTerm) {
      generateRoadmap(shortTerm, longTerm);
    }

    localStorage.setItem(`skipIntro_${user?.email}`, "true");
    setSkipIntro(true);
  }, [user.email, userName, skipIntro]);

  // -------------------- HANDLE PROFILE UPDATE --------------------

  const handleProfileUpdate = () => {
    const allSessions =
      JSON.parse(localStorage.getItem(`chatSessions_${user.email}`)) || [];

    let runningSession = allSessions.find(
      (session) => session.id === "running"
    );

    if (!runningSession) {
      runningSession = {
        id: "running",
        timestamp: Date.now(),
        messages: [],
      };

      allSessions.push(runningSession);
    }

    const formData =
      JSON.parse(
        localStorage.getItem(`chatbot_formData_${user?.email}`)
      ) || {};

    const introMsg = `Profile updated!\nSmall-term goal: ${
      formData.smallTermGoal || "not set"
    }\nLong-term goal: ${formData.longTermGoal || "not set"}`;

    const newMessage = {
      sender: "bot",
      message: introMsg,
      timestamp: new Date().toISOString(),
    };

    setInternalChat((prev) => [...prev, newMessage]);

    runningSession.messages = [
      ...(runningSession.messages || []),
      newMessage,
    ];

    localStorage.setItem(
      `chatSessions_${user.email}`,
      JSON.stringify(allSessions)
    );

    window.dispatchEvent(new Event("chatHistoryUpdated"));
  };

  // -------------------- ROADMAP FUNCTION --------------------

  const generateRoadmap = async (shortTerm, longTerm) => {
    const typingId = Date.now();

    setInternalChat((prev) => [
      ...prev,
      {
        sender: "bot",
        message: "Generating your roadmap...",
        id: typingId,
        timestamp: new Date().toISOString(),
      },
    ]);

    try {
      const response = await fetch(
        "http://127.0.0.1:8000/generate-roadmap",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            short_term: shortTerm,
            long_term: longTerm,
            user_email: user.email,
          }),
        }
      );

      if (!response.ok) {
        throw new Error("Roadmap request failed.");
      }

      const data = await response.json();
      const roadmap = data.roadmap || "Could not generate roadmap.";

      setInternalChat((prev) =>
        prev.map((msg) =>
          msg.id === typingId
            ? { ...msg, message: roadmap }
            : msg
        )
      );
    } catch (err) {
      console.error("Roadmap error:", err);

      setInternalChat((prev) =>
        prev.map((msg) =>
          msg.id === typingId
            ? {
                ...msg,
                message: "Error: Unable to generate roadmap.",
              }
            : msg
        )
      );
    }
  };

  // -------------------- SAVE LEARNING DATA --------------------

  const saveLearningData = (folders, individualCourses = null) => {
    const updated = {
      ...learningData,
      folders,
      individualCourses:
        individualCourses ?? learningData.individualCourses,
    };

    localStorage.setItem(
      `learningData_${user?.email}`,
      JSON.stringify(updated)
    );

    setLearningData(updated);
  };

  // -------------------- START NEW CHAT --------------------

  const startNewChat = () => {
    const allSessions =
      JSON.parse(localStorage.getItem(`chatSessions_${user.email}`)) || [];

    const runningSession = allSessions.find(
      (session) => session.id === "running"
    );

    if (runningSession && runningSession.messages?.length > 0) {
      const permanentSession = {
        id: Date.now(),
        timestamp: Date.now(),
        messages: runningSession.messages,
      };

      const updatedSessions = allSessions.filter(
        (session) => session.id !== "running"
      );

      updatedSessions.push(permanentSession);

      if (updatedSessions.length > MAX_SESSIONS) {
        updatedSessions.splice(
          0,
          updatedSessions.length - MAX_SESSIONS
        );
      }

      localStorage.setItem(
        `chatSessions_${user.email}`,
        JSON.stringify(updatedSessions)
      );
    }

    const currentSessions =
      JSON.parse(
        localStorage.getItem(`chatSessions_${user.email}`)
      ) || [];

    const finalSessions = [
      ...currentSessions.filter(
        (session) => session.id !== "running"
      ),
      {
        id: "running",
        timestamp: Date.now(),
        messages: [],
      },
    ];

    localStorage.setItem(
      `chatSessions_${user.email}`,
      JSON.stringify(finalSessions)
    );

    setInternalChat([]);
    setEditingIndex(null);
    setInput("");
    setSkipIntro(true);

    localStorage.setItem(`currentChat_${user.email}`, "[]");
    localStorage.setItem(`skipIntro_${user?.email}`, "true");

    window.dispatchEvent(new Event("chatHistoryUpdated"));
  };

  // -------------------- SAVE RUNNING SESSION --------------------

  useEffect(() => {
    const allSessions =
      JSON.parse(localStorage.getItem(`chatSessions_${user.email}`)) || [];

    const otherSessions = allSessions.filter(
      (session) => session.id !== "running"
    );

    if (internalChat.length > 0) {
      otherSessions.push({
        id: "running",
        timestamp: Date.now(),
        messages: internalChat,
      });
    }

    if (otherSessions.length > MAX_SESSIONS) {
      otherSessions.splice(
        0,
        otherSessions.length - MAX_SESSIONS
      );
    }

    localStorage.setItem(
      `chatSessions_${user.email}`,
      JSON.stringify(otherSessions)
    );
  }, [internalChat, user.email]);

  // -------------------- LINK CLICK --------------------

  const handleLinkClick = (link) => {
    if (!link) return;

    link = link.trim().replace(/^\[+|\]+$/g, "");

    if (!/^https?:\/\//i.test(link)) {
      link = "https://" + link;
    }

    window.open(link, "_blank");

    setModalCourse("");
    setTempLink(link);
    setModalOpen(true);

    if (!clickedLinks.includes(link)) {
      setClickedLinks([...clickedLinks, link]);
    }
  };

  // -------------------- ADD INDIVIDUAL COURSE --------------------

  const addIndividualCourse = () => {
    if (!modalCourse || !tempLink) return;

    const newCourse = {
      name: modalCourse,
      progress: 0,
      link: tempLink,
    };

    const updatedIndividual = [
      ...learningData.individualCourses,
      newCourse,
    ];

    saveLearningData(learningData.folders, updatedIndividual);

    if (setLearningCourses) {
      setLearningCourses((prev) => [...prev, newCourse]);
    }

    if (setCourses) {
      setCourses((prev) => ({
        ...prev,
        [modalCourse]: 0,
      }));
    }

    if (setNotifications) {
      setNotifications((prev) => [
        {
          id: Date.now(),
          courseName: modalCourse,
          message: `Course "${modalCourse}" started as Individual Course.`,
          read: false,
          type: "start",
          date: new Date().toISOString(),
        },
        ...prev,
      ]);
    }

    window.open(tempLink, "_blank");

    setModalCourse("");
    setTempLink("");
  };

  // -------------------- START COURSE --------------------

  const handleStartCourse = (start, folder = null) => {
    if (!start || !modalCourse || !tempLink) {
      setModalCourse("");
      setTempLink("");
      setFolderPopupOpen(false);
      setIndividualModalOpen(false);
      return;
    }

    if (folder) {
      if (typeof addCourse === "function") {
        addCourse(folder, tempLink);
      }

      const updatedFolders = {
        ...learningData.folders,
      };

      updatedFolders[folder] = [
        ...(updatedFolders[folder] || []),
        {
          name: modalCourse,
          progress: 0,
          link: tempLink,
        },
      ];

      saveLearningData(updatedFolders);

      if (setNotifications) {
        setNotifications((prev) => [
          {
            id: Date.now(),
            courseName: modalCourse,
            message: `Course "${modalCourse}" added to folder "${folder}"`,
            read: false,
            type: "start",
            date: new Date().toISOString(),
          },
          ...prev,
        ]);
      }
    } else {
      addIndividualCourse();
    }

    setFolderPopupOpen(false);
    setIndividualModalOpen(false);
    setSelectedFolderForCourse("");
    setModalOpen(false);
  };

  // =========================================================
  // CHAT MEMORY: SEND MESSAGE WITH PREVIOUS CONVERSATION
  // =========================================================

  const sendMessage = async (messageText) => {
    const trimmedMsg = (messageText || "").trim();

    if (!trimmedMsg) return;

    // ---------------- EDIT EXISTING USER MESSAGE ----------------

    if (editingIndex !== null) {
      const editedIndex = editingIndex;

      // Keep only messages up to the edited question.
      // Future messages must not be sent as context.
      const updatedContext = internalChat
        .slice(0, editedIndex + 1)
        .map((msg, index) => ({
          sender: msg.sender,
          message:
            index === editedIndex ? trimmedMsg : msg.message,
        }));

      const typingId = Date.now();

      setInternalChat([
        ...updatedContext,
        {
          sender: "bot",
          message: "Regenerating reply...",
          id: typingId,
          timestamp: new Date().toISOString(),
        },
      ]);

      setEditingIndex(null);
      setInput("");

      try {
        const response = await fetch(
          "http://127.0.0.1:8000/chat",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              user_id: user.email,
              message: trimmedMsg,
              context: updatedContext,
            }),
          }
        );

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(
            errorData.detail || "Failed to regenerate reply."
          );
        }

        const data = await response.json();
        const replyText = data?.reply || "No response from bot.";

        setInternalChat((prev) =>
          prev.map((msg) =>
            msg.id === typingId
              ? {
                  ...msg,
                  message: replyText,
                  timestamp: new Date().toISOString(),
                }
              : msg
          )
        );
      } catch (err) {
        console.error("Regenerate error:", err);

        setInternalChat((prev) =>
          prev.map((msg) =>
            msg.id === typingId
              ? {
                  ...msg,
                  message: `Error regenerating reply: ${err.message}`,
                }
              : msg
          )
        );
      }

      return;
    }

    // ---------------- NORMAL NEW MESSAGE ----------------

    const userMsg = {
      sender: "user",
      message: trimmedMsg,
      timestamp: new Date().toISOString(),
    };

    // Include the complete conversation plus the new question.
    const updatedChat = [...internalChat, userMsg];

    const typingId = Date.now();

    setInternalChat([
      ...updatedChat,
      {
        sender: "bot",
        message: "Bot is typing...",
        id: typingId,
        timestamp: new Date().toISOString(),
      },
    ]);

    setInput("");

    try {
      const response = await fetch(
        "http://127.0.0.1:8000/chat",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            user_id: user.email,
            message: trimmedMsg,
            context: updatedChat,
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(
          errorData.detail || "Chat request failed."
        );
      }

      const data = await response.json();
      const replyText = data?.reply || "No response from bot.";

      setInternalChat((prev) =>
        prev.map((msg) =>
          msg.id === typingId
            ? {
                ...msg,
                message: replyText,
                timestamp: new Date().toISOString(),
              }
            : msg
        )
      );
    } catch (err) {
      console.error("Chat error:", err);

      setInternalChat((prev) =>
        prev.map((msg) =>
          msg.id === typingId
            ? {
                ...msg,
                message: `Error: Unable to reach server. ${err.message}`,
              }
            : msg
        )
      );
    }
  };

  // -------------------- REGENERATE BOT MESSAGE --------------------

  const reloadBotMessage = async (msgIndex) => {
    const previousUserMessage = internalChat[msgIndex - 1];

    if (
      !previousUserMessage ||
      previousUserMessage.sender !== "user"
    ) {
      return;
    }

    const typingId = Date.now();

    setInternalChat((prev) =>
      prev.map((msg, index) =>
        index === msgIndex
          ? {
              ...msg,
              message: "Regenerating reply...",
              id: typingId,
            }
          : msg
      )
    );

    // Include previous messages and the question being regenerated.
    const fullContext = internalChat
      .slice(0, msgIndex)
      .map((msg) => ({
        sender: msg.sender,
        message: msg.message,
      }));

    try {
      const response = await fetch(
        "http://127.0.0.1:8000/chat",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            user_id: user.email,
            message: previousUserMessage.message,
            context: fullContext,
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(
          errorData.detail || "Failed to reload response."
        );
      }

      const data = await response.json();
      const replyText = data?.reply || "No response from bot.";

      setInternalChat((prev) =>
        prev.map((msg) =>
          msg.id === typingId
            ? {
                ...msg,
                message: replyText,
                timestamp: new Date().toISOString(),
              }
            : msg
        )
      );
    } catch (err) {
      console.error("Reload error:", err);

      setInternalChat((prev) =>
        prev.map((msg) =>
          msg.id === typingId
            ? {
                ...msg,
                message: `Error: Unable to reload reply. ${err.message}`,
              }
            : msg
        )
      );
    }
  };

  // -------------------- CHAT MESSAGE RENDERING --------------------

  const renderChatMessage = (msg) => {
    if (!msg) return null;

    const codeRegex = /```([\s\S]*?)```/g;
    const parts = [];

    let lastIndex = 0;
    let match;

    while ((match = codeRegex.exec(msg)) !== null) {
      if (match.index > lastIndex) {
        parts.push({
          type: "text",
          content: msg.slice(lastIndex, match.index),
        });
      }

      parts.push({
        type: "code",
        content: match[1],
      });

      lastIndex = codeRegex.lastIndex;
    }

    if (lastIndex < msg.length) {
      parts.push({
        type: "text",
        content: msg.slice(lastIndex),
      });
    }

    return parts.map((part, index) =>
      part.type === "text" ? (
        part.content.split("\n").map((line, lineIndex) => {
          if (!line.trim()) return null;

          const urlRegex = /(https?:\/\/[^\s)]+)/g;
          const subParts = line.split(urlRegex);

          return (
            <div
              key={`${index}-${lineIndex}`}
              style={{ marginBottom: "4px" }}
            >
              {subParts.map((subPart, subIndex) =>
                /^https?:\/\//i.test(subPart) ? (
                  <a
                    key={subIndex}
                    href={subPart}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      color: "#2563eb",
                      textDecoration: "underline",
                      cursor: "pointer",
                    }}
                    onClick={(event) => {
                      event.preventDefault();
                      handleLinkClick(subPart);
                    }}
                  >
                    {subPart}
                  </a>
                ) : (
                  <span key={subIndex}>{subPart}</span>
                )
              )}
            </div>
          );
        })
      ) : (
        <pre
          key={index}
          style={{
            background: "#1f2937",
            color: "#f9fafb",
            padding: "10px",
            borderRadius: "8px",
            overflowX: "auto",
            marginTop: "6px",
          }}
        >
          <code>{part.content}</code>
        </pre>
      )
    );
  };

  // -------------------- MODAL STYLES --------------------

  const modalOverlay = {
    position: "fixed",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
    backgroundColor: "rgba(0,0,0,0.5)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1000,
  };

  const modalContent = {
    backgroundColor: "#111827",
    padding: "30px",
    borderRadius: "16px",
    width: "350px",
    display: "flex",
    flexDirection: "column",
    color: "#f9fafb",
  };

  const modalOkBtn = {
    padding: "8px 16px",
    backgroundColor: "#10b981",
    color: "#fff",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
  };

  const modalCancelBtn = {
    padding: "8px 16px",
    backgroundColor: "#f43f5e",
    color: "#fff",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
  };

  // -------------------- MAIN RENDER --------------------

  return (
    <div
      style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        height: "100%",
      }}
    >
      {/* Header */}

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "10px",
        }}
      >
        <h2>Chatbot</h2>

        <button
          onClick={startNewChat}
          style={{
            padding: "6px 12px",
            backgroundColor: "#f97316",
            color: "#fff",
            border: "none",
            borderRadius: "8px",
            cursor: "pointer",
            fontWeight: "bold",
          }}
        >
          New Chat
        </button>
      </div>

      {/* Chat Messages */}

      <div
        style={{
          flex: 1,
          padding: "10px",
          border: "1px solid #ddd",
          borderRadius: "6px",
          overflowY: "auto",
        }}
      >
        {internalChat.map((c, idx) => {
          const isBot = c.sender === "bot";
          const isEditing = editingIndex === idx;

          return (
            <div
              key={idx}
              style={{
                marginBottom: "16px",
                display: "flex",
                flexDirection: "column",
                alignItems: isBot ? "flex-start" : "flex-end",
              }}
            >
              {/* Message Bubble */}

              <div
                style={{
                  background: isBot ? "#e5e7eb" : "#4f46e5",
                  color: isBot ? "#000" : "#fff",
                  padding: "8px 12px",
                  borderRadius: "12px",
                  maxWidth: "70%",
                  wordBreak: "break-word",
                  boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
                  position: "relative",
                }}
              >
                <strong>{isBot ? "Bot" : "You"}:</strong>{" "}

                {isEditing ? (
                  <div>
                    <textarea
                      value={input}
                      onChange={(event) => setInput(event.target.value)}
                      style={{
                        width: "100%",
                        marginTop: "4px",
                        borderRadius: "6px",
                        padding: "6px",
                      }}
                      rows={Math.min(input.split("\n").length + 1, 5)}
                    />

                    <div
                      style={{
                        display: "flex",
                        justifyContent: "flex-end",
                        marginTop: "4px",
                        gap: "6px",
                      }}
                    >
                      <button
                        style={{
                          background: "#10b981",
                          color: "#fff",
                          border: "none",
                          borderRadius: "6px",
                          padding: "4px 8px",
                          cursor: "pointer",
                          fontSize: "12px",
                        }}
                        onClick={() => sendMessage(input)}
                      >
                        Send
                      </button>

                      <button
                        style={{
                          background: "#f43f5e",
                          color: "#fff",
                          border: "none",
                          borderRadius: "6px",
                          padding: "4px 8px",
                          cursor: "pointer",
                          fontSize: "12px",
                        }}
                        onClick={() => {
                          setEditingIndex(null);
                          setInput("");
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  renderChatMessage(c.message)
                )}

                {/* Timestamp */}

                <div
                  style={{
                    fontSize: "10px",
                    color: isBot ? "#555" : "#ddd",
                    marginTop: "4px",
                  }}
                >
                  {c.timestamp
                    ? new Date(c.timestamp).toLocaleTimeString()
                    : ""}
                </div>
              </div>

              {/* Message Icons */}

              <div
                style={{
                  display: "flex",
                  justifyContent: isBot ? "flex-start" : "flex-end",
                  gap: "14px",
                  marginTop: "6px",
                  marginLeft: isBot ? "8px" : "0",
                  marginRight: isBot ? "0" : "8px",
                }}
              >
                <FiCopy
                  title="Copy message"
                  onClick={() => {
                    navigator.clipboard.writeText(c.message);
                    alert("Copied to clipboard!");
                  }}
                  style={{
                    cursor: "pointer",
                    color: "#9ca3af",
                    fontSize: "16px",
                  }}
                />

                {isBot ? (
                  <FiRefreshCcw
                    title="Regenerate reply"
                    onClick={() => reloadBotMessage(idx)}
                    style={{
                      cursor: "pointer",
                      color: "#9ca3af",
                      fontSize: "16px",
                    }}
                  />
                ) : (
                  <FiEdit
                    title="Edit message"
                    onClick={() => {
                      setInput(c.message);
                      setEditingIndex(idx);
                    }}
                    style={{
                      cursor: "pointer",
                      color: "#9ca3af",
                      fontSize: "16px",
                    }}
                  />
                )}
              </div>
            </div>
          );
        })}

        <div ref={chatEndRef} />
      </div>

      {/* Message Input */}

      <div
        style={{
          marginTop: "10px",
          display: "flex",
        }}
      >
        <input
          type="text"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) =>
            event.key === "Enter" && sendMessage(input)
          }
          placeholder="Type your message..."
          style={{
            flex: 1,
            padding: "8px",
            borderRadius: "4px",
            border: "1px solid #ccc",
          }}
        />

        <button
          onClick={() => sendMessage(input)}
          style={{
            padding: "8px 16px",
            marginLeft: "8px",
            borderRadius: "4px",
            border: "none",
            background: "#007bff",
            color: "#fff",
          }}
        >
          Send
        </button>
      </div>

      {/* Course Modal */}

      {modalOpen && (
        <div style={modalOverlay}>
          <div style={modalContent}>
            <h3>Start the course?</h3>

            <label
              style={{
                marginTop: "10px",
                marginBottom: "6px",
              }}
            >
              Enter course name:
            </label>

            <input
              type="text"
              value={modalCourse}
              onChange={(event) => setModalCourse(event.target.value)}
              placeholder="Type course name here"
              style={{
                padding: "8px",
                borderRadius: "6px",
                border: "1px solid #ccc",
                marginBottom: "20px",
              }}
            />

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: "10px",
              }}
            >
              <button
                style={modalCancelBtn}
                onClick={() => setModalOpen(false)}
              >
                Cancel
              </button>

              <button
                style={modalOkBtn}
                onClick={() => {
                  setModalOpen(false);

                  Object.keys(learningData.folders).length
                    ? setFolderPopupOpen(true)
                    : addIndividualCourse();
                }}
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Folder Selection Modal */}

      {folderPopupOpen && (
        <div style={modalOverlay}>
          <div style={modalContent}>
            <h3>Select Folder for "{modalCourse}"</h3>

            <div style={{ marginTop: "10px" }}>
              {Object.keys(learningData.folders).map((folder) => (
                <div
                  key={folder}
                  style={{
                    padding: "8px",
                    margin: "6px 0",
                    background:
                      selectedFolderForCourse === folder
                        ? "#2563eb"
                        : "#374151",
                    color: "#fff",
                    borderRadius: "6px",
                    cursor: "pointer",
                  }}
                  onClick={() =>
                    setSelectedFolderForCourse(folder)
                  }
                >
                  {folder}
                </div>
              ))}
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                marginTop: "20px",
                gap: "10px",
              }}
            >
              <button
                style={modalCancelBtn}
                onClick={() => {
                  setFolderPopupOpen(false);
                  setSelectedFolderForCourse("");
                  setIndividualModalOpen(true);
                }}
              >
                Cancel
              </button>

              <button
                style={modalOkBtn}
                onClick={() => {
                  if (!selectedFolderForCourse) {
                    return alert("Select a folder!");
                  }

                  handleStartCourse(true, selectedFolderForCourse);
                }}
              >
                Add
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Individual Course Modal */}

      {individualModalOpen && (
        <div style={modalOverlay}>
          <div style={modalContent}>
            <h3>Add "{modalCourse}" as Individual Course?</h3>

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                marginTop: "20px",
                gap: "10px",
              }}
            >
              <button
                style={modalCancelBtn}
                onClick={() => setIndividualModalOpen(false)}
              >
                Cancel
              </button>

              <button
                style={modalOkBtn}
                onClick={() => handleStartCourse(true)}
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Chatbot;
