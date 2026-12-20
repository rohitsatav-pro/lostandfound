import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import PasswordField from "../components/PasswordField.jsx";
import { registerStudent, friendlyAuthError } from "../services/authService.js";
import { useToast } from "../context/ToastContext.jsx";

export default function Register() {
  const [f, setF] = useState({ name: "", email: "", password: "", confirm: "", campus: "", studentId: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const { notify } = useToast();
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const validate = () => {
    if (f.name.trim().length < 2) return "Enter your full name.";
    if (!/^\S+@\S+\.\S+$/.test(f.email)) return "Enter a valid email address.";
    if (f.password.length < 8) return "Password must be at least 8 characters.";
    if (f.password !== f.confirm) return "Passwords do not match.";
    if (!f.campus.trim()) return "Enter your college or campus name.";
    return "";
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    const problem = validate();
    if (problem) { setError(problem); return; }
    setError(""); setBusy(true);
    try {
      const { profileSaved, verificationSent } = await registerStudent({
        name: f.name.trim(), email: f.email.trim(), password: f.password,
        campus: f.campus.trim(), studentId: f.studentId.trim(),
      });
      notify(profileSaved
        ? (verificationSent ? "Account created. We sent a verification email." : "Account created. The verification email could not be sent, so use Resend on your dashboard.")
        : "Account created, but the profile could not be saved. Check the Firestore rules.", profileSaved ? "success" : "error");
      navigate("/dashboard", { replace: true });
    } catch (e2) {
      setError(e2.code ? friendlyAuthError(e2) : e2.message);
    } finally { setBusy(false); }
  };

  return (
    <section className="auth-page">
      <form className="auth-card" onSubmit={onSubmit} noValidate>
        <h1>Create your account</h1>
        <p className="muted">Use your college email if you can. We send a verification link.</p>
        {error && <div className="alert alert-error" role="alert">{error}</div>}
        <div className="field"><label htmlFor="name">Full name</label>
          <input id="name" value={f.name} onChange={set("name")} autoComplete="name" required /></div>
        <div className="field"><label htmlFor="email">Email</label>
          <input id="email" type="email" value={f.email} onChange={set("email")} autoComplete="email" required /></div>
        <PasswordField id="password" label="Password (8+ characters)" value={f.password} onChange={set("password")} autoComplete="new-password" />
        <PasswordField id="confirm" label="Confirm password" value={f.confirm} onChange={set("confirm")} autoComplete="new-password" />
        <div className="field"><label htmlFor="campus">College or campus</label>
          <input id="campus" value={f.campus} onChange={set("campus")} required /></div>
        <div className="field"><label htmlFor="sid">Student ID <span className="muted">(optional)</span></label>
          <input id="sid" value={f.studentId} onChange={set("studentId")} /></div>
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? "Creating account…" : "Create account"}</button>
        <p className="muted center">Already registered? <Link to="/login">Log in</Link></p>
      </form>
    </section>
  );
}
