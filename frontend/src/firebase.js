// src/firebase.js
import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, signInWithPopup } from "firebase/auth";

// ✅ Replace with your Firebase config
const firebaseConfig = {
  apiKey: "AIzaSyC3634KcZNDBl2HoyUqq3tPSJBlpKazSww",
  authDomain: "careerguidance-c1cc8.firebaseapp.com",
  projectId: "careerguidance-c1cc8",
  storageBucket: "careerguidance-c1cc8.appspot.com",
  messagingSenderId: "careerguidance-c1cc8",
  appId: "careerguidance-c1cc8"
};

// Initialize Firebase app
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
const auth = getAuth(app);
const provider = new GoogleAuthProvider();

// ✅ Always ask user which account to use (prevents auto-login)
provider.setCustomParameters({
  prompt: "select_account"
});

// ✅ Prevent multiple popups
let isSigningIn = false;

const signInWithGoogle = async () => {
  if (isSigningIn) return; // avoid duplicate clicks
  isSigningIn = true;

  try {
    const result = await signInWithPopup(auth, provider);
    return result; // contains user info
  } catch (error) {
    console.error("Firebase Google login error:", error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

// ✅ Export everything only once
export { app, auth, provider, signInWithGoogle };
