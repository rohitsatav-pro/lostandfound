import { Link } from "react-router-dom";
import { MapPin, CalendarDays } from "lucide-react";

export default function ItemCard({ item }) {
  const img = item.thumb || item.image;
  const date = item.eventDate || item.date;
  const card = (
    <article className="item-card">
      <div className="item-photo">
        {img ? <img src={img} alt={item.name} /> : <span aria-hidden="true">{item.name[0]}</span>}
        <span className={`tag tag-${item.type}`}>{item.type === "lost" ? "Lost" : "Found"}</span>
        {item.demo && <span className="tag tag-demo">Demo</span>}
        {item.status === "recovered" && <span className="tag tag-demo">Recovered</span>}
      </div>
      <div className="item-body">
        <h3>{item.name}</h3>
        <p className="item-meta"><MapPin size={14} /> {item.location}</p>
        <p className="item-meta"><CalendarDays size={14} /> {date}</p>
      </div>
    </article>
  );
  return item.demo ? card : <Link to={`/items/${item.id}`} className="card-link">{card}</Link>;
}
