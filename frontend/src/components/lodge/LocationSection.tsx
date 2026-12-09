import UiIcon from "@/components/lodge/UiIcon";

export default function LocationSection() {
  const place = encodeURIComponent("Digital Executive Lodge, Babati, Manyara, Tanzania");
  return (
    <section className="location-section page-section" id="location">
      <div className="section-topline"><span>03. FIND THE LODGE</span><span className="topline-rule" /></div>
      <div className="section-title-row location-title">
        <div>
          <h2>Visit us in Babati</h2>
          <span className="coordinates">Babati · Manyara Region, Tanzania</span>
          <a className="button-forest maps-button" href={`https://www.google.com/maps/search/?api=1&query=${place}`} target="_blank" rel="noreferrer">Open in Google Maps <UiIcon name="arrow-up-right" /></a>
        </div>
        <p>Digital Executive Lodge is located in Babati, in Tanzania’s Manyara Region. Contact us if you need help planning your arrival.</p>
      </div>
      <div className="map-card lodge-location-map" id="route-map">
        <iframe title="Map showing Babati, Manyara, Tanzania" src={`https://maps.google.com/maps?q=${place}&output=embed`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
      </div>
    </section>
  );
}
