import ReportForm from "../components/ReportForm.jsx";

export default function ReportFound() {
  return (
    <section className="container section narrow">
      <h1>Report a found item</h1>
      <p className="muted">Thanks for helping. Describe the item without giving away details only the owner would know.</p>
      <ReportForm type="found" />
    </section>
  );
}
