"use client";

import BookingSection from "@/components/lodge/BookingSection";
import ConciergeSection from "@/components/lodge/ConciergeSection";
import DiningSection from "@/components/lodge/DiningSection";
import FinalBookingCTA from "@/components/lodge/FinalBookingCTA";
import HeroSection from "@/components/lodge/HeroSection";
import HighlightsSection from "@/components/lodge/HighlightsSection";
import LodgeGallerySection from "@/components/lodge/LodgeGallerySection";
import LocationSection from "@/components/lodge/LocationSection";
import ReviewsSection from "@/components/lodge/ReviewsSection";
import SiteFooter from "@/components/lodge/SiteFooter";
import SiteHeader from "@/components/lodge/SiteHeader";
import StayFinderSection from "@/components/lodge/StayFinderSection";
import SuitesSection from "@/components/lodge/SuitesSection";

export default function LodgeHome() {
  return (
    <main className="kibo-site" id="top">
      <SiteHeader />
      <HeroSection />
      <HighlightsSection />
      <BookingSection />
      <LodgeGallerySection />
      <SuitesSection />
      <DiningSection />
      <StayFinderSection />
      <LocationSection />
      <ReviewsSection />
      <ConciergeSection />
      <FinalBookingCTA />
      <SiteFooter />
    </main>
  );
}
