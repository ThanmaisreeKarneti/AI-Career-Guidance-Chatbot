import React, { useState } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { signInWithGoogle } from "./firebase";
import CategoryForm from "./pages/CategoryForm";
import Dashboard from "./pages/Dashboard";

function App() {
  // ---------- User State ----------
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem("user");
    return savedUser ? JSON.parse(savedUser) : null;
  });

  const [hasSelectedCategory, setHasSelectedCategory] = useState(() => {
    if (!user) return false;
    return localStorage.getItem(`${user.email}-hasSelectedCategory`) === "true";
  });

  const [isSignup, setIsSignup] = useState(false);
  const [signupData, setSignupData] = useState({ email: "", password: "", confirmPassword: "" });
  const [loginData, setLoginData] = useState({ email: "", password: "" });

  // ---------- Login ----------
  const handleLogin = (e) => {
    e.preventDefault();
    if (!loginData.email || !loginData.password) return alert("Fill both fields");

    const loggedUser = { displayName: loginData.email.split("@")[0], email: loginData.email };
    setUser(loggedUser);
    localStorage.setItem("user", JSON.stringify(loggedUser));

    // ✅ Check if category already selected
    const hasCategory = localStorage.getItem(`${loginData.email}-hasSelectedCategory`) === "true";
    setHasSelectedCategory(hasCategory);
  };

  // ---------- Signup ----------
  const handleSignup = (e) => {
    e.preventDefault();
    if (!signupData.email || !signupData.password || !signupData.confirmPassword) return alert("Fill all fields");
    if (signupData.password !== signupData.confirmPassword) return alert("Passwords do not match");

    const newUser = { displayName: signupData.email.split("@")[0], email: signupData.email };
    setUser(newUser);
    localStorage.setItem("user", JSON.stringify(newUser));
    setHasSelectedCategory(false);
  };

  // ---------- Google Login ----------
  const handleGoogleLogin = async () => {
    try {
      const result = await signInWithGoogle();
      const firebaseUser = result.user;
      if (!firebaseUser?.email) return alert("Google login failed");

      const userObj = {
        displayName: firebaseUser.displayName || firebaseUser.email.split("@")[0],
        email: firebaseUser.email,
      };

      setUser(userObj);
      localStorage.setItem("user", JSON.stringify(userObj));

      const hasCategory = localStorage.getItem(`${userObj.email}-hasSelectedCategory`) === "true";
      setHasSelectedCategory(hasCategory);
    } catch (err) {
      console.error(err);
      alert("Google login failed");
    }
  };

  // ---------- Logout ----------
  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem("user");
  };

  // ---------- Onboard Complete ----------
  const handleOnboardComplete = (selectedCategory) => {
    if (!user?.email) return;
    localStorage.setItem(`${user.email}-selectedCategory`, selectedCategory);
    localStorage.setItem(`${user.email}-hasSelectedCategory`, "true");
    setHasSelectedCategory(true);
  };

  // ---------- Show Login / Signup ----------
  if (!user) {
    return (
      <div style={containerStyle}>
        {/* Left and Right panels */}
        <div style={leftStyle}>
          <h1 style={welcomeStyle}>
            WELCOME
            <div style={{ fontSize: "20px", fontWeight: "normal" }}>to AI Chatbot</div>
          </h1>
        </div>
        <div style={rightStyle}>
          <div style={{ width: "100%", maxWidth: "350px" }}>
            <div style={tabContainerStyle}>
              <button onClick={() => setIsSignup(false)} style={{ ...tabBtnStyle, backgroundColor: !isSignup ? "#ff7e5f" : "#f9f9f9", color: !isSignup ? "white" : "black" }}>Login</button>
              <button onClick={() => setIsSignup(true)} style={{ ...tabBtnStyle, backgroundColor: isSignup ? "#ff7e5f" : "#f9f9f9", color: isSignup ? "white" : "black" }}>Sign Up</button>
            </div>
            {!isSignup ? (
              <form onSubmit={handleLogin}>
                <h2 style={formTitleStyle}>Login</h2>
                <input type="email" placeholder="Email" value={loginData.email} onChange={e => setLoginData({ ...loginData, email: e.target.value })} style={inputStyle} required />
                <input type="password" placeholder="Password" value={loginData.password} onChange={e => setLoginData({ ...loginData, password: e.target.value })} style={inputStyle} required />
                <button type="submit" style={mainBtn}>Login</button>
                <div style={orContainer}>
                  <div style={lineStyle}></div>
                  <span style={orText}>or</span>
                  <div style={lineStyle}></div>
                </div>
                <button type="button" onClick={handleGoogleLogin} style={googleBtn}>
                  <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" style={{ width: "20px", height: "20px" }} /> Continue with Google
                </button>
              </form>
            ) : (
              <form onSubmit={handleSignup}>
                <h2 style={formTitleStyle}>Sign Up</h2>
                <input type="text" placeholder="Email" value={signupData.email} onChange={e => setSignupData({ ...signupData, email: e.target.value })} style={inputStyle} required />
                <input type="password" placeholder="Password" value={signupData.password} onChange={e => setSignupData({ ...signupData, password: e.target.value })} style={inputStyle} required />
                <input type="password" placeholder="Confirm Password" value={signupData.confirmPassword} onChange={e => setSignupData({ ...signupData, confirmPassword: e.target.value })} style={inputStyle} required />
                <button type="submit" style={mainBtn}>Sign Up</button>
                <div style={orContainer}>
                  <div style={lineStyle}></div>
                  <span style={orText}>or</span>
                  <div style={lineStyle}></div>
                </div>
                <button type="button" onClick={handleGoogleLogin} style={googleBtn}>
                  <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" style={{ width: "20px", height: "20px" }} /> Continue with Google
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ---------- Routes after login ----------
  return (
    <Router>
      <Routes>
        <Route
          path="/"
          element={
            user
              ? hasSelectedCategory
                ? <Navigate to="/dashboard/learning" />
                : <Navigate to="/selectcategory" />
              : <Navigate to="/login" />
          }
        />
        <Route
          path="/selectcategory"
          element={user ? <CategoryForm user={user} onComplete={handleOnboardComplete} /> : <Navigate to="/login" />}
        />
        <Route
          path="/dashboard/*"
          element={user ? <Dashboard user={user} setUser={setUser} onLogout={handleLogout} /> : <Navigate to="/login" />}
        />
        
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </Router>
  );
}

// ---------- Styles ----------
const containerStyle = { display: "flex", width: "900px", height: "500px", borderRadius: "12px", overflow: "hidden", boxShadow: "0 8px 30px rgba(0,0,0,0.25)", margin: "40px auto" };
const leftStyle = { flex: 1, background: "linear-gradient(135deg, #ff7e5f, #feb47b)", display: "flex", alignItems: "center", justifyContent: "center", color: "white", textAlign: "center" };
const welcomeStyle = { fontSize: "52px", fontWeight: "bold", lineHeight: "1.2" };
const rightStyle = { flex: 1, backgroundColor: "#fff", display: "flex", justifyContent: "center", alignItems: "center", padding: "20px" };
const tabContainerStyle = { display: "flex", marginBottom: "20px", borderRadius: "20px", overflow: "hidden", border: "1px solid #ddd" };
const tabBtnStyle = { flex: 1, padding: "10px", border: "none", cursor: "pointer", fontWeight: "bold" };
const inputStyle = { padding: "10px", width: "100%", marginBottom: "15px", borderRadius: "8px", border: "1px solid #ccc" };
const mainBtn = { padding: "10px 20px", width: "100%", backgroundColor: "#ff7e5f", color: "white", border: "none", borderRadius: "8px", fontWeight: "bold", cursor: "pointer" };
const googleBtn = { padding: "10px 20px", width: "100%", backgroundColor: "#fff", color: "#ff7e5f", border: "1px solid #ff7e5f", borderRadius: "8px", fontWeight: "bold", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "10px"
};
const formTitleStyle = { textAlign: "center", marginBottom: "15px" };
const orContainer = { display: "flex", alignItems: "center", margin: "20px 0" };
const lineStyle = { flex: 1, height: "1px", background: "#ccc" };
const orText = { margin: "0 10px", color: "#666" };

export default App;