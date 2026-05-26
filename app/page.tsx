import Nav from "../components/Nav";
import { clinics } from "../lib/mock-data";

export default function HomePage() {
  return (
    <>
      <Nav />
      <main>
        <section className="hero shell">
          <div className="hero-grid">
            <div>
              <span className="eyebrow">AI Beauty Booking Platform</span>
              <h1>Start with your face. Arrive prepared.</h1>
              <p>
                TikiDoc helps people interested in K-beauty organize facial
                concerns, prepare a safe consultation report, and request
                bookings from clinics without repeating the same explanation.
              </p>
              <div className="hero-actions">
                <a className="btn" href="/beauty-report">
                  Create Beauty Report
                </a>
                <a className="btn secondary" href="/clinics">
                  Browse Clinics
                </a>
              </div>
            </div>
            <div className="report-card">
              <h2>Consultation prep, not diagnosis.</h2>
              <div className="mini-stack">
                <div className="mini-row">
                  <strong>1. Upload photos</strong>
                  <span>Organize visible concerns for consultation.</span>
                </div>
                <div className="mini-row">
                  <strong>2. Generate report</strong>
                  <span>Get cautious questions and preferences in one page.</span>
                </div>
                <div className="mini-row">
                  <strong>3. Request booking</strong>
                  <span>Send clinic-ready context to staff.</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="section shell">
          <span className="eyebrow">Boundaries</span>
          <h2>Clear enough for users. Safe enough for clinics.</h2>
          <p className="section-lead">
            TikiDoc does not diagnose, guarantee outcomes, rank clinics as “best,”
            or recommend a final treatment. It turns unclear interest into a
            structured consultation-prep report that clinic staff can review.
          </p>
          <div className="card-grid">
            <article className="card">
              <h3>Photo-based context</h3>
              <p>
                Users can upload 1-3 photos and describe concerns without
                claiming that AI can decide the correct procedure.
              </p>
            </article>
            <article className="card">
              <h3>Report-based booking</h3>
              <p>
                The booking request includes concerns, preferences, visit timing,
                and safety flags so staff can respond faster.
              </p>
            </article>
            <article className="card">
              <h3>Clinic console</h3>
              <p>
                Clinics receive a Korean staff summary and copyable templates
                instead of a full CRM replacement.
              </p>
            </article>
          </div>
        </section>

        <section className="section shell">
          <span className="eyebrow">Manual Seed Clinics</span>
          <h2>Clinic discovery starts small and transparent.</h2>
          <div className="clinic-list">
            {clinics.map((clinic) => (
              <article className="clinic-card" key={clinic.slug}>
                <div>
                  <h3>{clinic.name}</h3>
                  <p>
                    {clinic.area} · {clinic.contactChannel}
                  </p>
                  <div className="pill-row">
                    {clinic.categories.map((category) => (
                      <span className="pill" key={category}>
                        {category}
                      </span>
                    ))}
                  </div>
                </div>
                <a className="btn secondary" href={`/clinics/${clinic.slug}`}>
                  View clinic
                </a>
              </article>
            ))}
          </div>
        </section>
      </main>
      <footer className="footer">
        <div className="shell">
          Generated content is a draft for clinic review and does not replace
          medical, legal, or advertising compliance review.
        </div>
      </footer>
    </>
  );
}
