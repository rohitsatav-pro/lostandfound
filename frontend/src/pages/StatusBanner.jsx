import { useEffect, useState } from "react";
import { firebaseConfigured } from "../services/firebase.js";
import { apiGet } from "../services/apiService.js";

// Dev-only setup check: shows whether Firebase config and the Flask backend are reachable.
export default function StatusBanner() {
  const [backend, setBackend] = useState("checking");

  useEffect(() => {
    apiGet("/health").then(() => setBackend("online")).catch(() => setBackend("offline"));
  }, []);

  if (firebaseConfigured && backend === "online") return null;

  return (
    <div className="status-banner" role="status">
      {!firebaseConfigured && <span>Firebase is not configured: copy frontend/.env.example to frontend/.env and fill it in. </span>}
      {backend === "offline" && <span>Backend is not reachable: start Flask on port 5000.</span>}
    </div>
  );
}
