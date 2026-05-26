import Nav from "../../../components/Nav";

export default function BookingSuccessPage() {
  return (
    <>
      <Nav />
      <main className="shell section">
        <span className="eyebrow">Request sent</span>
        <h2>Your booking request is ready for clinic review.</h2>
        <p className="section-lead">
          The clinic must confirm availability and final consultation details.
          TikiDoc does not guarantee booking acceptance or treatment suitability.
        </p>
        <a className="btn" href="/clinics">
          Back to clinics
        </a>
      </main>
    </>
  );
}
