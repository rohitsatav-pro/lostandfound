import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import PasswordField from "../components/PasswordField.jsx";
import { loginWithEmail, loginWithGoogle, friendlyAuthError } from "../services/authService.js";
import { useToast } from "../context/ToastContext.jsx";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { notify } = useToast();
  const dest = location.state?.from || "/dashboard";

  const run = async (fn) => {
    setError(""); setBusy(true);
    try { await fn(); notify("Logged in."); navigate(dest, { replace: true }); }
    catch (e) { setError(e.code ? friendlyAuthError(e) : e.message); }
    finally { setBusy(false); }
  };

  const onSubmit = (e) => { e.preventDefault(); run(() => loginWithEmail(email.trim(), password)); };

  return (
    <section className="auth-page">
      <form className="auth-card" onSubmit={onSubmit} noValidate>
        <h1>Log in</h1>
        <p className="muted">Welcome back. Log in to report or claim items.</p>
        {error && <div className="alert alert-error" role="alert">{error}</div>}
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        </div>
        <PasswordField id="password" label="Password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
        <div className="right"><Link to="/forgot-password">Forgot password?</Link></div>
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? "Logging in…" : "Log in"}</button>
        <div className="divider"><span>or</span></div>
        <button type="button" className="btn btn-outline btn-block" disabled={busy} onClick={() => run(loginWithGoogle)}>Continue with Google</button>
        <p className="muted center">New here? <Link to="/register">Create an account</Link></p>
      </form>
    </section>
  );
}
