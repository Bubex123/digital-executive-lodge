"use client";

import { type FormEvent, useEffect, useMemo, useState } from "react";
import StayEstimate from "@/components/lodge/StayEstimate";
import UiIcon from "@/components/lodge/UiIcon";
import { countNights } from "@/data/lodge";

type AvailableRoom = { id: number; name: string; capacity: number; ratePerNight: number; currency: string; photoData: string | null; available: number | boolean };
const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? (process.env.NODE_ENV === "development" ? "http://localhost:4000" : "");

export default function BookingSection() {
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [guestCount, setGuestCount] = useState(1);
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [requests, setRequests] = useState("");
  const [rooms, setRooms] = useState<AvailableRoom[]>([]);
  const [roomId, setRoomId] = useState<number | null>(null);
  const [roomsLoading, setRoomsLoading] = useState(true);
  const [roomError, setRoomError] = useState("");
  const [bookingMessage, setBookingMessage] = useState("");
  const [bookingError, setBookingError] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const nights = countNights(checkIn, checkOut);
  const selectedRoom = useMemo(() => rooms.find((room) => room.id === roomId), [rooms, roomId]);

  useEffect(() => {
    const controller = new AbortController();
    async function loadRooms() {
      setRoomsLoading(true);
      setRoomError("");
      try {
        const params = new URLSearchParams({ guests: String(guestCount) });
        if (checkIn && checkOut) {
          params.set("arrivalDate", checkIn);
          params.set("departureDate", checkOut);
        }
        const response = await fetch(`${apiUrl}/api/rooms?${params}`, { signal: controller.signal });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error ?? "Could not check room availability.");
        const allRooms = data.rooms as AvailableRoom[];
        const availableRooms = allRooms.filter((room) => Boolean(room.available));
        setRooms(allRooms);
        setRoomId((current) => availableRooms.some((room) => room.id === current) ? current : availableRooms[0]?.id ?? null);
        if (data.rooms.length === 0) setRoomError("The lodge has not added its rooms to online booking yet. Please contact the lodge directly.");
        else if (availableRooms.length === 0) setRoomError("No rooms are available for those dates and guest count. Try other dates or contact the lodge.");
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setRoomError(error instanceof Error ? error.message : "Could not check room availability.");
        setRooms([]);
        setRoomId(null);
      } finally {
        if (!controller.signal.aborted) setRoomsLoading(false);
      }
    }
    void loadRooms();
    return () => controller.abort();
  }, [checkIn, checkOut, guestCount]);

  async function sendBooking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedRoom || !roomId) return;
    setSubmitting(true);
    setBookingError(false);
    setBookingMessage("");
    const message = [
      `Length of stay: ${nights} day${nights === 1 ? "" : "s"}`,
      requests ? `Additional details: ${requests}` : "",
    ].filter(Boolean).join("\n");

    try {
      const response = await fetch(`${apiUrl}/api/bookings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName: guestName, email: guestEmail, phone: guestPhone, arrivalDate: checkIn, departureDate: checkOut, guests: guestCount, roomId, message }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "We could not send your enquiry. Please try again.");
      setBookingMessage(data.enquiry?.message ?? "Your booking request has been sent to the lodge.");
    } catch (error) {
      setBookingError(true);
      setBookingMessage(error instanceof Error ? error.message : "Unable to reach the lodge booking service. Please try WhatsApp.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="booking-section page-section" id="booking">
      <div className="section-topline"><span>ROOM BOOKING ENQUIRY</span><span className="topline-rule" /></div>
      <h2>Book a room online</h2>
      <p className="section-lead">Choose your dates, guest count, and an available room. Your request stays pending until the lodge confirms it.</p>
      <div className="reservation-layout">
        <form className="reservation-form" onSubmit={sendBooking}>
          <div className="reservation-fields">
            <label className="form-label">Check-In<input type="date" required value={checkIn} onChange={(event) => setCheckIn(event.target.value)} /></label>
            <label className="form-label">Check-Out<input type="date" min={checkIn || undefined} required value={checkOut} onChange={(event) => setCheckOut(event.target.value)} /></label>
            <label className="form-label">Number of Guests<input type="number" min="1" max="20" required value={guestCount} onChange={(event) => setGuestCount(Number(event.target.value))} /></label>
            <div className="form-label room-select-field">Available Rooms
              {roomsLoading ? <p className="room-availability-message">Checking room availability…</p> : roomError ? <p className="room-availability-message" role="status">{roomError}</p> : <div className="suite-options">
                {rooms.map((room) => <button type="button" key={room.id} disabled={!room.available} className={`suite-option ${roomId === room.id ? "selected" : ""}`} onClick={() => setRoomId(room.id)}>
                  <span><strong>{room.name}</strong><small>Up to {room.capacity} guests · {room.available ? "Available" : "Already booked"}</small></span>
                  <b>{new Intl.NumberFormat("en", { style: "currency", currency: room.currency, maximumFractionDigits: 0 }).format(room.ratePerNight)} / night</b>
                </button>)}
              </div>}
            </div>
            <label className="form-label">Primary Guest Name<input type="text" autoComplete="name" required minLength={2} maxLength={120} placeholder="Full name" value={guestName} onChange={(event) => setGuestName(event.target.value)} /></label>
            <label className="form-label">Email Address<input type="email" autoComplete="email" required placeholder="you@domain.com" value={guestEmail} onChange={(event) => setGuestEmail(event.target.value)} /></label>
            <label className="form-label">WhatsApp / Phone<input type="tel" autoComplete="tel" placeholder="Phone number" value={guestPhone} onChange={(event) => setGuestPhone(event.target.value)} /></label>
            <label className="form-label">Message for the Lodge<textarea rows={3} maxLength={2000} placeholder="Share your arrival time or any questions about your stay." value={requests} onChange={(event) => setRequests(event.target.value)} /></label>
          </div>
          <button className="button-gold reservation-submit" disabled={submitting || roomsLoading || !selectedRoom || nights < 1 || guestCount < 1} type="submit">{submitting ? "Sending request…" : "Request this room"}</button>
          {bookingMessage && <p className={`form-feedback ${bookingError ? "error-feedback" : "success-feedback"}`} role="status">{bookingMessage}</p>}
          <a className="whatsapp-book" href="https://wa.me/255762016489" target="_blank" rel="noreferrer"><UiIcon name="whatsapp" /> Or ask the lodge on WhatsApp</a>
        </form>
        <StayEstimate room={selectedRoom} nights={nights} />
      </div>
    </section>
  );
}
