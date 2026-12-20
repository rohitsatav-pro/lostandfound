import { useState } from "react";
import { Link } from "react-router-dom";
import { authedPost } from "../services/apiService.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";

export default function ClaimForm({ item }) {
  const { user } = useAuth();
  const { notify } = useToast();
  const [answer, setAnswer] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError(""); setBusy(true);
    try {
      await authedPost("/claims", { itemId: item.id, answer, message });
      setDone(true);
      notify("Claim submitted. An admin will review it.");
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };

  if (done) {
    return <div className="claim-box"><div className="alert alert-success">Claim submitted. Track it on <Link to="/claims">My claims</Link>.</div></div>;
  }
  if (!user.emailVerified) {
    return <div className="claim-box"><div className="alert alert-warn">Verify your email on the dashboard before claiming an item.</div></div>;
  }

  return (
    <form className="claim-box" onSubmit={submit}>
      <h3>Is this yours?</h3>
      {error && <div className="alert alert-error" role="alert">{error}</div>}
      {item.verificationQuestion && (
        <div className="field">
          <label htmlFor="answer">{item.verificationQuestion}</label>
          <input id="answer" value={answer} onChange={(e) => setAnswer(e.target.value)} maxLength={300} required />
          <span className="muted small">Only admins can read your answer.</span>
        </div>
      )}
      <div className="field">
        <label htmlFor="message">Why is this item yours?</label>
        <textarea id="message" rows={3} value={message} onChange={(e) => setMessage(e.target.value)} maxLength={500}
          placeholder="Describe details the finder could not know: contents, marks, when and where you lost it." required />
      </div>
      <button className="btn btn-primary" disabled={busy}>{busy ? "Submitting…" : "Submit claim"}</button>
      <p className="muted small">An admin reviews every claim before handover. AI similarity is never proof of ownership.</p>
    </form>
  );
}
