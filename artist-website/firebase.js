// Firebase client module for the published Amol Kamble artist website.
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.10.0/firebase-app.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/12.10.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyB-pmHqEOQfoWqIwzPPCvB5Gun5_mT5Hic",
  authDomain: "melody-magic-ai-academy.firebaseapp.com",
  projectId: "melody-magic-ai-academy",
  storageBucket: "melody-magic-ai-academy.firebasestorage.app",
  messagingSenderId: "846406793827",
  appId: "1:846406793827:web:e0fdbe2108743381439656",
  measurementId: "G-VMJDT9D9HS"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export { onAuthStateChanged, signInWithEmailAndPassword, signOut };
