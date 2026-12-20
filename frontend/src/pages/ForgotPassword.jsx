import { useState } from "react";
import { Link } from "react-router-dom";
import { sendReset, friendlyAuthError } from "../services/authService.js";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError(""); setBusy(true);
    try { await sendReset(email.trim()); setSent(true); }
    catch (err) {
      // Don't reveal whether an email is registered.
      if (err.code === "auth/user-not-found") setSent(true);
      else setError(err.code ? friendlyAuthError(err) : err.message);
    } finally { setBusy(false); }
  };

  return (
    <section className="auth-page">
      <form className="auth-card" onSubmit={onSubmit}>
        <h1>Reset your password</h1>
        {sent ? (
          <div className="alert alert-success" role="status">If an account exists for that email, a reset link is on its way. Check spam too.</div>
        ) : (
          <>
            <p className="muted">Enter your account email and we'll send a reset link.</p>
            {error && <div className="alert alert-error" role="alert">{error}</div>}
            <div className="field"><label htmlFor="email">Email</label>
              <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
            <button className="btn btn-primary btn-block" disabled={busy}>{busy ? "Sending…" : "Send reset link"}</button>
          </>
        )}
        <p className="muted center"><Link to="/login">Back to log in</Link></p>
      </form>
    </section>
  );
}
