import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { MapPin, CalendarDays, Sparkles } from "lucide-react";
import { getItem } from "../services/firestoreService.js";
import { authedGet, authedPost } from "../services/apiService.js";
import { useToast } from "../context/ToastContext.jsx";
import "../styles/browse.css";

const pct = (x) => (x == null ? "n/a" : `${(x * 100).toFixed(1)}%`);

export default function MatchResults() {
  const { id } = useParams();
  const { notify } = useToast();
  const [lost, setLost] = useState(null);
  const [result, setResult] = useState(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setLost(await getItem(id));
      setResult(await authedGet(`/matches/${id}`));
    } catch (e) { setError(e.message); }
  }, [id]);
  useEffect(() => { load(); }, [load]);

  const run = async () => {
    setError(""); setRunning(true);
    try {
      const data = await authedPost(`/match/${id}`);
      setResult(data);
      notify(data.matches.length ? `We found ${data.matches.length} possible match${data.matches.length > 1 ? "es" : ""} for your lost item.` : "No similar found reports yet.", data.matches.length ? "success" : "error");
    } catch (e) { setError(e.message); }
    finally { setRunning(false); }
  };

  return (
    <section className="container section">
      <Link to="/dashboard" className="muted small">← Dashboard</Link>
      <h1>AI match results</h1>
      {lost && <p className="muted">Lost item: <strong>{lost.name}</strong> · {lost.category} · {lost.location}</p>}

      <button className="btn btn-primary" onClick={run} disabled={running}><Sparkles size={16} /> {result?.ran ? "Run matching again" : "Find matches"}</button>
      {running && <p className="muted" role="status">AI is analyzing your item and searching for similar found reports… The first run can take a few minutes while the model downloads.</p>}
      {error && <div className="alert alert-error" role="alert">{error}</div>}

      {result?.ran && !running && (
        result.matches.length === 0 ? (
          <div className="empty"><p>No found reports are similar enough yet.</p>
            <p className="muted small">Compared with {result.meta?.considered ?? 0} found report(s). Try again after more items are reported.</p></div>
        ) : (
          <div className="match-list">
            {result.matches.map((m, idx) => (
              <article key={m.found_item_id} className="match-card">
                <span className="rank">#{idx + 1}</span>
                <div className="match-photo">{m.item?.thumb ? <img src={m.item.thumb} alt={m.item.name} /> : <span>{m.item?.name?.[0]}</span>}</div>
                <div className="match-body">
                  <h3>{m.item?.name}</h3>
                  <p className="item-meta">{m.item?.category}</p>
                  <p className="item-meta"><MapPin size={14} /> {m.item?.location}</p>
                  <p className="item-meta"><CalendarDays size={14} /> {m.item?.eventDate}</p>
                  <div className="row">
                    <Link to={`/items/${m.found_item_id}`} className="btn btn-outline small-btn">View details</Link>
                    <Link to={`/items/${m.found_item_id}`} className="btn btn-primary small-btn">Submit claim</Link>
                  </div>
                </div>
                <div className="score">
                  <strong>{pct(m.similarity_score)}</strong>
                  <span>similarity score</span>
                  <small>image {pct(m.image_similarity)} · text {pct(m.text_similarity)}</small>
                </div>
              </article>
            ))}
          </div>
        )
      )}
      {result?.ran && <p className="muted small">Scores come from CLIP ({result.meta?.model}). They measure how alike two reports look and read. They are <strong>not</strong> a probability that you own the item, and every claim still needs admin approval. Matches below {pct(result.meta?.threshold)} are hidden.</p>}
    </section>
  );
}
