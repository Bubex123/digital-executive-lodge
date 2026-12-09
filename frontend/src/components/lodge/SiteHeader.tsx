import Image from "next/image";

export default function SiteHeader() {
  return (
    <header className="kibo-header">
      <a href="#top" className="kibo-wordmark" aria-label="Digital Executive Lodge home">
        <Image src="/digital-executive-lodge-emblem.jpg" width={350} height={226} alt="" priority />
        <span>Digital Executive<small>LODGE</small></span>
      </a>
      <nav className="desktop-nav" aria-label="Main navigation">
        <a href="#suites">Rooms</a><a href="#gallery">Photos</a><a href="#booking">Booking</a>
        <a href="#location">Location</a><a href="#reviews">Reviews</a><a href="#concierge">Contacts</a>
      </nav>
      <a className="header-book-cta" href="#booking">Book a Stay</a>
    </header>
  );
}
