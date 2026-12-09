"use client";

import Link from "next/link";
import { type FormEvent, useCallback, useEffect, useState } from "react";
import UiIcon from "@/components/lodge/UiIcon";

type Staff = { id: number; fullName: string; email: string; role: "ADMIN" | "STAFF" };
type StaffAccount = { id: number; fullName: string; email: string; role: "ADMIN" | "STAFF"; isActive: boolean };
type Booking = {
  id: number; fullName: string; email: string; phone: string | null; arrivalDate: string; departureDate: string;
  guests: number; message: string | null; status: "pending" | "confirmed" | "declined"; createdAt: string;
  amount: number | null; currency: string; roomId: number | null; roomName: string | null;
  checkedInAt: string | null; checkedOutAt: string | null;
};
type Room = { id: number; name: string; capacity: number; ratePerNight: number; currency: string; photoData: string | null; isActive: number | boolean; occupiedBookingId: number | null; occupiedBy: string | null };
type GuestHistory = { id: number; fullName: string; email: string; phone: string | null; arrivalDate: string; departureDate: string; guests: number; checkedInAt: string; checkedOutAt: string | null; roomName: string | null };
type Dashboard = { today: string; startOfWeek: string; revenue: { currency: string; today: number; thisWeek: number }[]; bookingActivity: { today: number; thisWeek: number }; rooms: Room[]; bookings: Booking[]; guestHistory: GuestHistory[] };
type Tab = "overview" | "bookings" | "rooms" | "history" | "staff";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? (process.env.NODE_ENV === "development" ? "http://localhost:4000" : "");

export default function StaffPortalPage() {
  const [staff, setStaff] = useState<Staff | null>(null);
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState("pending");
  const [tab, setTab] = useState<Tab>("overview");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [roomName, setRoomName] = useState("");
  const [capacity, setCapacity] = useState(2);
  const [rate, setRate] = useState("");
  const [currency, setCurrency] = useState("TZS");
  const [roomPhoto, setRoomPhoto] = useState<string | null>(null);
  const [roomPhotoError, setRoomPhotoError] = useState("");
  const [staffAccounts, setStaffAccounts] = useState<StaffAccount[]>([]);
  const [newStaffName, setNewStaffName] = useState("");
  const [newStaffEmail, setNewStaffEmail] = useState("");
  const [newStaffPassword, setNewStaffPassword] = useState("");
  const [showNewStaffPassword, setShowNewStaffPassword] = useState(false);

  const loadDashboard = useCallback(async () => {
    const response = await fetch(`${apiUrl}/api/admin/dashboard`, { credentials: "include" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error ?? "Could not load the dashboard.");
    setDashboard(data);
  }, []);

  const loadStaffAccounts = useCallback(async () => {
    const response = await fetch(`${apiUrl}/api/staff`, { credentials: "include" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error ?? "Could not load staff accounts.");
    setStaffAccounts(data.staff);
  }, []);

  useEffect(() => {
    fetch(`${apiUrl}/api/auth/me`, { credentials: "include" })
      .then(async (response) => {
        if (!response.ok) return;
        const data = await response.json();
        setStaff(data.staff);
        await loadDashboard();
        if (data.staff.role === "ADMIN") await loadStaffAccounts();
      })
      .catch(() => setNotice("Could not reach the lodge server. Check that the backend is running."));
  }, [loadDashboard, loadStaffAccounts]);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch(`${apiUrl}/api/auth/login`, {
        method: "POST", credentials: "include", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Sign in failed.");
      setStaff(data.staff);
      setPassword("");
      await loadDashboard();
      if (data.staff.role === "ADMIN") await loadStaffAccounts();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not sign in.");
    } finally {
      setBusy(false);
    }
  }

  async function updateBooking(booking: Booking, update: { status?: Booking["status"]; roomId?: number; action?: "check_in" | "check_out" }) {
    setNotice("");
    try {
      const response = await fetch(`${apiUrl}/api/bookings/${booking.id}`, {
        method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(update),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not update this booking.");
      await loadDashboard();
      setNotice(update.action === "check_in" ? "Guest arrival recorded." : update.action === "check_out" ? "Guest departure recorded." : "Booking updated.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not update this booking.");
    }
  }

  async function addRoom(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice("");
    try {
      const response = await fetch(`${apiUrl}/api/rooms`, {
        method: "POST", credentials: "include", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: roomName, capacity, ratePerNight: Number(rate), currency, photoData: roomPhoto }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not add the room.");
      setRoomName(""); setCapacity(2); setRate(""); setRoomPhoto(null); setRoomPhotoError("");
      await loadDashboard();
      setNotice("Room added to online booking.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not add the room.");
    }
  }

  async function selectRoomPhoto(file: File | undefined) {
    setRoomPhotoError("");
    if (!file) { setRoomPhoto(null); return; }
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 2 * 1024 * 1024) {
      setRoomPhoto(null);
      setRoomPhotoError("Choose a JPEG, PNG, or WebP image under 2 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setRoomPhoto(typeof reader.result === "string" ? reader.result : null);
    reader.onerror = () => setRoomPhotoError("Could not read that photo. Please choose it again.");
    reader.readAsDataURL(file);
  }

  async function toggleRoom(room: Room) {
    try {
      const response = await fetch(`${apiUrl}/api/rooms/${room.id}`, {
        method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !room.isActive }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not update this room.");
      await loadDashboard();
      setNotice(room.isActive ? "Room hidden from online booking." : "Room is available for online requests.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not update this room.");
    }
  }

  async function saveRoom(room: Room, values: { name: string; capacity: number; ratePerNight: number; currency: string }) {
    const response = await fetch(`${apiUrl}/api/rooms/${room.id}`, {
      method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error ?? "Could not save room details.");
    await loadDashboard();
    setNotice("Room details and rate updated.");
  }

  async function addStaffAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice("");
    try {
      const response = await fetch(`${apiUrl}/api/staff`, {
        method: "POST", credentials: "include", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName: newStaffName, email: newStaffEmail, password: newStaffPassword, role: "STAFF" }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not create staff account.");
      setNewStaffName(""); setNewStaffEmail(""); setNewStaffPassword("");
      await loadStaffAccounts();
      setNotice("Staff login created. Share the sign-in details with this staff member securely.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not create staff account.");
    }
  }

  async function setStaffActive(account: StaffAccount) {
    setNotice("");
    try {
      const response = await fetch(`${apiUrl}/api/staff/${account.id}`, {
        method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !account.isActive }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not update staff access.");
      await loadStaffAccounts();
      setNotice(account.isActive ? "Staff access disabled." : "Staff access restored.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not update staff access.");
    }
  }

  async function signOut() {
    await fetch(`${apiUrl}/api/auth/logout`, { method: "POST", credentials: "include" });
    setStaff(null); setDashboard(null); setNotice("You have signed out.");
  }

  useEffect(() => {
    if (!staff) return;
    let timer: ReturnType<typeof setTimeout>;
    let hiddenAt: number | null = null;
    let signedOut = false;
    const expireSession = (message: string) => {
      if (signedOut) return;
      signedOut = true;
      clearTimeout(timer);
      void fetch(`${apiUrl}/api/auth/logout`, { method: "POST", credentials: "include", keepalive: true }).catch(() => {});
      sessionStorage.removeItem("del-staff-left-dashboard");
      setStaff(null); setDashboard(null); setNotice(message);
    };
    const resetIdleTimer = () => {
      if (document.visibilityState !== "visible") return;
      clearTimeout(timer);
      timer = setTimeout(() => expireSession("You were signed out after 5 minutes of inactivity."), 5 * 60 * 1000);
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") { hiddenAt = Date.now(); return; }
      if (hiddenAt !== null && Date.now() - hiddenAt >= 5 * 60 * 1000) {
        expireSession("You were signed out after leaving the dashboard for 5 minutes.");
        return;
      }
      hiddenAt = null;
      resetIdleTimer();
    };
    const handlePageHide = () => {
      sessionStorage.setItem("del-staff-left-dashboard", "true");
      void fetch(`${apiUrl}/api/auth/logout`, { method: "POST", credentials: "include", keepalive: true }).catch(() => {});
    };
    const handlePageShow = () => {
      if (sessionStorage.getItem("del-staff-left-dashboard") === "true") {
        expireSession("You were signed out when you left the dashboard.");
      }
    };
    const activityEvents: (keyof WindowEventMap)[] = ["pointerdown", "keydown", "scroll", "touchstart"];
    activityEvents.forEach((eventName) => window.addEventListener(eventName, resetIdleTimer, { passive: true }));
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pagehide", handlePageHide);
    window.addEventListener("pageshow", handlePageShow);
    handlePageShow();
    resetIdleTimer();
    return () => {
      clearTimeout(timer);
      activityEvents.forEach((eventName) => window.removeEventListener(eventName, resetIdleTimer));
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pagehide", handlePageHide);
      window.removeEventListener("pageshow", handlePageShow);
    };
  }, [staff]);

  const visibleBookings = dashboard?.bookings.filter((booking) => status === "all"
    || (status === "staying" ? Boolean(booking.checkedInAt && !booking.checkedOutAt) : booking.status === status)) ?? [];
  const occupiedCount = dashboard?.rooms.filter((room) => room.isActive && room.occupiedBookingId !== null).length ?? 0;
  const activeRoomCount = dashboard?.rooms.filter((room) => room.isActive).length ?? 0;

  return (
    <main className="staff-portal">
      <header className="staff-portal-header">
        <Link href="/" className="gallery-detail-brand">Digital Executive Lodge</Link>
        <Link href="/" className="staff-back-link" onClick={() => void signOut()}><UiIcon name="arrow-left" /> Back to website</Link>
      </header>
      {!staff ? (
        <section className="staff-login-card">
          <p className="mini-label">STAFF ACCESS</p><h1>Sign in to manage the lodge</h1>
          <p>View booking requests, room availability, revenue, and guest check-ins.</p>
          <form onSubmit={signIn}>
            <label>Email address<input type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} /></label>
            <label>Password<div className="password-input-wrap"><input type={showPassword ? "text" : "password"} autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} /><button type="button" onClick={() => setShowPassword((shown) => !shown)} aria-label={showPassword ? "Hide password" : "Show password"} title={showPassword ? "Hide password" : "Show password"}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12s3.4-6 9.5-6 9.5 6 9.5 6-3.4 6-9.5 6-9.5-6-9.5-6Z"/><circle cx="12" cy="12" r="2.6"/>{showPassword && <path d="m4 4 16 16"/>}</svg></button></div></label>
            <button type="submit" className="button-gold" disabled={busy}>{busy ? "Signing in…" : "Staff Sign In"}</button>
          </form>
          {notice && <p className="staff-notice" role="status">{notice}</p>}
        </section>
      ) : (
        <section className="staff-bookings">
          <div className="staff-bookings-heading">
            <div><p className="mini-label">LODGE ADMINISTRATION</p><h1>Dashboard</h1><p>Welcome, {staff.fullName} · {staff.role}</p></div>
            <button type="button" className="staff-signout" onClick={signOut}>Sign out</button>
          </div>
          <nav className="dashboard-tabs" aria-label="Dashboard sections">
            {([["overview", "Overview"], ["bookings", "Bookings"], ["rooms", "Rooms"], ["history", "Guest history"], ...(staff.role === "ADMIN" ? [["staff", "Staff accounts"] as [Tab, string]] : [])] as [Tab, string][]).map(([key, label]) =>
              <button key={key} type="button" className={tab === key ? "active" : ""} onClick={() => { setTab(key); if (key === "staff") void loadStaffAccounts().catch((error: unknown) => setNotice(error instanceof Error ? error.message : "Could not load staff accounts.")); }}>{label}</button>)}
          </nav>
          {notice && <p className="staff-notice" role="status">{notice}</p>}
          {!dashboard ? <p className="staff-empty">Loading lodge data…</p> : <>
            {tab === "overview" && <>
              <div className="dashboard-metrics">
                <article><span>Rooms occupied today</span><strong>{occupiedCount} / {activeRoomCount}</strong></article>
                <article><span>Booking requests</span><strong>{dashboard.bookings.filter((item) => item.status === "pending").length} pending</strong></article>
                <article><span>Requests received today</span><strong>{dashboard.bookingActivity.today}</strong></article>
                <article><span>Requests received this week</span><strong>{dashboard.bookingActivity.thisWeek}</strong></article>
                {dashboard.revenue.map((item) => <div className="dashboard-revenue-pair" key={item.currency}>
                  <article><span>Booking value confirmed today</span><strong>{formatMoney(item.today, item.currency)}</strong></article>
                  <article><span>Booking value confirmed this week</span><strong>{formatMoney(item.thisWeek, item.currency)}</strong></article>
                </div>)}
                {dashboard.revenue.length === 0 && <><article><span>Booking value confirmed today</span><strong>—</strong></article><article><span>Booking value confirmed this week</span><strong>—</strong></article></>}
              </div>
              <div className="dashboard-subheading"><div><p className="mini-label">ROOM STATUS</p><h2>Availability today</h2></div><button type="button" onClick={() => setTab("rooms")}>Manage rooms</button></div>
              <RoomList rooms={dashboard.rooms} canManage={staff.role === "ADMIN"} onToggle={toggleRoom} onSave={saveRoom} />
              <div className="dashboard-subheading"><div><p className="mini-label">LATEST ACTIVITY</p><h2>Recent booking requests</h2></div><button type="button" onClick={() => setTab("bookings")}>View bookings</button></div>
              <BookingList bookings={dashboard.bookings.filter((item) => item.status === "pending").slice(0, 5)} rooms={dashboard.rooms} onUpdate={updateBooking} canRecordStay={staff.role === "STAFF"} />
            </>}
            {tab === "bookings" && <>
              <div className="dashboard-subheading"><div><p className="mini-label">RESERVATIONS</p><h2>Booking requests</h2></div>
                <label className="staff-filter">Show<select value={status} onChange={(event) => setStatus(event.target.value)}><option value="pending">Pending</option><option value="confirmed">Confirmed</option><option value="staying">Currently staying</option><option value="declined">Declined</option><option value="all">All bookings</option></select></label>
              </div>
              {staff.role === "ADMIN" && <p className="staff-hint">Reception staff record guest arrivals and departures from this bookings list.</p>}
              <BookingList bookings={visibleBookings} rooms={dashboard.rooms} onUpdate={updateBooking} canRecordStay={staff.role === "STAFF"} />
            </>}
            {tab === "rooms" && <>
              <div className="dashboard-subheading"><div><p className="mini-label">INVENTORY</p><h2>Rooms and availability</h2></div></div>
              {staff.role === "ADMIN" && <form className="add-room-form" onSubmit={addRoom}>
                <label>Room name<input required maxLength={80} placeholder="e.g. Room 1" value={roomName} onChange={(event) => setRoomName(event.target.value)} /></label>
                <label>Guests<input type="number" min="1" max="20" required value={capacity} onChange={(event) => setCapacity(Number(event.target.value))} /></label>
                <label>Rate per night<input type="number" min="0" step="any" required value={rate} onChange={(event) => setRate(event.target.value)} /></label>
                <label>Currency<select value={currency} onChange={(event) => setCurrency(event.target.value)}><option value="TZS">TZS · Tanzanian shilling</option><option value="USD">USD · US dollar</option><option value="KES">KES · Kenyan shilling</option></select></label>
                <label className="room-photo-field">Room photo<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => void selectRoomPhoto(event.target.files?.[0])} /></label>
                <button type="submit" className="button-gold" disabled={Boolean(roomPhotoError)}>Add room</button>
                {roomPhotoError && <p className="room-photo-error" role="alert">{roomPhotoError}</p>}
                {roomPhoto && <img className="room-photo-preview" src={roomPhoto} alt="Selected room preview" />}
              </form>}
              {staff.role !== "ADMIN" && <p className="staff-hint">Ask an administrator to add rooms or change their rates.</p>}
              <RoomList rooms={dashboard.rooms} canManage={staff.role === "ADMIN"} onToggle={toggleRoom} onSave={saveRoom} />
            </>}
            {tab === "history" && <>
              <div className="dashboard-subheading"><div><p className="mini-label">GUEST RECORDS</p><h2>Guests checked in during the past 30 days</h2></div></div>
              {dashboard.guestHistory.length === 0 ? <p className="staff-empty">No guest check-ins have been recorded in the past 30 days.</p> : <div className="staff-booking-list">{dashboard.guestHistory.map((guest) =>
                <article className="staff-booking-card history-card" key={`${guest.id}-${guest.checkedInAt}`}><div className="staff-booking-top"><div><h2>{guest.fullName}</h2><a href={`mailto:${guest.email}`}>{guest.email}</a>{guest.phone && <a href={`tel:${guest.phone}`}>{guest.phone}</a>}</div><span className="booking-status">{guest.checkedOutAt ? "Checked out" : "Currently staying"}</span></div>
                  <p><strong>Room:</strong> {guest.roomName ?? "Room not assigned"} · <strong>Guests:</strong> {guest.guests}</p><p><strong>Stay:</strong> {guest.arrivalDate} – {guest.departureDate} · <strong>Arrived:</strong> {formatDateTime(guest.checkedInAt)}</p></article>)}</div>}
            </>}
            {tab === "staff" && staff.role === "ADMIN" && <>
              <div className="dashboard-subheading"><div><p className="mini-label">RECEPTION & LODGE TEAM</p><h2>Staff accounts</h2></div></div>
              <p className="staff-hint">Only administrators can create or disable staff logins. Staff members sign in with the details you provide; there is no public staff sign-up.</p>
              <form className="add-staff-form" onSubmit={addStaffAccount}>
                <label>Staff member name<input required minLength={2} maxLength={120} autoComplete="name" value={newStaffName} onChange={(event) => setNewStaffName(event.target.value)} /></label>
                <label>Staff email<input type="email" required maxLength={254} autoComplete="email" value={newStaffEmail} onChange={(event) => setNewStaffEmail(event.target.value)} /></label>
                <label>Temporary password<div className="password-input-wrap"><input type={showNewStaffPassword ? "text" : "password"} required minLength={12} maxLength={128} pattern="(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{12,128}" autoComplete="new-password" value={newStaffPassword} onChange={(event) => setNewStaffPassword(event.target.value)} /><button type="button" onClick={() => setShowNewStaffPassword((shown) => !shown)} aria-label={showNewStaffPassword ? "Hide temporary password" : "Show temporary password"} title={showNewStaffPassword ? "Hide password" : "Show password"}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12s3.4-6 9.5-6 9.5 6 9.5 6-3.4 6-9.5 6-9.5-6-9.5-6Z"/><circle cx="12" cy="12" r="2.6"/>{showNewStaffPassword && <path d="m4 4 16 16"/>}</svg></button></div><small>12–128 characters with uppercase, lowercase, a number, and a symbol. Share it privately.</small></label>
                <button className="button-gold" type="submit">Create staff login</button>
              </form>
              {staffAccounts.length === 0 ? <p className="staff-empty">No staff accounts have been added yet.</p> : <div className="dashboard-room-list">{staffAccounts.map((account) => <article className="dashboard-room" key={account.id}>
                <div><h3>{account.fullName}</h3><p>{account.email} · {account.role}</p></div>
                <span className={`room-occupancy ${account.isActive ? "available" : "occupied"}`}>{account.isActive ? "Active" : "Disabled"}</span>
                {account.id !== staff.id && <button type="button" onClick={() => void setStaffActive(account)}>{account.isActive ? "Disable login" : "Enable login"}</button>}
                {account.id === staff.id && <span className="staff-hint">You</span>}
              </article>)}</div>}
            </>}
          </>}
        </section>
      )}
    </main>
  );
}

function formatMoney(value: number, currency: string) {
  return new Intl.NumberFormat("en", { style: "currency", currency, maximumFractionDigits: 0 }).format(value);
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(`${value.replace(" ", "T")}Z`));
}

function RoomList({ rooms, canManage, onToggle, onSave }: { rooms: Room[]; canManage: boolean; onToggle: (room: Room) => void; onSave: (room: Room, values: { name: string; capacity: number; ratePerNight: number; currency: string }) => Promise<void> }) {
  const [editingId, setEditingId] = useState<number | null>(null);
  if (rooms.length === 0) return <p className="staff-empty">No rooms added yet. An administrator can add the lodge’s room inventory here.</p>;
  return <div className="dashboard-room-list">{rooms.map((room) => <article className={`dashboard-room ${room.isActive ? "" : "room-inactive"}`} key={room.id}>
    {editingId === room.id ? <form className="room-edit-form" onSubmit={async (event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      try {
        await onSave(room, { name: String(form.get("name")), capacity: Number(form.get("capacity")), ratePerNight: Number(form.get("ratePerNight")), currency: String(form.get("currency")) });
        setEditingId(null);
      } catch (error) { window.alert(error instanceof Error ? error.message : "Could not save room."); }
    }}>
      <label>Room name<input name="name" required maxLength={80} defaultValue={room.name} /></label>
      <label>Guests<input name="capacity" type="number" min="1" max="20" required defaultValue={room.capacity} /></label>
      <label>Rate / night<input name="ratePerNight" type="number" min="0" step="any" required defaultValue={room.ratePerNight} /></label>
      <label>Currency<select name="currency" defaultValue={room.currency}><option value="TZS">TZS</option><option value="USD">USD</option><option value="KES">KES</option></select></label>
      <div className="room-edit-actions"><button type="submit">Save changes</button><button type="button" onClick={() => setEditingId(null)}>Cancel</button></div>
    </form> : <>
      {room.photoData && <img className="dashboard-room-photo" src={room.photoData} alt={`${room.name} room`} />}
      <div><h3>{room.name}</h3><p>Up to {room.capacity} guests · {formatMoney(room.ratePerNight, room.currency)} / night</p></div>
      <span className={`room-occupancy ${room.occupiedBookingId ? "occupied" : "available"}`}>{!room.isActive ? "Hidden" : room.occupiedBookingId ? `Occupied · ${room.occupiedBy}` : "Available"}</span>
      {canManage && <><button type="button" onClick={() => setEditingId(room.id)}>Edit</button><button type="button" onClick={() => onToggle(room)}>{room.isActive ? "Hide" : "Activate"}</button></>}
    </>}
  </article>)}</div>;
}

function BookingList({ bookings, rooms, onUpdate, canRecordStay }: { bookings: Booking[]; rooms: Room[]; onUpdate: (booking: Booking, update: { status?: Booking["status"]; roomId?: number; action?: "check_in" | "check_out" }) => void; canRecordStay: boolean }) {
  if (bookings.length === 0) return <p className="staff-empty">No booking requests in this view.</p>;
  return <div className="staff-booking-list">{bookings.map((booking) => {
    const assignedRoom = rooms.find((room) => room.id === booking.roomId);
    const candidateRooms = rooms.filter((room) => room.isActive && room.capacity >= booking.guests);
    return <article className="staff-booking-card" key={booking.id}>
      <div className="staff-booking-top"><div><h2>{booking.fullName}</h2><a href={`mailto:${booking.email}`}>{booking.email}</a>{booking.phone && <a href={`tel:${booking.phone}`}>{booking.phone}</a>}</div><span className={`booking-status status-${booking.status}`}>{booking.status}</span></div>
      <p><strong>Dates:</strong> {booking.arrivalDate} – {booking.departureDate} · <strong>Guests:</strong> {booking.guests}</p>
      {booking.roomName && <p><strong>Requested room:</strong> {booking.roomName}</p>}
      {booking.amount !== null && <p><strong>Estimated room cost:</strong> {formatMoney(booking.amount, booking.currency)}</p>}
      {booking.message && <p className="staff-booking-message">{booking.message}</p>}
      {booking.status === "pending" && <div className="staff-booking-actions">
        {candidateRooms.length > 0 && <select aria-label={`Assign a room for ${booking.fullName}`} defaultValue={assignedRoom?.id ?? ""} onChange={(event) => { const nextRoom = Number(event.target.value); if (nextRoom) onUpdate(booking, { roomId: nextRoom, status: "pending" }); }}><option value="" disabled>Assign room</option>{candidateRooms.map((room) => <option key={room.id} value={room.id}>{room.name} · {formatMoney(room.ratePerNight, room.currency)}/night</option>)}</select>}
        <button type="button" disabled={!assignedRoom || !assignedRoom.isActive} onClick={() => onUpdate(booking, { status: "confirmed", roomId: assignedRoom?.id })}>Confirm booking</button>
        <button type="button" onClick={() => onUpdate(booking, { status: "declined" })}>Decline</button>
      </div>}
      {booking.status === "confirmed" && <div className="staff-booking-actions">
        {canRecordStay && !booking.checkedInAt && <button type="button" onClick={() => onUpdate(booking, { action: "check_in" })}>Record check-in</button>}
        {canRecordStay && booking.checkedInAt && !booking.checkedOutAt && <button type="button" onClick={() => onUpdate(booking, { action: "check_out" })}>Check guest out</button>}
        {booking.checkedInAt && <span className="staff-checkin-note">Checked in {formatDateTime(booking.checkedInAt)}{booking.checkedOutAt ? ` · Out ${formatDateTime(booking.checkedOutAt)}` : ""}</span>}
      </div>}
    </article>;
  })}</div>;
}
