import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import ChartCanvas from "../components/ChartCanvas.jsx";
import { authedGet, authedPost } from "../services/apiService.js";
import { getExpiryDays, saveExpiryDays } from "../services/firestoreService.js";
import { useToast } from "../context/ToastContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import "../styles/admin.css";

const NAVY = "#0b2545", BLUE = "#2a6fdb", SKY = "#9cc3f5", RED = "#c0262d";
const PAGE = 10;

function Pager({ page, pages, setPage }) {
  if (pages <= 1) return null;
  return (
    <div className="pager">
      <button className="btn btn-outline small-btn" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</button>
      <span className="muted small">Page {page + 1} of {pages}</span>
      <button className="btn btn-outline small-btn" disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}>Next</button>
    </div>
  );
}

function Overview({ a }) {
  const t = a.totals;
  const cards = [
    ["Users", t.users], ["Lost reports", t.lost], ["Found reports", t.found], ["Active reports", t.active],
    ["Pending claims", t.pendingClaims], ["Returned items", t.recovered], ["Expired reports", t.expired],
  ];
  const cats = Object.entries(a.byCategory);
  const locs = Object.entries(a.byLocation);
  return (
    <>
      <div className="grid grid-4 stat-grid">{cards.map(([l, v]) => <div key={l} className="stat"><strong>{v}</strong><span>{l}</span></div>)}</div>
      <div className="chart-grid">
        <div className="chart-card"><h3>Lost vs found reports</h3>
          <ChartCanvas type="doughnut" data={{ labels: ["Lost", "Found"], datasets: [{ data: [t.lost, t.found], backgroundColor: [RED, BLUE] }] }} /></div>
        <div className="chart-card"><h3>Recovery success rate: {(a.recovery.rate * 100).toFixed(1)}%</h3>
          <ChartCanvas type="doughnut" data={{ labels: ["Recovered", "Not yet recovered"], datasets: [{ data: [a.recovery.recovered, Math.max(a.recovery.total - a.recovery.recovered, 0)], backgroundColor: ["#046c4e", "#dbe4f0"] }] }} /></div>
        <div className="chart-card wide"><h3>Items by category</h3>
          <ChartCanvas type="bar" data={{ labels: cats.map(([k]) => k), datasets: [{ label: "Reports", data: cats.map(([, v]) => v), backgroundColor: NAVY }] }} options={{ plugins: { legend: { display: false } } }} /></div>
        <div className="chart-card wide"><h3>Campus hotspots (by location chosen in reports)</h3>
          <ChartCanvas type="bar" data={{ labels: locs.map(([k]) => k), datasets: [
            { label: "Lost", data: locs.map(([, v]) => v.lost), backgroundColor: RED },
            { label: "Found", data: locs.map(([, v]) => v.found), backgroundColor: BLUE }] }} /></div>
        <div className="chart-card wide"><h3>Monthly reports (last 6 months)</h3>
          <ChartCanvas type="line" data={{ labels: a.monthly.map((m) => m.month), datasets: [
            { label: "Lost", data: a.monthly.map((m) => m.lost), borderColor: RED, backgroundColor: RED, tension: .3 },
            { label: "Found", data: a.monthly.map((m) => m.found), borderColor: BLUE, backgroundColor: BLUE, tension: .3 }] }} /></div>
      </div>
      {a.recovery.total === 0 && <p className="muted">Charts fill in as students report items.</p>}
    </>
  );
}

function Items({ items, setItems }) {
  const { notify } = useToast();
  const [f, setF] = useState({ q: "", type: "", status: "" });
  const [page, setPage] = useState(0);
  const rows = useMemo(() => items.filter((i) =>
    (!f.type || i.type === f.type) && (!f.status || i.status === f.status) &&
    (!f.q || [i.name, i.category, i.location, i.ownerName].join(" ").toLowerCase().includes(f.q.toLowerCase()))), [items, f]);
  const pages = Math.ceil(rows.length / PAGE);
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setPage(0); };

  const changeStatus = async (id, status) => {
    try {
      await authedPost(`/admin/items/${id}/status`, { status });
      setItems(items.map((i) => (i.id === id ? { ...i, status } : i)));
      notify(`Status changed to ${status}.`);
    } catch (e) { notify(e.message, "error"); }
  };

  return (
    <>
      <div className="filters">
        <input className="text-filter" placeholder="Search name, category, location, reporter…" value={f.q} onChange={set("q")} />
        <select value={f.type} onChange={set("type")}><option value="">Lost &amp; found</option><option value="lost">Lost</option><option value="found">Found</option></select>
        <select value={f.status} onChange={set("status")}><option value="">Any status</option>{["active", "handover_pending", "recovered", "expired", "removed"].map((s) => <option key={s}>{s}</option>)}</select>
      </div>
      <div className="table-wrap"><table>
        <thead><tr><th>Item</th><th>Type</th><th>Category</th><th>Location</th><th>Reporter</th><th>Reported</th><th>Status</th><th /></tr></thead>
        <tbody>{rows.slice(page * PAGE, page * PAGE + PAGE).map((i) => (
          <tr key={i.id}>
            <td>{i.name}</td><td><span className={`tag tag-${i.type}`}>{i.type}</span></td><td>{i.category}</td><td>{i.location}</td>
            <td>{i.ownerName}</td><td>{i.createdAt ? new Date(i.createdAt).toLocaleDateString() : ""}</td>
            <td>
              <select value={i.status} onChange={(e) => changeStatus(i.id, e.target.value)} aria-label="Change status">
                {!["active", "expired", "removed", "recovered"].includes(i.status) && <option disabled>{i.status}</option>}
                {["active", "recovered", "expired", "removed"].map((s) => <option key={s}>{s}</option>)}
              </select>
            </td>
            <td><Link to={`/items/${i.id}`}>View</Link></td>
          </tr>))}
        </tbody>
      </table></div>
      {rows.length === 0 && <p className="muted">No reports match.</p>}
      <Pager page={page} pages={pages} setPage={setPage} />
    </>
  );
}

function Users({ users, setUsers }) {
  const { notify } = useToast();
  const { user: me } = useAuth();
  const [q, setQ] = useState("");
  const [page, setPage] = useState(0);
  const rows = users.filter((u) => [u.email, u.name, u.role].join(" ").toLowerCase().includes(q.toLowerCase()));
  const pages = Math.ceil(rows.length / PAGE);

  const toggle = async (u) => {
    try {
      await authedPost(`/admin/users/${u.uid}/disabled`, { disabled: !u.disabled });
      setUsers(users.map((x) => (x.uid === u.uid ? { ...x, disabled: !u.disabled } : x)));
      notify(u.disabled ? "Account enabled." : "Account disabled.");
    } catch (e) { notify(e.message, "error"); }
  };

  return (
    <>
      <div className="filters"><input className="text-filter" placeholder="Search email, name or role…" value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} /></div>
      <div className="table-wrap"><table>
        <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Email verified</th><th>Joined</th><th>Account</th></tr></thead>
        <tbody>{rows.slice(page * PAGE, page * PAGE + PAGE).map((u) => (
          <tr key={u.uid}>
            <td>{u.name || "—"}</td><td>{u.email}</td><td>{u.role}</td><td>{u.verified ? "Yes" : "No"}</td>
            <td>{u.createdAt ? new Date(u.createdAt).toLocaleDateString() : ""}</td>
            <td>{u.uid === me.uid ? <span className="muted small">You</span> :
              <button className="btn btn-outline small-btn" onClick={() => toggle(u)}>{u.disabled ? "Enable" : "Disable"}</button>}</td>
          </tr>))}
        </tbody>
      </table></div>
      <Pager page={page} pages={pages} setPage={setPage} />
    </>
  );
}

function Settings() {
  const { notify } = useToast();
  const [days, setDays] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { getExpiryDays().then((d) => setDays(String(d))); }, []);

  const save = async (e) => {
    e.preventDefault();
    const n = Number(days);
    if (!Number.isInteger(n) || n < 1 || n > 365) { notify("Enter a whole number from 1 to 365.", "error"); return; }
    try { await saveExpiryDays(n); notify("Expiry duration saved. It applies to new reports."); }
    catch (err) { console.error(err); notify("Could not save. Are the new Firestore rules published?", "error"); }
  };
  const runNow = async () => {
    setBusy(true);
    try { const r = await authedPost("/admin/expire-now"); notify(`${r.expired} report(s) expired.`); }
    catch (err) { notify(err.message, "error"); }
    finally { setBusy(false); }
  };

  return (
    <div className="settings">
      <form onSubmit={save} className="field">
        <label htmlFor="days">Report expiry (days)</label>
        <input id="days" type="number" min="1" max="365" value={days} onChange={(e) => setDays(e.target.value)} />
        <span className="muted small">Applies to newly created reports. The backend checks for expired reports every hour.</span>
        <button className="btn btn-primary">Save</button>
      </form>
      <div>
        <h3>Expiry check</h3>
        <p className="muted small">Marks overdue active reports as expired and notifies their owners.</p>
        <button className="btn btn-outline" onClick={runNow} disabled={busy}>{busy ? "Running…" : "Run expiry check now"}</button>
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const [tab, setTab] = useState("overview");
  const [analytics, setAnalytics] = useState(null);
  const [items, setItems] = useState([]);
  const [users, setUsers] = useState([]);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const [a, i, u] = await Promise.allSettled([authedGet("/admin/analytics"), authedGet("/admin/items"), authedGet("/admin/users")]);
    if (a.status === "fulfilled") setAnalytics(a.value); else setError(a.reason.message);
    if (i.status === "fulfilled") setItems(i.value.items);
    if (u.status === "fulfilled") setUsers(u.value.users);
  }, []);
  useEffect(() => { load(); }, [load]);

  const tabs = [["overview", "Overview"], ["items", "Reports"], ["users", "Users"], ["settings", "Settings"]];
  return (
    <section className="container section">
      <div className="section-head">
        <h1>Admin dashboard</h1>
        <div className="row"><Link to="/admin/claims" className="btn btn-primary">Review claims</Link><Link to="/security" className="btn btn-outline">Security desk</Link></div>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="tabs" role="tablist">
        {tabs.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>{l}</button>)}
      </div>
      {!analytics && !error && <p className="muted">Loading analytics…</p>}
      {tab === "overview" && analytics && <Overview a={analytics} />}
      {tab === "items" && <Items items={items} setItems={setItems} />}
      {tab === "users" && <Users users={users} setUsers={setUsers} />}
      {tab === "settings" && <Settings />}
    </section>
  );
}
