import React, { useState, useEffect } from "react";
const MAX_SESSIONS = 20; 
const ConfirmModal = ({ message, onConfirm, onCancel }) => (
  <div
    style={{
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
    }}
  >
    <div
      style={{
        backgroundColor: "#1f2937",
        padding: "20px",
        borderRadius: "10px",
        textAlign: "center",
        color: "#fff",
        minWidth: "300px",
      }}
    >
      <p>{message}</p>
      <div
        style={{
          marginTop: "15px",
          display: "flex",
          justifyContent: "space-around",
        }}
      >
        <button
          onClick={onConfirm}
          style={{
            padding: "6px 12px",
            borderRadius: "6px",
            border: "none",
            cursor: "pointer",
            backgroundColor: "#22c55e",
            color: "#fff",
            fontWeight: "bold",
          }}
        >
          Yes
        </button>
        <button
          onClick={onCancel}
          style={{
            padding: "6px 12px",
            borderRadius: "6px",
            border: "none",
            cursor: "pointer",
            backgroundColor: "#f43f5e",
            color: "#fff",
            fontWeight: "bold",
          }}
        >
          No
        </button>
      </div>
    </div>
  </div>
);

export default function ChatHistory({ user }) {
  const [allSessions, setAllSessions] = useState([]);
  const [modal, setModal] = useState({ visible: false, message: "", onConfirm: null });
  const [menuOpenFor, setMenuOpenFor] = useState(null);
  const userKey = user?.email;

  // ✅ Define loadChats function
  const loadChats = () => {
    const sessions = JSON.parse(localStorage.getItem(`chatSessions_${userKey}`)) || [];
    setAllSessions(sessions);
  };

  useEffect(() => {
    loadChats();

    // listen for updates from Chatbot.js
    window.addEventListener("chatHistoryUpdated", loadChats);

    // cleanup listener on unmount
    return () => {
      window.removeEventListener("chatHistoryUpdated", loadChats);
    };
  }, [userKey]);

  const sortedSessions = allSessions.slice().sort((a, b) => b.timestamp - a.timestamp);

  const confirmDeleteSession = (id) =>
    setModal({
      visible: true,
      message: "Delete this session?",
      onConfirm: () => deleteSession(id),
    });

  const deleteSession = (id) => {
    const updated = allSessions.filter((s) => s.id !== id);
    setAllSessions(updated);
    localStorage.setItem(`chatSessions_${userKey}`, JSON.stringify(updated));
    setModal({ ...modal, visible: false });
  };

  const confirmDeleteAll = () =>
    setModal({ visible: true, message: "Delete all sessions?", onConfirm: deleteAllSessions });

  const deleteAllSessions = () => {
    setAllSessions([]);
    localStorage.setItem(`chatSessions_${userKey}`, JSON.stringify([]));
    setModal({ ...modal, visible: false });
  };

  const openSession = (id) => {
  // read fresh sessions from storage (not from React state) to avoid stale data
  const storageKey = `chatSessions_${userKey}`;
  const sessions = JSON.parse(localStorage.getItem(storageKey)) || [];

  // find the session user wants to open
  const sessionToOpen = sessions.find((s) => s.id === id);
  if (!sessionToOpen) return;

  // find current running session (if any)
  const running = sessions.find((s) => s.id === "running");

  const updatedSessions = sessions
    // remove any instance of the session we're going to make "running"
    .filter((s) => s.id !== id && s.id !== "running");

  // If there's a running session with messages, save it as a permanent session
  if (running && Array.isArray(running.messages) && running.messages.length > 0) {
    const permanentSession = {
      id: Date.now(), // permanent unique id
      timestamp: running.timestamp || Date.now(),
      messages: running.messages,
    };
    updatedSessions.push(permanentSession);
  }

  // Make the requested session the new "running"
  const newRunning = {
    ...sessionToOpen,
    id: "running",
    // keep original timestamp if you want, or set new Date.now()
    timestamp: Date.now(),
  };
  updatedSessions.push(newRunning);

  // Optionally: ensure we keep number of sessions <= MAX_SESSIONS (older first)
  if (updatedSessions.length > MAX_SESSIONS) {
    // sort by timestamp ascending then slice last MAX_SESSIONS
    updatedSessions.sort((a, b) => a.timestamp - b.timestamp);
    const shrinked = updatedSessions.slice(updatedSessions.length - MAX_SESSIONS);
    localStorage.setItem(storageKey, JSON.stringify(shrinked));
  } else {
    localStorage.setItem(storageKey, JSON.stringify(updatedSessions));
  }

  // navigate to chatbot which will read the "running" session
  window.location.href = "/chatbot";
};

const shareSession = async (session) => {
  if (!session || !session.messages || session.messages.length === 0) {
    alert("No messages to share!");
    return;
  }

  try {
    // Use full backend URL (adjust if backend is hosted elsewhere)
    const backendUrl = "http://localhost:8000"; 
    const res = await fetch(`${backendUrl}/share-session`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: session.messages }),
    });

    if (!res.ok) throw new Error("Server error");

    const data = await res.json();
    // Full URL that can be opened in a browser
    const shareUrl = `${backendUrl}/shared-session/${data.url.split("/").pop()}`;

    // Copy to clipboard
    await navigator.clipboard.writeText(shareUrl);
    alert("✅ Shareable link copied to clipboard!");
  } catch (err) {
    console.error("Error sharing session:", err);
    alert("❌ Failed to create shareable link.");
  }
};


  return (
    <div style={{ padding: "10px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h2>Chat History</h2>
        {sortedSessions.length > 0 && (
          <button
            onClick={confirmDeleteAll}
            style={{
              padding: "6px 12px",
              borderRadius: "6px",
              border: "none",
              cursor: "pointer",
              backgroundColor: "#f43f5e",
              color: "#fff",
              fontWeight: "bold",
            }}
          >
            Delete All Chats
          </button>
        )}
      </div>

      {sortedSessions.length === 0 && <p>No chat sessions yet.</p>}

      {sortedSessions.map((s) => (
        <div
          key={s.id}
          style={{
            marginBottom: "20px",
            border: "1px solid #374151",
            borderRadius: "6px",
            padding: "10px",
            backgroundColor: "#111827",
            position: "relative",
          }}
        >
          <div style={{ position: "absolute", top: "10px", right: "10px" }}>
            <button
              onClick={() => setMenuOpenFor(menuOpenFor === s.id ? null : s.id)}
              style={{
                background: "transparent",
                border: "none",
                color: "#fff",
                cursor: "pointer",
                fontSize: "18px",
              }}
            >
              ⋮
            </button>
            {menuOpenFor === s.id && (
              <div
                style={{
                  position: "absolute",
                  right: 0,
                  background: "#1f2937",
                  border: "1px solid #374151",
                  borderRadius: "6px",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{ padding: "6px 10px", cursor: "pointer" }}
                  onClick={() => {
                    confirmDeleteSession(s.id);
                    setMenuOpenFor(null);
                  }}
                >
                  Delete
                </div>
                <div
                  style={{ padding: "6px 10px", cursor: "pointer" }}
                  onClick={() => {
                    openSession(s.id);
                    setMenuOpenFor(null);
                  }}
                >
                  Open
                </div>
                 <div
                  style={{ padding: "6px 10px", cursor: "pointer" }}
                  onClick={() => {
                    shareSession(s);
                    setMenuOpenFor(null);
                  }}
                >
                  Share
                </div>
              </div>
            )}
          </div>

          <strong>Date: {new Date(s.timestamp).toLocaleString()}</strong>
          <div style={{ marginTop: "10px", paddingLeft: "10px" }}>
            {s.messages
              .slice()
              .reverse()
              .map((m, idx) => (
                <div key={idx} style={{ marginBottom: "4px" }}>
                  <strong>{m.sender === "user" ? "You:" : "Bot:"}</strong> {m.message}
                </div>
              ))}
          </div>
        </div>
      ))}

      {modal.visible && (
        <ConfirmModal
          message={modal.message}
          onConfirm={modal.onConfirm}
          onCancel={() => setModal({ ...modal, visible: false })}
        />
      )}
    </div>
  );
}
