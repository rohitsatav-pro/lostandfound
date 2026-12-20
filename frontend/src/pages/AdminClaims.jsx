import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { authedGet, authedPost } from "../services/apiService.js";
import { useToast } from "../context/ToastContext.jsx";
import { STATUS_LABEL } from "../constants.js";
import "../styles/claims.css";

export default function AdminClaims() {
  const { notify } = useToast();
  const [claims, setClaims] = useState(null);
  const [filter, setFilter] = useState("pending");
  const [notes, setNotes] = useState({});
  const [error, setError] = useState("");

  const load = useCallback(() => {
    authedGet(`/admin/claims${filter ? `?status=${filter}` : ""}`).then((d) => setClaims(d.claims)).catch((e) => setError(e.message));
  }, [filter]);
  useEffect(() => { load(); }, [load]);

  const act = async (id, action, label) => {
    try {
      await authedPost(`/admin/claims/${id}/${action}`, { note: notes[id] || "" });
      notify(label);
      load();
    } catch (e) { notify(e.message, "error"); }
  };

  return (
    <section className="container section">
      <div className="section-head">
        <h1>Review claims</h1>
        <select value={filter} onChange={(e) => { setClaims(null); setFilter(e.target.value); }} aria-label="Status filter">
          <option value="">All</option>
          {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      {claims === null && !error && <p className="muted">Loading…</p>}
      {claims?.length === 0 && <div className="empty"><p>No claims with this status.</p></div>}

      <div className="claim-list">
        {claims?.map((c) => (
          <article key={c.id} className="claim-card">
            <div className="claim-head">
              <h3>{c.item?.name || c.itemName}</h3>
              <span className={`status status-${c.status}`}>{STATUS_LABEL[c.status]}</span>
            </div>
            <div className="compare">
              <div>
                <h4>Claimant</h4>
                <p>{c.claimantName} · {c.claimantEmail}</p>
                <p><strong>Their answer:</strong> {c.answer || "—"}</p>
                <p><strong>Their explanation:</strong> {c.message}</p>
              </div>
              <div>
                <h4>Found report</h4>
                <p>Reported by {c.finderName}</p>
                <p><strong>Question:</strong> {c.verificationQuestion || "none set"}</p>
                <p><strong>Finder's private answer:</strong> {c.finderAnswer || "none set"}</p>
                <Link to={`/items/${c.itemId}`} className="small">Open report</Link>
              </div>
            </div>

            {["pending", "under_review"].includes(c.status) && (
              <>
                <textarea rows={2} placeholder="Note shown to the student (optional)" value={notes[c.id] || ""} onChange={(e) => setNotes({ ...notes, [c.id]: e.target.value })} />
                <div className="row">
                  {c.status === "pending" && <button className="btn btn-outline" onClick={() => act(c.id, "review", "Marked under review.")}>Mark under review</button>}
                  <button className="btn btn-primary" onClick={() => act(c.id, "approve", "Claim approved.")}>Approve</button>
                  <button className="btn btn-ghost danger" onClick={() => act(c.id, "reject", "Claim rejected.")}>Reject</button>
                </div>
              </>
            )}
            {c.status === "approved" && <div className="row"><button className="btn btn-primary" onClick={() => act(c.id, "return", "Marked as returned.")}>Mark item returned</button></div>}
            {c.adminNote && <p className="muted small">Note: {c.adminNote}</p>}
          </article>
        ))}
      </div>
    </section>
  );
}
