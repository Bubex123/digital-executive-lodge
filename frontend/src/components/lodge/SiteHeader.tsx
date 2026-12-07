export default function SiteHeader() {
  return (
    <header className="kibo-header">
      <a href="#top" className="kibo-wordmark" aria-label="Digital Executive Lodge home">
        <span>Digital Executive</span><small>LODGE</small>
      </a>
      <nav className="desktop-nav" aria-label="Main navigation">
        <a href="#suites">Rooms</a><a href="#gallery">Photos</a><a href="#booking">Booking</a>
        <a href="#location">Location</a><a href="#reviews">Reviews</a><a href="#concierge">Contacts</a>
      </nav>
      <a className="header-book-cta" href="#booking">Book a Stay</a>
      <a className="sign-in-button" href="/staff">Staff Sign In</a>
    </header>
  );
}
