import ReportForm from "../components/ReportForm.jsx";

export default function ReportLost() {
  return (
    <section className="container section narrow">
      <h1>Report a lost item</h1>
      <p className="muted">The more specific you are, the easier it is to match your item.</p>
      <ReportForm type="lost" />
    </section>
  );
}
