import { conciergeTopics } from "@/data/lodge";
import UiIcon from "@/components/lodge/UiIcon";

export default function ConciergeSection() {
  const message = encodeURIComponent("Hello Digital Executive Lodge, I would like to ask about room availability and rates.");
  return (
    <section className="whatsapp-section page-section" id="concierge">
      <div className="section-topline"><span>05. CONTACT & BOOKINGS</span><span className="topline-rule" /></div>
      <div className="contact-layout">
        <div className="whatsapp-desk">
          <div className="desk-top">
            <div><p className="mini-label mint-label">CONTACT THE LODGE</p><strong className="desk-number">WhatsApp us</strong></div>
            <UiIcon name="whatsapp" className="desk-chat-icon" />
          </div>
          <p className="contact-intro">Ask about a room, check availability for your dates, or get help with your arrival in Babati.</p>
          <a className="whatsapp-send contact-whatsapp-link" href={`https://wa.me/255762016489?text=${message}`} target="_blank" rel="noreferrer">Start a WhatsApp enquiry</a>
        </div>
        <div className="contact-list">
          <a href="tel:+255762016489"><UiIcon name="phone" className="contact-icon" /><span><small>Call or WhatsApp</small><strong>+255 762 016 489</strong></span></a>
          <div><UiIcon name="pin" className="contact-icon" /><span><small>Location</small><strong>Babati, Manyara Region</strong></span></div>
          <div><UiIcon name="clock" className="contact-icon" /><span><small>Stay length</small><strong>Ask about one day or more</strong></span></div>
        </div>
      </div>
      <div className="callback-card contact-topics-card">
        <p className="mini-label">WE CAN HELP WITH</p>
        <ul>{conciergeTopics.map((topic) => <li key={topic}>{topic}</li>)}</ul>
        <a href="#booking" className="button-forest">Send a booking enquiry</a>
      </div>
    </section>
  );
}
