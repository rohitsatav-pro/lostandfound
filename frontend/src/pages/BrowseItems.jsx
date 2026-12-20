import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import ItemCard from "../components/ItemCard.jsx";
import { CATEGORIES, LOCATIONS } from "../constants.js";
import { getBrowseItems, isExpired } from "../services/firestoreService.js";
import "../styles/browse.css";

const PAGE = 12;

export default function BrowseItems() {
  const [params] = useSearchParams();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [shown, setShown] = useState(PAGE);
  const [f, setF] = useState({ q: params.get("q") || "", type: "", category: "", location: "", since: "", status: "active", sort: "newest" });
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setShown(PAGE); };

  useEffect(() => {
    getBrowseItems().then(setItems).catch((e) => { console.error(e); setError("Could not load items. Check that you are logged in and the Firestore rules are published."); })
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = f.q.trim().toLowerCase();
    const list = items.filter((i) => {
      if (i.status === "active" && isExpired(i)) return false;
      if (f.status && i.status !== f.status) return false;
      if (f.type && i.type !== f.type) return false;
      if (f.category && i.category !== f.category) return false;
      if (f.location && i.location !== f.location) return false;
      if (f.since && (i.eventDate || "") < f.since) return false;
      if (q) {
        const hay = [i.name, i.description, i.color, i.brand, i.category, i.location, i.features].join(" ").toLowerCase();
        if (!q.split(/\s+/).every((w) => hay.includes(w))) return false;
      }
      return true;
    });
    const secs = (i) => i.createdAt?.seconds || 0;
    if (f.sort === "oldest") list.sort((a, b) => secs(a) - secs(b));
    else if (f.sort === "name") list.sort((a, b) => a.name.localeCompare(b.name));
    else list.sort((a, b) => secs(b) - secs(a));
    return list;
  }, [items, f]);

  return (
    <section className="container section">
      <h1>Browse items</h1>
      <div className="filters">
        <div className="search-bar wide">
          <Search size={18} />
          <input type="search" value={f.q} onChange={set("q")} placeholder="Search by name, color, brand, description…" aria-label="Search items" />
        </div>
        <select value={f.type} onChange={set("type")} aria-label="Type"><option value="">Lost &amp; found</option><option value="lost">Lost only</option><option value="found">Found only</option></select>
        <select value={f.category} onChange={set("category")} aria-label="Category"><option value="">All categories</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
        <select value={f.location} onChange={set("location")} aria-label="Location"><option value="">All locations</option>{LOCATIONS.map((c) => <option key={c}>{c}</option>)}</select>
        <select value={f.status} onChange={set("status")} aria-label="Status"><option value="active">Active</option><option value="recovered">Recovered</option><option value="">Any status</option></select>
        <label className="date-filter">From <input type="date" value={f.since} onChange={set("since")} /></label>
        <select value={f.sort} onChange={set("sort")} aria-label="Sort"><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="name">Name A–Z</option></select>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {loading ? <p className="muted">Loading items…</p> : filtered.length === 0 ? (
        <div className="empty"><p>No items match your search.</p><p className="muted small">Try fewer filters, or check again later.</p></div>
      ) : (
        <>
          <p className="muted small" aria-live="polite">Showing {Math.min(shown, filtered.length)} of {filtered.length} items</p>
          <div className="grid grid-4">{filtered.slice(0, shown).map((i) => <ItemCard key={i.id} item={i} />)}</div>
          {shown < filtered.length && <div className="center-row"><button className="btn btn-outline" onClick={() => setShown(shown + PAGE)}>Load more</button></div>}
        </>
      )}
    </section>
  );
}
