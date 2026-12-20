import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../services/firebase.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState("student");
  const [loading, setLoading] = useState(true);

  const readRole = async (u, force = false) => {
    const token = await u.getIdTokenResult(force);
    // Role is a server-set custom claim. Display only: the backend and Firestore rules enforce it.
    setRole(token.claims.role || "student");
  };

  useEffect(() => {
    if (!auth) { setLoading(false); return; }
    return onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) await readRole(u); else setRole("student");
      setLoading(false);
    });
  }, []);

  // Re-reads email-verified status and role claim from Firebase.
  const refreshUser = useCallback(async () => {
    if (!auth?.currentUser) return;
    await auth.currentUser.reload();
    await readRole(auth.currentUser, true);
    setUser(Object.assign(Object.create(Object.getPrototypeOf(auth.currentUser)), auth.currentUser));
  }, []);

  return (
    <AuthContext.Provider value={{ user, role, loading, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
