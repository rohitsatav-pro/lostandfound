import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  sendEmailVerification,
  sendPasswordResetEmail,
  updateProfile,
} from "firebase/auth";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "./firebase.js";

// Turns Firebase error codes into messages a student can act on.
export function friendlyAuthError(err) {
  const map = {
    "auth/email-already-in-use": "An account with this email already exists. Try logging in instead.",
    "auth/invalid-email": "That email address doesn't look right.",
    "auth/weak-password": "Choose a stronger password (at least 6 characters).",
    "auth/user-not-found": "Email or password is incorrect.",
    "auth/wrong-password": "Email or password is incorrect.",
    "auth/invalid-credential": "Email or password is incorrect.",
    "auth/too-many-requests": "Too many attempts. Wait a few minutes and try again.",
    "auth/network-request-failed": "Network problem. Check your internet connection.",
    "auth/popup-closed-by-user": "The Google sign-in window was closed before finishing.",
    "auth/operation-not-allowed": "This sign-in method is not enabled in the Firebase Console.",
  };
  return map[err?.code] || "Something went wrong. Please try again.";
}

function requireFirebase() {
  if (!auth) throw new Error("Firebase is not configured. Fill in frontend/.env and restart npm run dev.");
}

async function createProfileIfMissing(user, extra = {}) {
  const ref = doc(db, "users", user.uid);
  const snap = await getDoc(ref);
  if (snap.exists()) return;
  // Note: no 'role' field here. Roles are server-controlled custom claims.
  await setDoc(ref, {
    name: extra.name || user.displayName || "",
    email: user.email,
    campus: extra.campus || "",
    studentId: extra.studentId || "",
    createdAt: serverTimestamp(),
  });
}

export async function registerStudent({ name, email, password, campus, studentId }) {
  requireFirebase();
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(cred.user, { displayName: name });
  let profileSaved = true;
  try {
    await createProfileIfMissing(cred.user, { name, campus, studentId });
  } catch (e) {
    console.error("Profile save failed (check Firestore rules):", e);
    profileSaved = false;
  }
  let verificationSent = true;
  try {
    await sendEmailVerification(cred.user);
  } catch (e) {
    console.error("Verification email failed:", e);
    verificationSent = false;
  }
  return { user: cred.user, profileSaved, verificationSent };
}

export async function loginWithEmail(email, password) {
  requireFirebase();
  return (await signInWithEmailAndPassword(auth, email, password)).user;
}

export async function loginWithGoogle() {
  requireFirebase();
  const cred = await signInWithPopup(auth, new GoogleAuthProvider());
  try { await createProfileIfMissing(cred.user); } catch (e) { console.error(e); }
  return cred.user;
}

export const logout = () => signOut(auth);
export const sendReset = (email) => { requireFirebase(); return sendPasswordResetEmail(auth, email); };
export const resendVerification = () => sendEmailVerification(auth.currentUser);
