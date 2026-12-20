import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { authedGet } from "../services/apiService.js";
import { STATUS_LABEL } from "../constants.js";
import "../styles/claims.css";

export default function Claims() {
  const { user } = useAuth();
  const [claims, setClaims] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    authedGet(`/claims/user/${user.uid}`).then((d) => setClaims(d.claims)).catch((e) => setError(e.message));
  }, [user.uid]);

  return (
    <section className="container section narrow">
      <h1>My claims</h1>
      {error && <div className="alert alert-error">{error}</div>}
      {claims === null && !error && <p className="muted">Loading your claims…</p>}
      {claims?.length === 0 && <div className="empty"><p>You haven't claimed anything yet.</p><Link to="/browse" className="btn btn-primary">Browse found items</Link></div>}
      <div className="claim-list">
        {claims?.map((c) => (
          <article key={c.id} className="claim-card">
            <div className="claim-head">
              <h3>{c.item?.name || c.itemName}</h3>
              <span className={`status status-${c.status}`}>{STATUS_LABEL[c.status] || c.status}</span>
            </div>
            <p className="muted small">Submitted {c.createdAt ? new Date(c.createdAt).toLocaleString() : ""}</p>
            <p><strong>Your explanation:</strong> {c.message}</p>
            {c.adminNote && <p className="alert alert-warn"><strong>Admin note:</strong> {c.adminNote}</p>}
            {c.status === "approved" && <p className="alert alert-success">Approved. Collect the item from the security desk and bring your student ID.</p>}
            {c.status === "returned" && <p className="alert alert-success">This item was handed over to you.</p>}
            <Link to={`/items/${c.itemId}`} className="small">View report</Link>
          </article>
        ))}
      </div>
    </section>
  );
}
