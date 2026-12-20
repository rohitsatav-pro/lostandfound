import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Menu, X, SearchCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { logout } from "../services/authService.js";
import NotificationBell from "./NotificationBell.jsx";

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { user, role } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const close = () => setOpen(false);

  const onLogout = async () => {
    close();
    await logout();
    notify("Logged out.");
    navigate("/");
  };

  return (
    <header className="navbar">
      <div className="container nav-inner">
        <Link to="/" className="brand" onClick={close}>
          <span className="brand-mark"><SearchCheck size={20} /></span>
          <span>Campus Lost &amp; Found <strong>AI</strong></span>
        </Link>

        <button className="nav-toggle" aria-label="Toggle menu" onClick={() => setOpen(!open)}>
          {open ? <X /> : <Menu />}
        </button>

        <nav className={`nav-links ${open ? "open" : ""}`}>
          <NavLink to="/" end onClick={close}>Home</NavLink>
          <a href="/#how-it-works" onClick={close}>How it works</a>
          <NavLink to="/browse" onClick={close}>Browse items</NavLink>
          {user ? (
            <>
              <NavLink to="/dashboard" onClick={close}>Dashboard</NavLink>
              <NavLink to="/claims" onClick={close}>My claims</NavLink>
              {role === "admin" && <NavLink to="/admin" end onClick={close}>Admin</NavLink>}
              {role === "admin" && <NavLink to="/admin/claims" onClick={close}>Review claims</NavLink>}
              {(role === "admin" || role === "security") && <NavLink to="/security" onClick={close}>Security desk</NavLink>}
              <span onClick={close}><NotificationBell /></span>
              <button className="btn btn-ghost" onClick={onLogout}>Log out</button>
            </>
          ) : (
            <>
              <NavLink to="/login" onClick={close} className="btn btn-ghost">Log in</NavLink>
              <NavLink to="/register" onClick={close} className="btn btn-primary">Register</NavLink>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
