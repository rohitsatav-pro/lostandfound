import { Link } from "react-router-dom";

// Temporary page for routes that are built in later phases.
export default function Placeholder({ title, phase }) {
  return (
    <section className="container section placeholder">
      <h1>{title}</h1>
      <p>This page is built in {phase}.</p>
      <Link to="/" className="btn btn-primary">Back to home</Link>
    </section>
  );
}
