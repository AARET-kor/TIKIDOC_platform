import Nav from "../../../components/Nav";
import { report } from "../../../lib/mock-data";
import { requestReportDeletionAction } from "./actions";

type ReportPageProps = {
  params: { id: string };
  searchParams?: {
    privacyStatus?: string | string[];
    privacyError?: string | string[];
  };
};

function firstParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

export default function ReportPage({ params, searchParams }: ReportPageProps) {
  const privacyStatus = firstParam(searchParams?.privacyStatus);
  const privacyError = firstParam(searchParams?.privacyError);

  return (
    <>
      <Nav />
      <main className="shell section">
        <span className="eyebrow">Consultation-Prep Report</span>
        <h2>Report {params.id}</h2>
        <p className="section-lead">{report.summary}</p>
        <div className="card-grid">
          <article className="card">
            <h3>Concerns</h3>
            <ul>
              {report.concerns.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </article>
          <article className="card">
            <h3>Preferences</h3>
            <p>Style: {report.preferences.style}</p>
            <p>Budget: {report.preferences.budget}</p>
            <p>Downtime: {report.preferences.downtime}</p>
            <p>Area: {report.preferences.area}</p>
          </article>
          <article className="card">
            <h3>Topics to discuss</h3>
            <ul>
              {report.discussionTopics.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </article>
        </div>
        <section className="card" style={{ marginTop: 18 }}>
          <h3>Korean staff summary</h3>
          <p>{report.staffSummary}</p>
        </section>
        <div className="hero-actions">
          <a className="btn" href="/clinics">
            Browse clinics
          </a>
          <a className="btn secondary" href="/booking/request">
            Request booking
          </a>
        </div>
        <section className="card" style={{ marginTop: 18 }}>
          <h3>Privacy controls</h3>
          <p>
            You can request deletion of this consultation-prep report and any
            uploaded photos. This marks the report as deleted and creates a
            privacy audit record.
          </p>
          {privacyStatus === "deletion-requested" ? (
            <p className="form-success">Deletion request received.</p>
          ) : null}
          {privacyError ? <p className="form-error">{privacyError}</p> : null}
          <form className="inline-form" action={requestReportDeletionAction}>
            <input type="hidden" name="reportId" value={params.id} />
            <label className="field">
              <span>Contact for confirmation</span>
              <input
                name="requesterContact"
                placeholder="Email, WhatsApp, LINE, or KakaoTalk ID"
              />
            </label>
            <button className="btn secondary" type="submit">
              Request deletion
            </button>
          </form>
        </section>
      </main>
    </>
  );
}
