export default function StayFinderSection() {
  return (
    <section className="ai-section page-section" id="ai-place">
      <div className="section-topline"><span>02. PLAN YOUR STAY</span><span className="topline-rule" /></div>
      <div className="section-title-row">
        <div>
          <h2>Staying for a day<br className="wide-break" /> or a little longer?</h2>
          <p className="section-lead">Send your dates and guest count. We’ll confirm which rooms are available and share the current rate.</p>
        </div>
      </div>
      <div className="matcher-card">
        <div className="matcher-heading"><div><span className="mini-label">A SIMPLE BOOKING ENQUIRY</span><p>Choose your dates in the booking form and our team will follow up.</p></div></div>
          <a className="button-forest matcher-submit" href="#booking">Check room availability</a>
      </div>
      <div className="concierge-feature">
        <div className="concierge-feature-head">
          <div><p className="mini-label mint-label">QUESTIONS BEFORE BOOKING?</p><h3>Contact the<br />lodge team</h3></div>
          <a href="https://wa.me/255754000184" target="_blank" rel="noreferrer" className="whatsapp-pill">◉ WhatsApp</a>
        </div>
        <p>Ask about room availability, rates, arrival times, or anything you need to know before your stay.</p>
        <a className="feature-link" href="#concierge">Contact details</a>
      </div>
    </section>
  );
}
