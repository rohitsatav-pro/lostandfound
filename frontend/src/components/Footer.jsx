import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <div>
          <strong>Campus Lost &amp; Found AI</strong>
          <p>A college mini-project. AI suggestions help you search; they are not proof of ownership.</p>
        </div>
        <div className="footer-links">
          <Link to="/browse">Browse items</Link>
          <Link to="/login">Log in</Link>
          <Link to="/register">Register</Link>
        </div>
      </div>
      <div className="container footer-copy">&copy; {new Date().getFullYear()} Campus Lost &amp; Found AI</div>
    </footer>
  );
}
