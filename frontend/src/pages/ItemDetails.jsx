import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { MapPin, CalendarDays, Sparkles } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import ClaimForm from "../components/ClaimForm.jsx";
import { getItem, getItemPhotos } from "../services/firestoreService.js";
import "../styles/browse.css";

const Row = ({ label, value }) => value ? <div className="detail-row"><dt>{label}</dt><dd>{value}</dd></div> : null;

export default function ItemDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const [item, setItem] = useState(undefined);
  const [photos, setPhotos] = useState([]);
  const [active, setActive] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const it = await getItem(id);
        setItem(it);
        if (it?.imageCount) setPhotos(await getItemPhotos(id));
      } catch (e) { console.error(e); setError("Could not load this report."); setItem(null); }
    })();
  }, [id]);

  if (item === undefined) return <div className="page-loading">Loading…</div>;
  if (!item) return <section className="container section"><h1>Report not found</h1>{error && <p className="muted">{error}</p>}<Link to="/browse" className="btn btn-primary">Back to browse</Link></section>;

  const mine = item.ownerId === user.uid;
  const hero = photos[active] || item.thumb;
  const firstName = (item.ownerName || "Student").split(" ")[0]; // privacy: first name only

  return (
    <section className="container section">
      <Link to="/browse" className="muted small">← Back to browse</Link>
      <div className="detail-grid">
        <div>
          <div className="detail-photo">{hero ? <img src={hero} alt={item.name} /> : <span>{item.name[0]}</span>}</div>
          {photos.length > 1 && (
            <div className="upload-grid">
              {photos.map((p, i) => (
                <button key={i} className={`thumb ${i === active ? "sel" : ""}`} onClick={() => setActive(i)} aria-label={`Show photo ${i + 1}`}><img src={p} alt="" /></button>
              ))}
            </div>
          )}
        </div>

        <div>
          <span className={`tag tag-${item.type}`}>{item.type === "lost" ? "Lost" : "Found"}</span>{" "}
          <span className="tag">{item.status}</span>
          <h1>{item.name}</h1>
          <p>{item.description}</p>
          <dl className="details">
            <Row label="Category" value={item.category} />
            <Row label="Color" value={item.color} />
            <Row label="Brand" value={item.brand} />
            <Row label="Distinguishing features" value={item.features} />
            <Row label="Location" value={item.location && <><MapPin size={14} /> {item.location}</>} />
            <Row label={item.type === "lost" ? "Lost on" : "Found on"} value={<><CalendarDays size={14} /> {item.eventDate}{item.eventTime && ` · ${item.eventTime}`}</>} />
            <Row label="Reported" value={item.createdAt?.toDate?.().toLocaleDateString()} />
            <Row label="Posted by" value={mine ? "You" : firstName} />
            {item.type === "found" && <Row label="Held at" value={item.securityDesk ? "Security desk" : "With the finder"} />}
          </dl>

          {mine && item.type === "lost" && item.status === "active" && (
            <Link to={`/matches/${item.id}`} className="btn btn-primary"><Sparkles size={16} /> Find AI matches</Link>
          )}
          {!mine && item.type === "found" && item.status === "active" && <ClaimForm item={item} />}
        </div>
      </div>
    </section>
  );
}
