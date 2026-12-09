import "dotenv/config";
import cors from "cors";
import express, { type ErrorRequestHandler, type Request, type Response } from "express";
import helmet from "helmet";
import morgan from "morgan";
import {
  clearSessionCookie,
  hashPassword,
  hashSessionToken,
  newSessionToken,
  readSessionCookie,
  requireAdmin,
  requireStaff,
  sessionDurationMs,
  setSessionCookie,
  verifyPassword,
  type StaffRole,
  type StaffUser,
} from "./auth.ts";
import { database } from "./database.ts";

const app = express();
const port = Number(process.env.PORT ?? 4000);
const allowedOrigin = process.env.FRONTEND_URL ?? "http://localhost:3000";

app.disable("x-powered-by");
app.use(helmet());
app.use(cors({ origin: allowedOrigin, credentials: true }));
app.use(express.json({ limit: "3mb" }));
app.use(morgan("dev"));

app.get("/api/health", (_request: Request, response: Response) => {
  response.json({ status: "ok", service: "digital-executive-lodge-api" });
});

app.get("/api/reviews", (_request: Request, response: Response) => {
  const summary = database.prepare("SELECT COUNT(*) AS count, ROUND(AVG(rating), 1) AS average FROM guest_reviews").get() as
    { count: number; average: number | null };
  const reviews = database.prepare(`SELECT full_name AS fullName, rating, comment, created_at AS createdAt
    FROM guest_reviews ORDER BY created_at DESC LIMIT 30`).all();
  response.json({ count: summary.count, average: summary.average, reviews });
});

app.post("/api/reviews", (request: Request, response: Response) => {
  const { fullName, email, rating, comment } = request.body ?? {};
  if (typeof fullName !== "string" || fullName.trim().length < 2 || fullName.trim().length > 120
    || typeof email !== "string" || email.trim().length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    || !Number.isInteger(rating) || rating < 1 || rating > 5
    || typeof comment !== "string" || comment.trim().length < 8 || comment.trim().length > 2000) {
    response.status(400).json({ error: "Enter your name, a valid email, a 1–5 star rating, and a review of at least 8 characters." });
    return;
  }
  const booking = database.prepare(`SELECT b.id FROM booking_enquiries b
    WHERE b.status = 'confirmed' AND b.checked_out_at IS NOT NULL
      AND lower(trim(b.full_name)) = lower(?) AND lower(b.email) = lower(?)
      AND NOT EXISTS (SELECT 1 FROM guest_reviews r WHERE r.booking_id = b.id)
    ORDER BY b.checked_out_at DESC LIMIT 1`).get(fullName.trim(), email.trim()) as { id: number } | undefined;
  if (!booking) {
    response.status(403).json({ error: "We couldn’t match a checked-out stay to that name and email, or that stay already has a review. Please contact reception if this seems wrong." });
    return;
  }
  database.prepare("INSERT INTO guest_reviews (booking_id, full_name, email, rating, comment) VALUES (?, ?, ?, ?, ?)")
    .run(booking.id, fullName.trim(), email.trim().toLowerCase(), rating, comment.trim());
  response.status(201).json({ message: "Thank you. Your verified review is now published." });
});

app.post("/api/auth/login", async (request: Request, response: Response) => {
  const { email, password } = request.body ?? {};
  if (typeof email !== "string" || typeof password !== "string") {
    response.status(400).json({ error: "Email and password are required." });
    return;
  }

  const staff = database.prepare(`
    SELECT id, full_name AS fullName, email, password_hash AS passwordHash,
           role, is_active AS isActive
    FROM staff WHERE email = ? COLLATE NOCASE
  `).get(email.trim()) as (Omit<StaffUser, "isActive"> & { isActive: number; passwordHash: string }) | undefined;

  if (!staff || !staff.isActive || !(await verifyPassword(password, staff.passwordHash))) {
    response.status(401).json({ error: "Email or password is incorrect." });
    return;
  }

  database.prepare("DELETE FROM staff_sessions WHERE expires_at <= ?").run(Date.now());
  const token = newSessionToken();
  database.prepare("INSERT INTO staff_sessions (token_hash, staff_id, expires_at) VALUES (?, ?, ?)")
    .run(hashSessionToken(token), staff.id, Date.now() + sessionDurationMs);
  setSessionCookie(response, token);
  response.json({ staff: publicStaff(staff) });
});

app.post("/api/auth/logout", requireStaff, (request: Request, response: Response) => {
  const token = readSessionCookie(request);
  if (token) database.prepare("DELETE FROM staff_sessions WHERE token_hash = ?").run(hashSessionToken(token));
  clearSessionCookie(response);
  response.status(204).end();
});

app.get("/api/auth/me", requireStaff, (_request: Request, response: Response) => {
  response.json({ staff: response.locals.staff });
});

app.get("/api/rooms", (request: Request, response: Response) => {
  const { arrivalDate, departureDate, guests } = request.query;
  const hasDates = arrivalDate !== undefined || departureDate !== undefined;
  if (hasDates && (!isDateOnly(arrivalDate) || !isDateOnly(departureDate) || String(departureDate) <= String(arrivalDate))) {
    response.status(400).json({ error: "Choose a valid arrival and departure date." });
    return;
  }
  const partySize = guests === undefined ? 1 : Number(guests);
  if (!Number.isInteger(partySize) || partySize < 1 || partySize > 20) {
    response.status(400).json({ error: "Guest count must be between 1 and 20." });
    return;
  }

  const rooms = database.prepare(`
    SELECT r.id, r.name, r.capacity, r.rate_per_night AS ratePerNight, r.currency, r.photo_data AS photoData,
      CASE WHEN ? = 0 OR NOT EXISTS (
        SELECT 1 FROM booking_enquiries b WHERE b.room_id = r.id AND b.status = 'confirmed'
          AND b.checked_out_at IS NULL AND b.arrival_date < ? AND b.departure_date > ?
      ) THEN 1 ELSE 0 END AS available
    FROM lodge_rooms r WHERE r.is_active = 1 AND r.capacity >= ? ORDER BY r.name
  `).all(hasDates ? 1 : 0, String(departureDate ?? ""), String(arrivalDate ?? ""), partySize);
  response.json({ rooms });
});

app.get("/api/admin/dashboard", requireStaff, (request: Request, response: Response) => {
  const requestedDate = request.query.date;
  const today = isDateOnly(requestedDate) ? String(requestedDate) : lodgeToday();
  const startOfWeek = startOfLodgeWeek(today);
  const revenue = database.prepare(`
    SELECT currency,
      COALESCE(SUM(CASE WHEN date(confirmed_at, '+3 hours') = ? THEN amount ELSE 0 END), 0) AS today,
      COALESCE(SUM(CASE WHEN date(confirmed_at, '+3 hours') BETWEEN ? AND ? THEN amount ELSE 0 END), 0) AS thisWeek
    FROM booking_enquiries WHERE status = 'confirmed' GROUP BY currency
  `).all(today, startOfWeek, today);
  const bookingActivity = database.prepare(`
    SELECT COALESCE(SUM(CASE WHEN date(created_at, '+3 hours') = ? THEN 1 ELSE 0 END), 0) AS today,
      COALESCE(SUM(CASE WHEN date(created_at, '+3 hours') BETWEEN ? AND ? THEN 1 ELSE 0 END), 0) AS thisWeek
    FROM booking_enquiries
  `).get(today, startOfWeek, today);
  const rooms = database.prepare(`
    SELECT r.id, r.name, r.capacity, r.rate_per_night AS ratePerNight, r.currency, r.photo_data AS photoData, r.is_active AS isActive,
      (SELECT b.id FROM booking_enquiries b WHERE b.room_id = r.id AND b.status = 'confirmed'
        AND b.checked_out_at IS NULL AND b.arrival_date <= ? AND b.departure_date > ? ORDER BY b.arrival_date LIMIT 1) AS occupiedBookingId,
      (SELECT b.full_name FROM booking_enquiries b WHERE b.room_id = r.id AND b.status = 'confirmed'
        AND b.checked_out_at IS NULL AND b.arrival_date <= ? AND b.departure_date > ? ORDER BY b.arrival_date LIMIT 1) AS occupiedBy
    FROM lodge_rooms r ORDER BY r.name
  `).all(today, today, today, today);
  const bookings = database.prepare(`
    SELECT b.id, b.full_name AS fullName, b.email, b.phone, b.arrival_date AS arrivalDate,
      b.departure_date AS departureDate, b.guests, b.message, b.status, b.created_at AS createdAt,
      b.amount, b.currency, b.room_id AS roomId, r.name AS roomName, b.confirmed_at AS confirmedAt,
      b.checked_in_at AS checkedInAt, b.checked_out_at AS checkedOutAt
    FROM booking_enquiries b LEFT JOIN lodge_rooms r ON r.id = b.room_id
    ORDER BY b.created_at DESC LIMIT 200
  `).all();
  const guestHistory = database.prepare(`
    SELECT b.id, b.full_name AS fullName, b.email, b.phone, b.arrival_date AS arrivalDate,
      b.departure_date AS departureDate, b.guests, b.checked_in_at AS checkedInAt,
      b.checked_out_at AS checkedOutAt, r.name AS roomName
    FROM booking_enquiries b LEFT JOIN lodge_rooms r ON r.id = b.room_id
    WHERE b.checked_in_at >= datetime('now', '-30 days') ORDER BY b.checked_in_at DESC LIMIT 200
  `).all();
  response.json({ today, startOfWeek, revenue, bookingActivity, rooms, bookings, guestHistory });
});

app.post("/api/rooms", requireStaff, requireAdmin, (request: Request, response: Response) => {
  const { name, capacity, ratePerNight, currency = "TZS", photoData = null } = request.body ?? {};
  if (typeof name !== "string" || name.trim().length < 1 || name.trim().length > 80
    || !Number.isInteger(capacity) || capacity < 1 || capacity > 20
    || typeof ratePerNight !== "number" || !Number.isFinite(ratePerNight) || ratePerNight < 0
    || typeof currency !== "string" || !/^[A-Z]{3}$/.test(currency)
    || (photoData !== null && (typeof photoData !== "string" || photoData.length > 2_850_000
      || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(photoData)))) {
    response.status(400).json({ error: "Enter valid room details and choose a JPEG, PNG, or WebP photo under 2 MB." });
    return;
  }
  try {
    const result = database.prepare("INSERT INTO lodge_rooms (name, capacity, rate_per_night, currency, photo_data) VALUES (?, ?, ?, ?, ?)")
      .run(name.trim(), capacity, ratePerNight, currency, photoData);
    response.status(201).json({ room: { id: Number(result.lastInsertRowid), name: name.trim(), capacity, ratePerNight, currency, photoData, isActive: true } });
  } catch (error) {
    if (error instanceof Error && error.message.includes("UNIQUE")) {
      response.status(409).json({ error: "A room with that name already exists." });
      return;
    }
    throw error;
  }
});

app.patch("/api/rooms/:id", requireStaff, requireAdmin, (request: Request, response: Response) => {
  const id = Number(request.params.id);
  const { name, capacity, ratePerNight, currency, isActive } = request.body ?? {};
  if (!Number.isSafeInteger(id) || id < 1 || (name !== undefined && (typeof name !== "string" || !name.trim() || name.trim().length > 80))
    || (capacity !== undefined && (!Number.isInteger(capacity) || capacity < 1 || capacity > 20))
    || (ratePerNight !== undefined && (typeof ratePerNight !== "number" || !Number.isFinite(ratePerNight) || ratePerNight < 0))
    || (currency !== undefined && (typeof currency !== "string" || !/^[A-Z]{3}$/.test(currency)))
    || (isActive !== undefined && typeof isActive !== "boolean")) {
    response.status(400).json({ error: "Provide valid room details." });
    return;
  }
  const existing = database.prepare("SELECT id, name, capacity, rate_per_night AS ratePerNight, currency, is_active AS isActive FROM lodge_rooms WHERE id = ?").get(id) as
    { id: number; name: string; capacity: number; ratePerNight: number; currency: string; isActive: number } | undefined;
  if (!existing) {
    response.status(404).json({ error: "Room not found." });
    return;
  }
  database.prepare("UPDATE lodge_rooms SET name = ?, capacity = ?, rate_per_night = ?, currency = ?, is_active = ? WHERE id = ?")
    .run(name?.trim() ?? existing.name, capacity ?? existing.capacity, ratePerNight ?? existing.ratePerNight, currency ?? existing.currency,
      isActive === undefined ? existing.isActive : Number(isActive), id);
  response.json({ room: { id, name: name?.trim() ?? existing.name, capacity: capacity ?? existing.capacity,
    ratePerNight: ratePerNight ?? existing.ratePerNight, currency: currency ?? existing.currency,
    isActive: isActive === undefined ? Boolean(existing.isActive) : isActive } });
});

app.get("/api/bookings", requireStaff, (request: Request, response: Response) => {
  const { status } = request.query;
  if (status !== undefined && !["pending", "confirmed", "declined"].includes(String(status))) {
    response.status(400).json({ error: "Status must be pending, confirmed, or declined." });
    return;
  }

  const bookings = status
    ? database.prepare(`SELECT id, full_name AS fullName, email, phone, arrival_date AS arrivalDate,
        departure_date AS departureDate, guests, message, status, created_at AS createdAt
        FROM booking_enquiries WHERE status = ? ORDER BY created_at DESC LIMIT 100`).all(String(status))
    : database.prepare(`SELECT id, full_name AS fullName, email, phone, arrival_date AS arrivalDate,
        departure_date AS departureDate, guests, message, status, created_at AS createdAt
        FROM booking_enquiries ORDER BY created_at DESC LIMIT 100`).all();
  response.json({ bookings });
});

app.patch("/api/bookings/:id", requireStaff, (request: Request, response: Response) => {
  const id = Number(request.params.id);
  const { status, roomId, action } = request.body ?? {};
  if (!Number.isSafeInteger(id) || id < 1) {
    response.status(400).json({ error: "Booking id is invalid." });
    return;
  }
  if (action === "check_in" || action === "check_out") {
    if (response.locals.staff.role !== "STAFF") {
      response.status(403).json({ error: "Only lodge staff can record guest arrivals and departures." });
      return;
    }
    const existing = database.prepare("SELECT status, arrival_date AS arrivalDate, checked_in_at AS checkedInAt FROM booking_enquiries WHERE id = ?").get(id) as
      { status: string; arrivalDate: string; checkedInAt: string | null } | undefined;
    if (!existing) {
      response.status(404).json({ error: "Booking enquiry not found." });
      return;
    }
    if (existing.status !== "confirmed") {
      response.status(409).json({ error: "Confirm the booking before recording a guest arrival." });
      return;
    }
    if (action === "check_in" && existing.arrivalDate > lodgeToday()) {
      response.status(409).json({ error: "Guest check-in can be recorded on or after the booked arrival date." });
      return;
    }
    if (action === "check_in") database.prepare("UPDATE booking_enquiries SET checked_in_at = datetime('now'), checked_out_at = NULL WHERE id = ?").run(id);
    else if (!existing.checkedInAt) {
      response.status(409).json({ error: "Record guest arrival before checking them out." });
      return;
    } else database.prepare("UPDATE booking_enquiries SET checked_out_at = datetime('now') WHERE id = ?").run(id);
    response.json({ booking: { id, action, success: true } });
    return;
  }
  if (!["pending", "confirmed", "declined"].includes(status)) {
    response.status(400).json({ error: "Status must be pending, confirmed, or declined." });
    return;
  }
  const existing = database.prepare(`SELECT arrival_date AS arrivalDate, departure_date AS departureDate,
    guests, room_id AS roomId FROM booking_enquiries WHERE id = ?`).get(id) as
    { arrivalDate: string; departureDate: string; guests: number; roomId: number | null } | undefined;
  if (!existing) {
    response.status(404).json({ error: "Booking enquiry not found." });
    return;
  }
  if (status === "confirmed") {
    const assignedRoomId = roomId ?? existing.roomId;
    if (!Number.isInteger(assignedRoomId)) {
      response.status(400).json({ error: "Assign a room before confirming this booking." });
      return;
    }
    const room = database.prepare("SELECT id, capacity, rate_per_night AS ratePerNight, currency FROM lodge_rooms WHERE id = ? AND is_active = 1").get(assignedRoomId) as
      { id: number; capacity: number; ratePerNight: number; currency: string } | undefined;
    if (!room) {
      response.status(400).json({ error: "Choose an active room for this booking." });
      return;
    }
    if (room.capacity < existing.guests) {
      response.status(400).json({ error: "The selected room does not fit this guest count." });
      return;
    }
    if (!isRoomAvailable(room.id, existing.arrivalDate, existing.departureDate, id)) {
      response.status(409).json({ error: "That room is already booked for these dates." });
      return;
    }
    const nights = dateDifference(existing.arrivalDate, existing.departureDate);
    const amount = room.ratePerNight * nights;
    database.prepare(`UPDATE booking_enquiries SET status = ?, room_id = ?, amount = ?, currency = ?, confirmed_at = datetime('now'), checked_out_at = NULL WHERE id = ?`)
      .run(status, room.id, amount, room.currency, id);
    response.json({ booking: { id, status, roomId: room.id, amount, currency: room.currency } });
    return;
  }
  if (status === "pending" && roomId !== undefined) {
    const room = database.prepare("SELECT id, capacity, rate_per_night AS ratePerNight, currency FROM lodge_rooms WHERE id = ? AND is_active = 1").get(roomId) as
      { id: number; capacity: number; ratePerNight: number; currency: string } | undefined;
    if (!room || room.capacity < existing.guests) {
      response.status(400).json({ error: "Choose an active room that fits this guest count." });
      return;
    }
    if (!isRoomAvailable(room.id, existing.arrivalDate, existing.departureDate, id)) {
      response.status(409).json({ error: "That room is already booked for these dates." });
      return;
    }
    const amount = room.ratePerNight * dateDifference(existing.arrivalDate, existing.departureDate);
    database.prepare("UPDATE booking_enquiries SET room_id = ?, amount = ?, currency = ? WHERE id = ?")
      .run(room.id, amount, room.currency, id);
    response.json({ booking: { id, status, roomId: room.id, amount, currency: room.currency } });
    return;
  }
  database.prepare("UPDATE booking_enquiries SET status = ?, confirmed_at = NULL WHERE id = ?").run(status, id);
  response.json({ booking: { id, status } });
});

app.get("/api/staff", requireStaff, requireAdmin, (_request: Request, response: Response) => {
  const staff = database.prepare(`SELECT id, full_name AS fullName, email, role,
    is_active AS isActive, created_at AS createdAt FROM staff ORDER BY full_name`).all();
  response.json({ staff });
});

app.post("/api/staff", requireStaff, requireAdmin, async (request: Request, response: Response) => {
  const { fullName, email, password, role = "STAFF" } = request.body ?? {};
  const errors: Record<string, string> = {};
  if (typeof fullName !== "string" || fullName.trim().length < 2 || fullName.trim().length > 120) {
    errors.fullName = "Name must be between 2 and 120 characters.";
  }
  if (typeof email !== "string" || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "Enter a valid email address.";
  }
  if (!isValidPassword(password)) errors.password = "Use 12–128 characters with an uppercase letter, a lowercase letter, a number, and a symbol.";
  if (role !== "ADMIN" && role !== "STAFF") errors.role = "Role must be ADMIN or STAFF.";
  if (Object.keys(errors).length) {
    response.status(400).json({ error: "Please check the staff details.", fields: errors });
    return;
  }
  if (database.prepare("SELECT id FROM staff WHERE email = ? COLLATE NOCASE").get(email.trim())) {
    response.status(409).json({ error: "A staff account with this email already exists." });
    return;
  }

  const passwordHash = await hashPassword(password);
  const result = database.prepare("INSERT INTO staff (full_name, email, password_hash, role) VALUES (?, ?, ?, ?)")
    .run(fullName.trim(), email.trim().toLowerCase(), passwordHash, role);
  response.status(201).json({ staff: {
    id: Number(result.lastInsertRowid), fullName: fullName.trim(), email: email.trim().toLowerCase(), role, isActive: true,
  } });
});

app.post("/api/staff/:id/password", requireStaff, requireAdmin, async (request: Request, response: Response) => {
  const id = Number(request.params.id);
  const { password } = request.body ?? {};
  if (!Number.isSafeInteger(id) || id < 1) {
    response.status(400).json({ error: "Staff id is invalid." });
    return;
  }
  if (!isValidPassword(password)) {
    response.status(400).json({ error: "Use 12–128 characters with an uppercase letter, a lowercase letter, a number, and a symbol." });
    return;
  }
  if (!database.prepare("SELECT id FROM staff WHERE id = ?").get(id)) {
    response.status(404).json({ error: "Staff account not found." });
    return;
  }
  const passwordHash = await hashPassword(password);
  database.prepare("UPDATE staff SET password_hash = ? WHERE id = ?").run(passwordHash, id);
  database.prepare("DELETE FROM staff_sessions WHERE staff_id = ?").run(id);
  response.json({ message: "Password updated. The staff member must sign in again." });
});

app.patch("/api/staff/:id", requireStaff, requireAdmin, (request: Request, response: Response) => {
  const id = Number(request.params.id);
  const { role, isActive } = request.body ?? {};
  if (!Number.isSafeInteger(id) || id < 1 || (role !== undefined && role !== "ADMIN" && role !== "STAFF") || (isActive !== undefined && typeof isActive !== "boolean")) {
    response.status(400).json({ error: "Provide a valid staff id and optional role or active status." });
    return;
  }
  const existing = database.prepare("SELECT id, role, is_active AS isActive FROM staff WHERE id = ?").get(id) as
    { id: number; role: StaffRole; isActive: number } | undefined;
  if (!existing) {
    response.status(404).json({ error: "Staff account not found." });
    return;
  }
  const nextRole = role ?? existing.role;
  const nextActive = isActive === undefined ? Boolean(existing.isActive) : isActive;
  if (existing.role === "ADMIN" && (nextRole !== "ADMIN" || !nextActive)) {
    const activeAdmins = database.prepare("SELECT COUNT(*) AS count FROM staff WHERE role = 'ADMIN' AND is_active = 1").get() as { count: number };
    if (activeAdmins.count <= 1) {
      response.status(409).json({ error: "The last active administrator cannot be demoted or deactivated." });
      return;
    }
  }
  database.prepare("UPDATE staff SET role = ?, is_active = ? WHERE id = ?").run(nextRole, Number(nextActive), id);
  if (!nextActive) database.prepare("DELETE FROM staff_sessions WHERE staff_id = ?").run(id);
  response.json({ staff: { id, role: nextRole, isActive: nextActive } });
});

app.post("/api/bookings", (request: Request, response: Response) => {
  const { fullName, email, phone, arrivalDate, departureDate, guests, message, roomId } = request.body ?? {};
  const errors: Record<string, string> = {};

  if (typeof fullName !== "string" || fullName.trim().length < 2 || fullName.trim().length > 120) {
    errors.fullName = "Enter your name (2 to 120 characters).";
  }
  if (typeof email !== "string" || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "Enter a valid email address.";
  }
  if (phone !== undefined && phone !== null && (typeof phone !== "string" || phone.length > 40)) {
    errors.phone = "Phone number must be 40 characters or fewer.";
  }
  if (!isDateOnly(arrivalDate)) errors.arrivalDate = "Choose a valid arrival date.";
  if (isDateOnly(arrivalDate) && arrivalDate < lodgeToday()) errors.arrivalDate = "Arrival date cannot be in the past.";
  if (!isDateOnly(departureDate)) errors.departureDate = "Choose a valid departure date.";
  if (isDateOnly(arrivalDate) && isDateOnly(departureDate) && departureDate <= arrivalDate) {
    errors.departureDate = "Departure must be after arrival.";
  }
  if (!Number.isInteger(guests) || guests < 1 || guests > 20) {
    errors.guests = "Guest count must be between 1 and 20.";
  }
  if (message !== undefined && message !== null && (typeof message !== "string" || message.length > 2000)) {
    errors.message = "Message must be 2,000 characters or fewer.";
  }
  let room: { id: number; capacity: number; ratePerNight: number; currency: string } | undefined;
  if (roomId !== undefined && roomId !== null) {
    if (!Number.isSafeInteger(roomId) || roomId < 1) errors.roomId = "Select a valid room.";
    else {
      room = database.prepare("SELECT id, capacity, rate_per_night AS ratePerNight, currency FROM lodge_rooms WHERE id = ? AND is_active = 1").get(roomId) as typeof room;
      if (!room) errors.roomId = "That room is not available for booking.";
      else if (Number.isInteger(guests) && room.capacity < guests) errors.roomId = "That room does not fit your guest count.";
      else if (isDateOnly(arrivalDate) && isDateOnly(departureDate) && !isRoomAvailable(room.id, arrivalDate, departureDate)) {
        errors.roomId = "That room is already booked for your chosen dates. Please choose another room.";
      }
    }
  }

  if (Object.keys(errors).length > 0) {
    response.status(400).json({ error: "Please check the booking details.", fields: errors });
    return;
  }

  const nights = dateDifference(arrivalDate, departureDate);
  const amount = room ? room.ratePerNight * nights : null;
  const currency = room?.currency ?? "TZS";
  const result = database.prepare(`
    INSERT INTO booking_enquiries (full_name, email, phone, arrival_date, departure_date, guests, message, room_id, amount, currency)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    fullName.trim(), email.trim().toLowerCase(), phone?.trim() || null,
    arrivalDate, departureDate, guests, message?.trim() || null, room?.id ?? null, amount, currency,
  );

  response.status(201).json({
    enquiry: {
      id: Number(result.lastInsertRowid),
      status: "pending",
      amount,
      currency,
      message: "Your booking enquiry has been received. The lodge will follow up to confirm availability.",
    },
  });
});

app.use((_request: Request, response: Response) => {
  response.status(404).json({ error: "Route not found." });
});

const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
  if (error instanceof SyntaxError && "body" in error) {
    response.status(400).json({ error: "Request body must be valid JSON." });
    return;
  }
  console.error(error);
  response.status(500).json({ error: "Something went wrong." });
};
app.use(errorHandler);

let server: ReturnType<typeof app.listen> | undefined;

async function start() {
  await bootstrapAdmin();
  database.prepare("DELETE FROM staff_sessions WHERE expires_at <= ?").run(Date.now());
  server = app.listen(port, () => console.log(`Digital Executive Lodge API listening on http://localhost:${port}`));
}

async function bootstrapAdmin() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!password) {
    console.warn("Admin auto-bootstrap is disabled. Set ADMIN_EMAIL and ADMIN_PASSWORD to create the first administrator.");
    return;
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Set a valid ADMIN_EMAIL for the first administrator.");
  }
  if (database.prepare("SELECT id FROM staff WHERE email = ? COLLATE NOCASE").get(email)) return;
  if (!isValidPassword(password)) {
    throw new Error("ADMIN_PASSWORD must be 12–128 characters and include uppercase, lowercase, a number, and a symbol.");
  }

  const fullName = process.env.ADMIN_NAME?.trim() || "Lodge administrator";
  const passwordHash = await hashPassword(password);
  database.prepare("INSERT INTO staff (full_name, email, password_hash, role) VALUES (?, ?, ?, 'ADMIN')")
    .run(fullName, email, passwordHash);
  console.log(`Bootstrapped lodge administrator: ${email}`);
}

function publicStaff(staff: { id: number; fullName: string; email: string; role: StaffRole; isActive: number | boolean }) {
  return { id: staff.id, fullName: staff.fullName, email: staff.email, role: staff.role, isActive: Boolean(staff.isActive) };
}

function isValidPassword(value: unknown): value is string {
  return typeof value === "string" && value.length >= 12 && value.length <= 128
    && /[a-z]/.test(value) && /[A-Z]/.test(value) && /\d/.test(value) && /[^A-Za-z0-9]/.test(value);
}

function isRoomAvailable(roomId: number, arrivalDate: string, departureDate: string, excludeBookingId?: number): boolean {
  const conflict = database.prepare(`SELECT id FROM booking_enquiries
    WHERE room_id = ? AND status = 'confirmed' AND checked_out_at IS NULL
      AND arrival_date < ? AND departure_date > ? AND (? IS NULL OR id != ?) LIMIT 1`)
    .get(roomId, departureDate, arrivalDate, excludeBookingId ?? null, excludeBookingId ?? null);
  return !conflict;
}

function dateDifference(arrivalDate: string, departureDate: string): number {
  return Math.round((Date.parse(`${departureDate}T00:00:00Z`) - Date.parse(`${arrivalDate}T00:00:00Z`)) / 86_400_000);
}

function lodgeToday(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Dar_es_Salaam", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(new Date());
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? "00";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

function startOfLodgeWeek(date: string): string {
  const start = new Date(`${date}T00:00:00Z`);
  start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() + 6) % 7));
  return start.toISOString().slice(0, 10);
}

function isDateOnly(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function shutdown() {
  if (!server) {
    database.close();
    process.exit(0);
    return;
  }
  server.close(() => {
    database.close();
    process.exit(0);
  });
}

void start().catch((error: unknown) => {
  console.error("Unable to start Digital Executive Lodge API:", error);
  database.close();
  process.exitCode = 1;
});

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
