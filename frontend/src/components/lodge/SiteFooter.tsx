export default function SiteFooter() {
  return (
    <footer className="kibo-footer">
      <div className="footer-main">
        <div>
          <a href="#top" className="footer-wordmark">Digital Executive Lodge</a>
          <p>Babati · Manyara Region, Tanzania</p>
        </div>
        <nav aria-label="Footer navigation">
          <a href="#suites">Guest rooms</a><a href="#gallery">Photos</a><a href="#booking">Booking</a>
          <a href="#location">Location</a><a href="#reviews">Reviews</a><a href="#concierge">Contacts</a><a href="/staff">Staff access</a>
        </nav>
        <div className="footer-contact">
          <a href="tel:+255754000184">+255 754 000 184</a>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© 2026 DIGITAL EXECUTIVE LODGE</span><a href="#top">BACK TO TOP</a>
        <span>BABATI · MANYARA</span>
      </div>
    </footer>
  );
}
