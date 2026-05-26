export default function Nav() {
  return (
    <header className="nav">
      <div className="shell nav-inner">
        <a className="brand" href="/">
          <span className="brand-mark">T</span>
          <span>TikiDoc</span>
        </a>
        <nav className="nav-links" aria-label="Main navigation">
          <a href="/beauty-report">Beauty Report</a>
          <a href="/clinics">Clinics</a>
          <a href="/booking/request">Booking Request</a>
          <a href="/clinic-console">Clinic Console</a>
        </nav>
      </div>
    </header>
  );
}
