import Nav from "../../../components/Nav";
import { clinics } from "../../../lib/mock-data";

export default function ClinicDetailPage({
  params
}: {
  params: { clinicSlug: string };
}) {
  const clinic = clinics.find((item) => item.slug === params.clinicSlug) || clinics[0];

  return (
    <>
      <Nav />
      <main className="shell section">
        <span className="eyebrow">{clinic.area}</span>
        <h2>{clinic.name}</h2>
        <p className="section-lead">{clinic.notes}</p>
        <div className="card-grid">
          <article className="card">
            <h3>Languages</h3>
            <p>{clinic.languages.join(", ")}</p>
          </article>
          <article className="card">
            <h3>Procedure categories</h3>
            <p>{clinic.categories.join(", ")}</p>
          </article>
          <article className="card">
            <h3>Contact</h3>
            <p>{clinic.contactChannel}</p>
          </article>
        </div>
        <div className="hero-actions">
          <a className="btn" href="/booking/request">
            Request with report
          </a>
          <a className="btn secondary" href="/report/demo-report">
            View demo report
          </a>
        </div>
      </main>
    </>
  );
}
