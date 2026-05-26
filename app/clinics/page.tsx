import Nav from "../../components/Nav";
import { clinics } from "../../lib/mock-data";

export default function ClinicsPage() {
  return (
    <>
      <Nav />
      <main className="shell section">
        <span className="eyebrow">Clinic Discovery</span>
        <h2>Explore clinics by condition, not by hidden ranking.</h2>
        <p className="section-lead">
          MVP clinic cards are manual seed data. Sponsored ranking and referral
          commissions are intentionally not part of this MVP.
        </p>
        <div className="clinic-list">
          {clinics.map((clinic) => (
            <article className="clinic-card" key={clinic.slug}>
              <div>
                <h3>{clinic.name}</h3>
                <p>
                  {clinic.area} · Languages: {clinic.languages.join(", ")}
                </p>
                <p>{clinic.notes}</p>
                <div className="pill-row">
                  {clinic.categories.map((category) => (
                    <span className="pill" key={category}>
                      {category}
                    </span>
                  ))}
                </div>
              </div>
              <a className="btn secondary" href={`/clinics/${clinic.slug}`}>
                View detail
              </a>
            </article>
          ))}
        </div>
      </main>
    </>
  );
}
