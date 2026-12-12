// src/pages/JobApplication.js
import React, { useState, useEffect } from "react";

function JobApplication({ user, addNotification }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [jobResults, setJobResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [completedFolders, setCompletedFolders] = useState([]);
  

  // ---------------- Load Completed Folders ----------------
  useEffect(() => {
    const storageKey = `learningData_${user?.email}`;
    const learningData =
      JSON.parse(localStorage.getItem(storageKey)) || { completedFolders: [] };
    const uniqueFolders = [...new Set(learningData.completedFolders || [])];
    setCompletedFolders(uniqueFolders);
  }, [user]);

  // ---------------- Delete Folder ----------------
  const handleDeleteFolder = (folderName) => {
    if (!window.confirm(`Are you sure you want to delete "${folderName}"?`)) return;

    const updatedFolders = completedFolders.filter((f) => f !== folderName);
    setCompletedFolders(updatedFolders);

    // Update localStorage
    const storageKey = `learningData_${user?.email}`;
    const learningData =
      JSON.parse(localStorage.getItem(storageKey)) || { completedFolders: [] };
    learningData.completedFolders = updatedFolders;
    localStorage.setItem(storageKey, JSON.stringify(learningData));

    if (addNotification)
      addNotification(`🗑 You deleted completed course: ${folderName}`);
  };

  // ---------------- Job Search ----------------
  const handleSearch = () => {
    if (!searchTerm) return;
    setLoading(true);
    setJobResults([]);

    const term = searchTerm.toLowerCase();
    const govtKeywords = ["govt", "government", "navy", "army", "air force", "railway", "police"];
    
    let results = [];

    // ---------- Government Jobs ----------
    const isGovt = govtKeywords.some((kw) => term.includes(kw));
    if (isGovt) {
      results.push({
        id: searchTerm + "_govt",
        title: searchTerm + " (Government)",
        links: {
          linkedin: `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(searchTerm)}`,
          naukri: `https://www.naukri.com/${encodeURIComponent(searchTerm)}-jobs`,
        },
      });
    }

    // ---------- Completed Folder Jobs ----------
    const matchedFolders = completedFolders.filter(f =>
      f.toLowerCase().includes(term)
    );
    matchedFolders.forEach((folder) => {
      const combinedSearch = `${folder} ${searchTerm}`;
      results.push({
        id: folder + "_folder",
        title: combinedSearch,
        links: {
          linkedin: `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(combinedSearch)}`,
          naukri: `https://www.naukri.com/${encodeURIComponent(combinedSearch)}-jobs`,
        },
      });
    });

    // ---------- Default Search if nothing matched ----------
    if (!isGovt && matchedFolders.length === 0) {
      results.push({
        id: searchTerm + "_default",
        title: searchTerm,
        links: {
          linkedin: `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(searchTerm)}`,
          naukri: `https://www.naukri.com/${encodeURIComponent(searchTerm)}-jobs`,
        },
      });
    }

    setJobResults(results);
    setLoading(false);
  };

  // ---------------- Open job link ----------------
  const handleJobClick = (url, title) => {
    window.open(url, "_blank");
    if (addNotification) addNotification(`🎉 You accessed: ${title}`);
  };

  // ---------------- Render ----------------
  return (
    <div style={{ padding: "30px", minHeight: "100vh", background: "#000", color: "#fff" }}>
      <h1 style={{ color: "#facc15" }}>💼 Job Applications</h1>

      {/* Search Bar */}
      <div style={{ display: "flex", margin: "20px 0" }}>
        <input
          type="text"
          placeholder="Search for a job role..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{ flex: 1, padding: "10px", borderRadius: "8px 0 0 8px" }}
        />
        <button
          onClick={handleSearch}
          style={{ padding: "10px 20px", background: "#facc15", borderRadius: "0 8px 8px 0", cursor: "pointer" }}
        >
          Search
        </button>
      </div>

      {/* Completed Folders */}
      <h2 style={{ margin: "10px 0 20px", color: "#10b981" }}>📁 Completed Courses / Folders</h2>
<div style={{ background: "#111827", borderRadius: "16px", padding: "24px", marginBottom: "40px" }}>
  {completedFolders.length > 0 ? (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "20px" }}>
      {completedFolders.map((folder) => (
        <div key={folder} style={{ background: "#1f2937", padding: "18px", borderRadius: "12px", position: "relative" }}>
          <button
            onClick={() => handleDeleteFolder(folder)}
            style={{ position: "absolute", top: "10px", right: "10px", background: "#ef4444", color: "#fff", border: "none", borderRadius: "6px", padding: "6px 10px", cursor: "pointer" }}
          >
            🗑 Delete
          </button>
          <h3 style={{ marginBottom: "10px", color: "#facc15" }}>{folder} ✅ Completed</h3>

          {/* ✅ Job Recommendation Links */}
          <div style={{ display: "flex", gap: "10px", marginTop: "10px" }}>
            <button
              style={{ flex: 1, padding: "10px", background: "#0a66c2", color: "#fff", borderRadius: "6px", cursor: "pointer" }}
              onClick={() => window.open(`https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(folder)}`, "_blank")}
            >
              LinkedIn
            </button>
            <button
              style={{ flex: 1, padding: "10px", background: "#ff6600", color: "#fff", borderRadius: "6px", cursor: "pointer" }}
              onClick={() => window.open(`https://www.naukri.com/${encodeURIComponent(folder)}-jobs`, "_blank")}
            >
              Naukri
            </button>
          </div>
        </div>
      ))}
    </div>
  ) : (
    <p style={{ textAlign: "center", color: "#9ca3af" }}>No completed courses yet.</p>
  )}
</div>


      {/* Loading */}
      {loading && <p>Loading jobs...</p>}

      {/* Job Cards */}
      {jobResults.length > 0 && (
        <>
          <h2 style={{ color: "#facc15", marginBottom: "20px" }}>🔍 Search Results</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(350px, 1fr))", gap: "20px" }}>
            {jobResults.map((job) => (
              <div key={job.id} style={{ background: "#1f2937", padding: "20px", borderRadius: "12px" }}>
                <h3 style={{ color: "#facc15" }}>{job.title}</h3>
                <div style={{ display: "flex", gap: "10px", marginTop: "10px" }}>
                  <button
                    style={{ flex: 1, padding: "10px", background: "#0a66c2", color: "#fff", borderRadius: "6px", cursor: "pointer" }}
                    onClick={() => handleJobClick(job.links.linkedin, job.title)}
                  >
                    LinkedIn
                  </button>
                  <button
                    style={{ flex: 1, padding: "10px", background: "#ff6600", color: "#fff", borderRadius: "6px", cursor: "pointer" }}
                    onClick={() => handleJobClick(job.links.naukri, job.title)}
                  >
                    Naukri
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default JobApplication;
