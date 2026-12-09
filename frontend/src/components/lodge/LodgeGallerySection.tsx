"use client";

import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { lodgePhotos } from "@/data/gallery";
import UiIcon from "@/components/lodge/UiIcon";

export default function LodgeGallerySection() {
  const galleryRef = useRef<HTMLDivElement>(null);

  function scrollGallery(direction: -1 | 1) {
    galleryRef.current?.scrollBy({ left: direction * galleryRef.current.clientWidth * 0.78, behavior: "smooth" });
  }

  return (
    <section className="lodge-gallery page-section" id="gallery" aria-labelledby="gallery-heading">
      <div className="gallery-heading-row">
        <div>
          <div className="section-topline"><span>LOOK AROUND THE LODGE</span><span className="topline-rule" /></div>
          <h2 id="gallery-heading">A few views from<br className="wide-break" /> Digital Executive Lodge</h2>
          <p>Swipe through the entrance, courtyard, kitchen, and shared spaces.</p>
        </div>
        <div className="gallery-controls" aria-label="Gallery controls">
          <button type="button" aria-label="Scroll photos left" onClick={() => scrollGallery(-1)}><UiIcon name="arrow-left" /></button>
          <button type="button" aria-label="Scroll photos right" onClick={() => scrollGallery(1)}><UiIcon name="arrow-right" /></button>
        </div>
      </div>
      <div className="lodge-photo-rail" ref={galleryRef} tabIndex={0} aria-label="Scrollable lodge photos">
        {lodgePhotos.map((photo, index) => <Link className="lodge-photo-card" href={`/gallery/${photo.slug}`} key={photo.slug} aria-label={`View details: ${photo.title}`}>
          <Image src={photo.src} alt={photo.alt} width={1200} height={900} loading={index === 0 ? "eager" : "lazy"} />
          <div className="gallery-photo-caption"><span>{photo.caption}</span><small>{String(index + 1).padStart(2, "0")} / {String(lodgePhotos.length).padStart(2, "0")}</small></div>
          <span className="gallery-photo-action">View details</span>
        </Link>)}
      </div>
      <p className="gallery-scroll-hint">Scroll or swipe to see all {lodgePhotos.length} lodge photos</p>
    </section>
  );
}
