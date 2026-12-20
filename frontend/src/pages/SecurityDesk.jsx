import { useCallback, useEffect, useState } from "react";
import { authedGet, authedPost } from "../services/apiService.js";
import { useToast } from "../context/ToastContext.jsx";
import "../styles/admin.css";

export default function SecurityDesk() {
  const { notify } = useToast();
  const [data, setData] = useState(null);
  const [q, setQ] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(() => authedGet("/security/overview").then(setData).catch((e) => setError(e.message)), []);
  useEffect(() => { load(); }, [load]);

  const act = async (path, message) => {
    try { await authedPost(path); notify(message); load(); } catch (e) { notify(e.message, "error"); }
  };
  const match = (...parts) => parts.join(" ").toLowerCase().includes(q.toLowerCase());

  return (
    <section className="container section">
      <h1>Security desk</h1>
      <div className="filters"><input className="text-filter" placeholder="Search items or students…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      {error && <div className="alert alert-error">{error}</div>}
      {!data && !error && <p className="muted">Loading…</p>}

      {data && (
        <>
          <h2>Found items for the desk ({data.received.length})</h2>
          {data.received.filter((i) => match(i.name, i.category, i.location)).length === 0 && <p className="muted">Nothing here.</p>}
          <div className="claim-list">
            {data.received.filter((i) => match(i.name, i.category, i.location)).map((i) => (
              <article key={i.id} className="desk-row">
                <div className="desk-thumb">{i.thumb ? <img src={i.thumb} alt={i.name} /> : i.name[0]}</div>
                <div><strong>{i.name}</strong><p className="muted small">{i.category} · found at {i.location} · {i.eventDate}</p></div>
                {i.deskReceived
                  ? <span className="status status-approved">Received</span>
                  : <button className="btn btn-primary small-btn" onClick={() => act(`/security/items/${i.id}/received`, "Marked as received.")}>Confirm received</button>}
              </article>
            ))}
          </div>

          <h2>Pending handovers ({data.pending.length})</h2>
          <p className="muted small">Approved by an admin. Check the student's ID, then confirm the handover.</p>
          {data.pending.filter((c) => match(c.itemName, c.claimantName, c.claimantEmail)).length === 0 && <p className="muted">No approved handovers waiting.</p>}
          <div className="claim-list">
            {data.pending.filter((c) => match(c.itemName, c.claimantName, c.claimantEmail)).map((c) => (
              <article key={c.id} className="desk-row">
                <div><strong>{c.itemName}</strong><p className="muted small">Collect: {c.claimantName} · {c.claimantEmail}</p></div>
                <button className="btn btn-primary small-btn" onClick={() => act(`/admin/claims/${c.id}/return`, "Handover confirmed.")}>Confirm handed over</button>
              </article>
            ))}
          </div>

          <h2>Completed handovers</h2>
          {data.completed.length === 0 && <p className="muted">None yet.</p>}
          <ul className="notif-list">{data.completed.map((c) => <li key={c.id}><span>{c.itemName} → {c.claimantName}</span><span className="muted small">{c.updatedAt ? new Date(c.updatedAt).toLocaleString() : ""}</span></li>)}</ul>
        </>
      )}
    </section>
  );
}
