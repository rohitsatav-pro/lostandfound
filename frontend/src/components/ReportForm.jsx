import { useState } from "react";
import { useNavigate } from "react-router-dom";
import ImageUpload from "./ImageUpload.jsx";
import VoiceInput from "./VoiceInput.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { CATEGORIES, LOCATIONS } from "../constants.js";
import { prepareImages } from "../services/imageService.js";
import { createReport } from "../services/firestoreService.js";

const today = () => new Date().toISOString().slice(0, 10);

// One form for both report types. type = "lost" | "found".
export default function ReportForm({ type }) {
  const lost = type === "lost";
  const { user } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const [f, setF] = useState({
    name: "", category: "", description: "", color: "", brand: "", features: "",
    eventDate: today(), eventTime: "", location: "",
    securityDesk: false, verificationQuestion: "", privateAnswer: "",
  });
  const [files, setFiles] = useState([]);
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  const validate = () => {
    if (f.name.trim().length < 2) return "Enter the item name.";
    if (!f.category) return "Choose a category.";
    if (f.description.trim().length < 10) return "Describe the item in at least 10 characters.";
    if (!f.location) return "Choose the campus location.";
    if (!f.eventDate || f.eventDate > today()) return "Choose a valid date (not in the future).";
    if (!lost && f.verificationQuestion && !f.privateAnswer.trim()) return "Add the private answer to your verification question.";
    return "";
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    const problem = validate();
    if (problem) { setError(problem); return; }
    setError(""); setBusy(true); setProgress(0);
    try {
      const { photos, thumb } = files.length ? await prepareImages(files, setProgress) : { photos: [], thumb: "" };
      const fields = {
        name: f.name.trim(), imageCount: photos.length, ...(thumb ? { thumb } : {}), category: f.category, description: f.description.trim(),
        color: f.color.trim(), brand: f.brand.trim(), eventDate: f.eventDate,
        eventTime: f.eventTime, location: f.location,
        ...(lost
          ? { features: f.features.trim() }
          : { securityDesk: f.securityDesk, verificationQuestion: f.verificationQuestion.trim() }),
      };
      await createReport({ user, type, fields, photos, privateAnswer: lost ? "" : f.privateAnswer.trim() });
      notify(lost ? "Lost item reported." : "Found item reported. Thank you!");
      navigate("/dashboard");
    } catch (err) {
      console.error(err);
      setError(err.code === "permission-denied"
        ? "Permission denied. Check that your email is verified and the Firebase rules are published."
        : err.message?.includes("too detailed") ? err.message : "Could not save the report. Please try again.");
    } finally { setBusy(false); }
  };

  if (!user.emailVerified) {
    return <div className="alert alert-warn">Verify your email before posting reports. Open your dashboard to resend the link.</div>;
  }

  return (
    <form className="report-form" onSubmit={onSubmit} noValidate>
      {error && <div className="alert alert-error" role="alert">{error}</div>}

      <div className="two-col">
        <div className="field"><label htmlFor="name">Item name</label>
          <input id="name" value={f.name} onChange={set("name")} placeholder="Black leather wallet" maxLength={80} /></div>
        <div className="field"><label htmlFor="category">Category</label>
          <select id="category" value={f.category} onChange={set("category")}>
            <option value="">Select…</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select></div>
      </div>

      <div className="field"><label htmlFor="description">Description</label>
        <textarea id="description" rows={4} value={f.description} onChange={set("description")} maxLength={1000}
          placeholder={lost ? "Where you last had it, what's inside, anything that makes it yours." : "What it looks like and where you found it. Leave out details only the owner would know."} />
        <VoiceInput onInsert={(spoken) => setF((p) => ({
          ...p,
          description: ((p.description ? p.description.trimEnd() + " " : "") + spoken).slice(0, 1000),
        }))} />
      </div>

      <div className="two-col">
        <div className="field"><label htmlFor="color">Color</label><input id="color" value={f.color} onChange={set("color")} maxLength={40} /></div>
        <div className="field"><label htmlFor="brand">Brand</label><input id="brand" value={f.brand} onChange={set("brand")} maxLength={40} /></div>
      </div>

      {lost && (
        <div className="field"><label htmlFor="features">Distinguishing features</label>
          <input id="features" value={f.features} onChange={set("features")} placeholder="Sticker on the back, scratch on the corner…" maxLength={200} /></div>
      )}

      <div className="two-col">
        <div className="field"><label htmlFor="date">{lost ? "Date lost" : "Date found"}</label>
          <input id="date" type="date" max={today()} value={f.eventDate} onChange={set("eventDate")} /></div>
        <div className="field"><label htmlFor="time">Approximate time <span className="muted">(optional)</span></label>
          <input id="time" type="time" value={f.eventTime} onChange={set("eventTime")} /></div>
      </div>

      <div className="field"><label htmlFor="location">{lost ? "Where on campus did you lose it?" : "Where on campus did you find it?"}</label>
        <select id="location" value={f.location} onChange={set("location")}>
          <option value="">Select…</option>{LOCATIONS.map((c) => <option key={c}>{c}</option>)}
        </select></div>

      <ImageUpload files={files} onChange={setFiles} progress={progress} disabled={busy} />

      {!lost && (
        <fieldset className="verify-box">
          <legend>Ownership check <span className="muted">(optional)</span></legend>
          <label className="check"><input type="checkbox" checked={f.securityDesk} onChange={set("securityDesk")} /> I handed this item to the security desk</label>
          <div className="field"><label htmlFor="vq">Verification question</label>
            <input id="vq" value={f.verificationQuestion} onChange={set("verificationQuestion")} placeholder="What is written inside the wallet?" maxLength={160} />
            <span className="muted small">Claimants will see this question.</span></div>
          <div className="field"><label htmlFor="va">Your private answer</label>
            <input id="va" value={f.privateAnswer} onChange={set("privateAnswer")} maxLength={160} />
            <span className="muted small">Only you and admins can read this.</span></div>
        </fieldset>
      )}

      <button className="btn btn-primary" disabled={busy}>
        {busy ? (progress > 0 && progress < 100 ? `Preparing photos… ${progress}%` : "Saving…") : lost ? "Submit lost report" : "Submit found report"}
      </button>
    </form>
  );
}
