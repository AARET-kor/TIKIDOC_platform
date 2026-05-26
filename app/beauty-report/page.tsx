import Nav from "../../components/Nav";

export default function BeautyReportStartPage() {
  return (
    <>
      <Nav />
      <main className="shell section">
        <span className="eyebrow">Beauty Report</span>
        <h2>Build a consultation-prep report before contacting clinics.</h2>
        <p className="section-lead">
          Upload photos, choose concerns, and organize preferences. The report
          helps you prepare for a clinic conversation. It is not a diagnosis or
          final treatment recommendation.
        </p>
        <div className="hero-actions">
          <a className="btn" href="/beauty-report/new">
            Start report
          </a>
          <a className="btn secondary" href="/report/demo-report">
            View demo report
          </a>
        </div>
      </main>
    </>
  );
}
