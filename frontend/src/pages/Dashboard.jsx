import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PackagePlus, PackageSearch, MapPin, CalendarDays } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { resendVerification, friendlyAuthError } from "../services/authService.js";
import { getMyItems, markRecovered, deleteReport } from "../services/firestoreService.js";
import { authedGet } from "../services/apiService.js";

export default function Dashboard() {
  const { user, role, refreshUser } = useAuth();
  const { notify } = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("lost");
  const [busy, setBusy] = useState(false);
  const [openClaims, setOpenClaims] = useState("—");
  useEffect(() => {
    authedGet(`/claims/user/${user.uid}`)
      .then((d) => setOpenClaims(d.claims.filter((c) => ["pending", "under_review"].includes(c.status)).length))
      .catch(() => {});
  }, [user.uid]);

  const load = useCallback(async () => {
    try { setItems(await getMyItems(user.uid)); }
    catch (e) { console.error(e); notify("Could not load your reports. Are the Firestore rules published?", "error"); }
    finally { setLoading(false); }
  }, [user.uid, notify]);

  useEffect(() => { load(); }, [load]);

  const resend = async () => {
    setBusy(true);
    try { await resendVerification(); notify("Verification email sent."); }
    catch (e) { notify(friendlyAuthError(e), "error"); }
    finally { setBusy(false); }
  };

  const recover = async (id) => { await markRecovered(id); notify("Marked as recovered."); load(); };
  const remove = async (item) => {
    if (!window.confirm(`Delete the report "${item.name}"? This cannot be undone.`)) return;
    try { await deleteReport(item); notify("Report deleted."); load(); }
    catch (e) { console.error(e); notify("Could not delete the report.", "error"); }
  };

  const lost = items.filter((i) => i.type === "lost");
  const found = items.filter((i) => i.type === "found");
  const recovered = items.filter((i) => i.status === "recovered").length;
  const shown = tab === "lost" ? lost : found;

  return (
    <section className="container section">
      <div className="section-head">
        <div>
          <h1>Welcome, {user.displayName || user.email}</h1>
          <p className="muted">{user.email}{role !== "student" && ` · ${role}`}</p>
        </div>
        <div className="row">
          <Link to="/report-lost" className="btn btn-primary"><PackageSearch size={18} /> Report lost</Link>
          <Link to="/report-found" className="btn btn-outline"><PackagePlus size={18} /> Report found</Link>
        </div>
      </div>

      {!user.emailVerified && (
        <div className="alert alert-warn" role="status">
          <strong>Verify your email to post reports.</strong> We sent a link to {user.email}.
          <div className="row">
            <button className="btn btn-primary" onClick={resend} disabled={busy}>Resend email</button>
            <button className="btn btn-outline" onClick={async () => { await refreshUser(); notify("Status refreshed."); }}>I've verified</button>
          </div>
        </div>
      )}

      <div className="grid grid-3 stats-row">
        <div className="stat"><strong>{lost.length}</strong><span>Lost reports</span></div>
        <div className="stat"><strong>{found.length}</strong><span>Found reports</span></div>
        <div className="stat"><strong>{recovered}</strong><span>Recovered items</span></div>
        <div className="stat"><strong>—</strong><span>Potential matches (Phase 6)</span></div>
        <div className="stat"><strong>{openClaims}</strong><span>Open claims</span></div>
      </div>

      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === "lost"} className={tab === "lost" ? "on" : ""} onClick={() => setTab("lost")}>My lost items ({lost.length})</button>
        <button role="tab" aria-selected={tab === "found"} className={tab === "found" ? "on" : ""} onClick={() => setTab("found")}>My found items ({found.length})</button>
      </div>

      {loading ? <p className="muted">Loading your reports…</p> : shown.length === 0 ? (
        <div className="empty">
          <p>No {tab} reports yet.</p>
          <Link to={tab === "lost" ? "/report-lost" : "/report-found"} className="btn btn-primary">Create one</Link>
        </div>
      ) : (
        <div className="grid grid-4">
          {shown.map((item) => (
            <article key={item.id} className="item-card">
              <div className="item-photo">
                {item.thumb ? <img src={item.thumb} alt={item.name} /> : <span>{item.name[0]}</span>}
                <span className={`tag tag-${item.type}`}>{item.type === "lost" ? "Lost" : "Found"}</span>
              </div>
              <div className="item-body">
                <h3>{item.name}</h3>
                <p className="item-meta"><MapPin size={14} /> {item.location}</p>
                <p className="item-meta"><CalendarDays size={14} /> {item.eventDate}</p>
                <p className="item-meta">Status: <strong>{item.status}</strong></p>
                <div className="row">
                  {item.type === "lost" && item.status === "active" && <Link to={`/matches/${item.id}`} className="btn btn-primary small-btn">AI matches</Link>}
                  <Link to={`/items/${item.id}`} className="btn btn-outline small-btn">View</Link>
                  {item.status === "active" && <button className="btn btn-outline small-btn" onClick={() => recover(item.id)}>Mark recovered</button>}
                  <button className="btn btn-ghost small-btn danger" onClick={() => remove(item)}>Delete</button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
