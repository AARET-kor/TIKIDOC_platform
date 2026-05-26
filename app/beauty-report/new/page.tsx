import Nav from "../../../components/Nav";
import { createBeautyReportAction } from "../actions";

type NewBeautyReportPageProps = {
  searchParams?: {
    error?: string | string[];
  };
};

function firstParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

export default function NewBeautyReportPage({ searchParams }: NewBeautyReportPageProps) {
  const error = firstParam(searchParams?.error);

  return (
    <>
      <Nav />
      <main className="shell">
        <section className="section">
          <span className="eyebrow">Report Form</span>
          <h2>Tell clinics what you want to discuss.</h2>
          <p className="section-lead">
            Save a consultation-prep draft with optional photos. Photos are
            stored only with consent and are not used for diagnosis.
          </p>
        </section>
        <form className="form-card" action={createBeautyReportAction}>
          {error ? <p className="form-error">{error}</p> : null}
          <div className="form-grid">
            <div className="field">
              <label htmlFor="name">Name</label>
              <input id="name" name="name" placeholder="e.g. Mina Chen" required />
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
              <label htmlFor="nationality">Nationality</label>
              <input id="nationality" name="nationality" placeholder="e.g. United States" required />
            </div>
            <div className="field">
              <label htmlFor="contactChannel">Contact channel</label>
              <input id="contactChannel" name="contactChannel" placeholder="WhatsApp, LINE, KakaoTalk..." required />
            </div>
            <div className="field">
              <label htmlFor="contactId">Contact ID</label>
              <input id="contactId" name="contactId" placeholder="@handle or phone number" required />
            </div>
            <div className="field full">
              <label htmlFor="photos">Face photos</label>
              <input id="photos" name="photos" type="file" accept="image/png,image/jpeg,image/webp" multiple />
              <small className="field-hint">
                Optional. Upload 1-3 JPG, PNG, or WebP photos, up to 8MB each.
                Photos help clinic staff prepare, but final assessment requires
                clinician consultation.
              </small>
            </div>
            <div className="field full">
              <label htmlFor="concerns">Beauty concerns</label>
              <textarea
                id="concerns"
                name="concerns"
                placeholder="e.g. facial balance, under-eye tiredness, skin texture"
                required
              />
            </div>
            <div className="field">
              <label htmlFor="desiredStyle">Desired style</label>
              <input id="desiredStyle" name="desiredStyle" placeholder="Natural, subtle, dramatic..." required />
            </div>
            <div className="field">
              <label htmlFor="budgetRange">Budget range</label>
              <input id="budgetRange" name="budgetRange" placeholder="Optional" />
            </div>
            <div className="field">
              <label htmlFor="downtimeTolerance">Downtime tolerance</label>
              <select id="downtimeTolerance" name="downtimeTolerance" defaultValue="low" required>
                <option value="low">Low</option>
                <option value="moderate">Moderate</option>
                <option value="flexible">Flexible</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="expectedVisitDate">Expected visit date</label>
              <input id="expectedVisitDate" name="expectedVisitDate" type="date" required />
            </div>
            <div className="field">
              <label htmlFor="preferredArea">Preferred area</label>
              <input id="preferredArea" name="preferredArea" placeholder="e.g. Gangnam, Seoul" required />
            </div>
            <div className="field">
              <label htmlFor="pregnancyStatus">Pregnancy status</label>
              <select id="pregnancyStatus" name="pregnancyStatus" defaultValue="not_applicable" required>
                <option value="not_applicable">Not applicable</option>
                <option value="not_pregnant">Not pregnant</option>
                <option value="pregnant">Pregnant</option>
                <option value="unknown">Not sure / prefer to discuss</option>
              </select>
            </div>
            <div className="field full">
              <label htmlFor="previousProcedures">Previous procedures</label>
              <textarea id="previousProcedures" name="previousProcedures" placeholder="Optional. Previous beauty procedures or reactions." />
            </div>
            <div className="field">
              <label htmlFor="allergies">Allergies</label>
              <textarea id="allergies" name="allergies" placeholder="Optional. List known allergies." />
            </div>
            <div className="field">
              <label htmlFor="medications">Medications</label>
              <textarea id="medications" name="medications" placeholder="Optional. List current medications." />
            </div>
            <div className="field full">
              <label htmlFor="freeTextNotes">Additional notes</label>
              <textarea
                id="freeTextNotes"
                name="freeTextNotes"
                placeholder="Anything else you want the clinic to understand before consultation."
              />
            </div>
            <label className="checkbox-field full">
              <input type="checkbox" name="consent" required />
              <span>
                I understand this is a consultation-preparation report. Final
                suitability and medical decisions require clinician consultation.
              </span>
            </label>
            <label className="checkbox-field full">
              <input type="checkbox" name="photoConsent" />
              <span>
                If I upload photos, I consent to TikiDoc storing them privately
                for consultation preparation and understand I can request
                deletion.
              </span>
            </label>
          </div>
          <p className="section-lead" style={{ fontSize: 16 }}>
            This report is for consultation preparation only. Final medical
            decisions require clinician consultation.
          </p>
          <button className="btn" type="submit">
            Save report draft
          </button>
        </form>
      </main>
    </>
  );
}
