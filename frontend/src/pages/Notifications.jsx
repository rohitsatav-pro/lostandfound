import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { authedGet, authedPost } from "../services/apiService.js";
import "../styles/claims.css";

export default function Notifications() {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(() => authedGet("/notifications").then((d) => setRows(d.notifications)).catch((e) => setError(e.message)), []);
  useEffect(() => { load(); }, [load]);

  const markRead = async (id) => { await authedPost(`/notifications/${id}/read`); load(); };
  const markAll = async () => { await authedPost("/notifications/read-all"); load(); };
  const hasUnread = rows?.some((r) => !r.read);

  return (
    <section className="container section narrow">
      <div className="section-head">
        <h1>Notifications</h1>
        {hasUnread && <button className="btn btn-outline" onClick={markAll}>Mark all as read</button>}
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      {rows === null && !error && <p className="muted">Loading…</p>}
      {rows?.length === 0 && <div className="empty"><p>No notifications yet.</p></div>}
      <ul className="notif-list">
        {rows?.map((n) => (
          <li key={n.id} className={n.read ? "" : "unread"}>
            <div>
              <strong>{n.title}</strong>
              <p>{n.message}</p>
              <span className="muted small">{n.createdAt ? new Date(n.createdAt).toLocaleString() : ""}</span>
              {n.itemId && <> · <Link className="small" to={n.type === "match" ? `/matches/${n.itemId}` : `/items/${n.itemId}`}>Open</Link></>}
            </div>
            {!n.read && <button className="btn btn-ghost small-btn" onClick={() => markRead(n.id)}>Mark read</button>}
          </li>
        ))}
      </ul>
    </section>
  );
}
