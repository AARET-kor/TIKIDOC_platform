import Nav from "../../../components/Nav";
import { createBookingRequestAction } from "../actions";

type BookingRequestPageProps = {
  searchParams?: {
    clinicSlug?: string | string[];
    error?: string | string[];
    patientName?: string | string[];
    reportId?: string | string[];
  };
};

function firstParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

export default function BookingRequestPage({ searchParams }: BookingRequestPageProps) {
  const error = firstParam(searchParams?.error);
  const reportId = firstParam(searchParams?.reportId) || "demo-report";
  const clinicSlug = firstParam(searchParams?.clinicSlug) || "gangnam-lumi";
  const patientName = firstParam(searchParams?.patientName);

  return (
    <>
      <Nav />
      <main className="shell">
        <section className="section">
          <span className="eyebrow">Booking Request</span>
          <h2>Send your report-based request to a clinic.</h2>
          <p className="section-lead">
            This is a request, not a confirmed appointment. Clinic staff must
            review availability and consultation suitability.
          </p>
        </section>
        <form className="form-card" action={createBookingRequestAction}>
          {error ? <p className="form-error">{error}</p> : null}
          <div className="form-grid">
            <div className="field">
              <label htmlFor="reportId">Report ID</label>
              <input id="reportId" name="reportId" defaultValue={reportId} required />
            </div>
            <div className="field">
              <label htmlFor="patientName">Name</label>
              <input id="patientName" name="patientName" defaultValue={patientName} placeholder="Your name" required />
            </div>
            <div className="field">
              <label htmlFor="preferredLanguage">Preferred language</label>
              <select id="preferredLanguage" name="preferredLanguage" defaultValue="English" required>
                <option>English</option>
                <option>Korean</option>
                <option>Japanese</option>
                <option>Chinese</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="contactChannel">Contact channel</label>
              <input id="contactChannel" name="contactChannel" placeholder="WhatsApp, LINE, KakaoTalk..." required />
            </div>
            <div className="field">
              <label htmlFor="contactId">Contact ID</label>
              <input id="contactId" name="contactId" placeholder="@handle or phone number" required />
            </div>
            <div className="field">
              <label htmlFor="clinicSlug">Clinic</label>
              <input id="clinicSlug" name="clinicSlug" defaultValue={clinicSlug} placeholder="clinic slug" required />
            </div>
            <div className="field">
              <label htmlFor="preferredVisitDate">Preferred visit date</label>
              <input id="preferredVisitDate" name="preferredVisitDate" type="date" required />
            </div>
            <div className="field full">
              <label htmlFor="message">Message to clinic</label>
              <textarea
                id="message"
                name="message"
                placeholder="Add timing, language, or consultation-prep notes. Please avoid asking for guaranteed outcomes."
              />
            </div>
            <label className="checkbox-field full">
              <input type="checkbox" name="consent" required />
              <span>
                I understand this is a booking request. The clinic must review
                availability and consultation suitability before confirmation.
              </span>
            </label>
          </div>
          <button className="btn" type="submit">
            Send booking request
          </button>
        </form>
      </main>
    </>
  );
}
