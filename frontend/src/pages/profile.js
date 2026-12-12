// src/pages/profile.js
import { getStorage, ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { getFirestore, doc, setDoc, getDoc } from "firebase/firestore";
import { app } from "../firebase"; // Firebase app

// Initialize Firebase services
const storage = getStorage(app);
const db = getFirestore(app);

// Default profile structure
const defaultProfile = {
  email: "",
  username: "",
  selectedCategory: null,
  profilePic: null,
  formData: {},
};

// ---------------- Utility functions ----------------

// Load profile from localStorage for current user
export const loadProfile = (email) => {
  const allData = localStorage.getItem("chatbot_user");
  if (!allData) return defaultProfile;
  const parsed = JSON.parse(allData);

  if (email && parsed.email === email) {
    // Merge with per-user formData
    const userForm = localStorage.getItem(`${email}-formData`);
    return {
      ...defaultProfile,
      ...parsed,
      formData: userForm ? JSON.parse(userForm) : parsed.formData || {},
    };
  }
  return parsed || defaultProfile;
};

// Save profile to localStorage for current user
export const saveProfile = (data) => {
  if (!data.email) return data;

  // Save main profile
  localStorage.setItem("chatbot_user", JSON.stringify(data));

  // Save formData separately per user
  localStorage.setItem(`${data.email}-formData`, JSON.stringify(data.formData || {}));

  // Save selectedCategory separately per user
  if (data.selectedCategory) {
    localStorage.setItem(`${data.email}-selectedCategory`, data.selectedCategory);
  }

  return data;
};

// Upload profile picture to Firebase storage & update Firestore
export const uploadProfilePic = async (file, user) => {
  if (!file || !user?.uid) return null;
  try {
    const imgRef = ref(storage, `users/${user.uid}/profile.jpg`);
    await uploadBytes(imgRef, file);
    const url = await getDownloadURL(imgRef);

    // Update Firestore
    await setDoc(doc(db, "users", user.uid), { profilePic: url }, { merge: true });

    // Update localStorage
    const profile = loadProfile(user.email);
    const updated = { ...profile, profilePic: url };
    saveProfile(updated);

    return url;
  } catch (err) {
    console.error("Upload failed:", err);
    return null;
  }
};

// Optional: fetch profile from Firestore
export const fetchProfileFromFirestore = async (uid) => {
  if (!uid) return null;
  try {
    const docRef = doc(db, "users", uid);
    const snapshot = await getDoc(docRef);
    if (snapshot.exists()) return snapshot.data();
    return null;
  } catch (err) {
    console.error("Firestore fetch failed:", err);
    return null;
  }
};

// ---------------- Default export ----------------
const profileUtils = {
  loadProfile,
  saveProfile,
  uploadProfilePic,
  fetchProfileFromFirestore,
};

export default profileUtils;
