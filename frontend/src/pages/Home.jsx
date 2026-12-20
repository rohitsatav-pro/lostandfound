import { Link, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { Search, Mic, ImagePlus, Cpu, ShieldCheck, PackageSearch, PackageCheck } from "lucide-react";
import ItemCard from "../components/ItemCard.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { getRecentItems } from "../services/firestoreService.js";

// Clearly marked demo content shown until real reports exist in Firestore (wired up in Phase 5).
const DEMO_ITEMS = [
  { id: "d1", type: "lost", name: "Black wallet", location: "Library", date: "Sample date", demo: true },
  { id: "d2", type: "found", name: "Blue water bottle", location: "Canteen", date: "Sample date", demo: true },
  { id: "d3", type: "found", name: "Wired earphones", location: "Main Building", date: "Sample date", demo: true },
  { id: "d4", type: "lost", name: "College ID card", location: "Laboratory", date: "Sample date", demo: true },
];

const STEPS = [
  { icon: ImagePlus, title: "Report with a photo", text: "Add a photo and describe the item by typing or speaking." },
  { icon: Cpu, title: "AI compares reports", text: "CLIP image and text embeddings rank the closest found items by similarity." },
  { icon: ShieldCheck, title: "Verify and claim", text: "Answer a verification question. An admin reviews every claim before handover." },
];

export default function Home() {
  const [query, setQuery] = useState("");
  const { user } = useAuth();
  const [recent, setRecent] = useState([]);
  useEffect(() => { if (user) getRecentItems(4).then(setRecent).catch(() => {}); }, [user]);
  const cards = recent.length ? recent : DEMO_ITEMS;
  const navigate = useNavigate();

  const onSearch = (e) => {
    e.preventDefault();
    navigate(`/browse?q=${encodeURIComponent(query.trim())}`);
  };

  return (
    <>
      <section className="hero">
        <div className="container hero-inner">
          <h1>Lost Something on Campus?</h1>
          <p className="hero-sub">Find your belongings faster with AI-powered campus lost and found.</p>

          <form className="search-bar" onSubmit={onSearch}>
            <Search size={20} />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search for a wallet, ID card, bottle..."
              aria-label="Search items"
            />
            <button className="btn btn-primary" type="submit">Search</button>
          </form>

          <div className="hero-actions">
            <Link to="/report-lost" className="btn btn-light">Report Lost Item</Link>
            <Link to="/report-found" className="btn btn-outline-light">Report Found Item</Link>
            <Link to="/browse" className="btn btn-outline-light">Browse Items</Link>
          </div>
          <p className="hero-note"><Mic size={14} /> You can describe items by voice in Chrome and other supported browsers.</p>
        </div>
      </section>

      <section className="container section">
        <div className="section-head">
          <h2>Recently reported</h2>
          {recent.length === 0 && <span className="tag tag-demo">Demo content until real reports are added</span>}
        </div>
        <div className="grid grid-4">
          {cards.map((item) => <ItemCard key={item.id} item={item} />)}
        </div>
      </section>

      <section id="how-it-works" className="section section-alt">
        <div className="container">
          <h2>How it works</h2>
          <ol className="steps">
            {STEPS.map(({ icon: Icon, title, text }) => (
              <li key={title} className="step">
                <span className="step-icon"><Icon size={22} /></span>
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ol>
          <p className="fine-print">Similarity scores show how alike two reports look to the model. They are not a probability that you own the item.</p>
        </div>
      </section>

      <section className="container section">
        <h2>Project statistics</h2>
        <div className="grid grid-3">
          <div className="stat"><PackageSearch /><strong>—</strong><span>Lost reports</span></div>
          <div className="stat"><PackageCheck /><strong>—</strong><span>Found reports</span></div>
          <div className="stat"><ShieldCheck /><strong>—</strong><span>Items returned</span></div>
        </div>
        <p className="fine-print">Live counts appear after Firestore is connected in later phases.</p>
      </section>

      <section className="container section">
        <div className="cta">
          <h2>Found something? Help it get home.</h2>
          <p>Submit a found report in under two minutes.</p>
          <Link to="/report-found" className="btn btn-light">Report Found Item</Link>
        </div>
      </section>
    </>
  );
}
