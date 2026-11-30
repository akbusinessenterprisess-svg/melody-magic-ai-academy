// Melody Magic AI Academy Firebase client setup
// This is a public web-app configuration. Never put service-account keys here.
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, updateProfile, sendPasswordResetEmail } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyB-pmHqEOQfoWqIwzPPCvB5Gun5_mT5Hic",
  authDomain: "melody-magic-ai-academy.firebaseapp.com",
  projectId: "melody-magic-ai-academy",
  storageBucket: "melody-magic-ai-academy.firebasestorage.app",
  messagingSenderId: "846406793827",
  appId: "1:846406793827:web:e0fdbe2108743381439656",
  measurementId: "G-VMJDT9D9HS"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export { onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, updateProfile, sendPasswordResetEmail, doc, getDoc, setDoc, serverTimestamp };
