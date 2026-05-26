import Nav from "../../components/Nav";
import { report, templates } from "../../lib/mock-data";

export default function ClinicConsolePage() {
  return (
    <>
      <Nav />
      <main className="shell section">
        <span className="eyebrow">Clinic Console</span>
        <h2>Review report-based booking requests.</h2>
        <p className="section-lead">
          Temporary console scaffold. Auth, persistence, and request status APIs
          will be added after the standalone schema is approved.
        </p>
        <div className="console">
          <aside className="request-list">
            <h3>Requests</h3>
            <div className="mini-stack">
              <div className="mini-row">
                <strong>Demo request</strong>
                <span>English · Skin texture · new</span>
              </div>
            </div>
          </aside>
          <section className="request-detail">
            <h3>Korean staff summary</h3>
            <p>{report.staffSummary}</p>
            <h3>Safe templates</h3>
            <div className="mini-stack">
              {templates.map((template) => (
                <div className="mini-row" key={`${template.category}-${template.language}`}>
                  <strong>
                    {template.category} · {template.language}
                  </strong>
                  <span>{template.text}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>
    </>
  );
}
