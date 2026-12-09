"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { heroPhotos } from "@/data/gallery";
import UiIcon from "@/components/lodge/UiIcon";

export default function HeroSection() {
  const [activePhoto, setActivePhoto] = useState(0);
  const photo = heroPhotos[activePhoto];

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const timer = window.setInterval(() => {
      setActivePhoto((current) => (current + 1) % heroPhotos.length);
    }, 5500);

    return () => window.clearInterval(timer);
  }, []);

  return (
    <section className="kibo-hero">
      <Link className="kibo-hero-image" href={`/gallery/${photo.slug}`} aria-label={`View details for ${photo.title}`}>
        <span key={photo.slug} className="hero-bg-photo" style={{ backgroundImage: `url('${photo.src}')` }} />
      </Link>
      <div className="kibo-hero-shade" />
      <div className="kibo-hero-content">
        <p className="gold-kicker">BABATI · MANYARA REGION, TANZANIA</p>
        <h1>A comfortable place<br className="wide-break" /> to stay in Babati</h1>
        <p className="hero-description">Welcome to Digital Executive Lodge. Get in touch to ask about our guest rooms and book for a day or longer.</p>
        <div className="hero-actions">
          <a className="button-gold" href="#booking">Ask about a room</a>
          <a className="button-glass" href="#location">Find the lodge</a>
        </div>
        <div className="hero-utility-links">
          <a className="hero-whatsapp" href="https://wa.me/255762016489" target="_blank" rel="noreferrer"><UiIcon name="whatsapp" /> WhatsApp Concierge</a>
          <Link className="hero-photo-cta" href={`/gallery/${photo.slug}`}>View this lodge photo</Link>
        </div>
      </div>
      <div className="hero-pagination" aria-label="Lodge photo slideshow">
        <span className="hero-slide-count">PHOTO {String(activePhoto + 1).padStart(2, "0")} / {String(heroPhotos.length).padStart(2, "0")}</span>
        <div className="hero-pagination-dots">
          {heroPhotos.map((item, index) => <button
            key={item.slug}
            type="button"
            className={`hero-dot ${activePhoto === index ? "active" : ""}`}
            aria-label={`Show photo ${index + 1} of ${heroPhotos.length}: ${item.title}`}
            aria-current={activePhoto === index ? "true" : undefined}
            onClick={() => setActivePhoto(index)}
          />)}
        </div>
      </div>
    </section>
  );
}
