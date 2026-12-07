import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";

const databasePath = resolve(process.env.DATABASE_PATH ?? "data/wild-fig.sqlite");
mkdirSync(dirname(databasePath), { recursive: true });

export const database = new DatabaseSync(databasePath);

database.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS booking_enquiries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT,
    arrival_date TEXT NOT NULL,
    departure_date TEXT NOT NULL,
    guests INTEGER NOT NULL CHECK (guests BETWEEN 1 AND 20),
    message TEXT,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'declined')),
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS staff (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'STAFF' CHECK (role IN ('ADMIN', 'STAFF')),
    is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS staff_sessions (
    token_hash TEXT PRIMARY KEY,
    staff_id INTEGER NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS staff_sessions_expiry_idx ON staff_sessions(expires_at);
  CREATE INDEX IF NOT EXISTS booking_enquiries_created_idx ON booking_enquiries(created_at DESC);

  CREATE TABLE IF NOT EXISTS lodge_rooms (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE COLLATE NOCASE,
    capacity INTEGER NOT NULL CHECK (capacity >= 1),
    rate_per_night REAL NOT NULL CHECK (rate_per_night >= 0),
    currency TEXT NOT NULL DEFAULT 'TZS',
    is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS guest_reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    booking_id INTEGER NOT NULL UNIQUE REFERENCES booking_enquiries(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL,
    rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

const bookingColumns = database.prepare("PRAGMA table_info(booking_enquiries)").all() as { name: string }[];
const existingBookingColumns = new Set(bookingColumns.map((column) => column.name));
if (!existingBookingColumns.has("room_id")) {
  database.exec("ALTER TABLE booking_enquiries ADD COLUMN room_id INTEGER REFERENCES lodge_rooms(id)");
}
if (!existingBookingColumns.has("amount")) {
  database.exec("ALTER TABLE booking_enquiries ADD COLUMN amount REAL");
}
if (!existingBookingColumns.has("currency")) {
  database.exec("ALTER TABLE booking_enquiries ADD COLUMN currency TEXT NOT NULL DEFAULT 'TZS'");
}
if (!existingBookingColumns.has("checked_in_at")) {
  database.exec("ALTER TABLE booking_enquiries ADD COLUMN checked_in_at TEXT");
}
if (!existingBookingColumns.has("checked_out_at")) {
  database.exec("ALTER TABLE booking_enquiries ADD COLUMN checked_out_at TEXT");
}
if (!existingBookingColumns.has("confirmed_at")) {
  database.exec("ALTER TABLE booking_enquiries ADD COLUMN confirmed_at TEXT");
}

const roomColumns = database.prepare("PRAGMA table_info(lodge_rooms)").all() as { name: string }[];
if (!roomColumns.some((column) => column.name === "capacity")) {
  database.exec("ALTER TABLE lodge_rooms ADD COLUMN capacity INTEGER NOT NULL DEFAULT 2");
}
if (!roomColumns.some((column) => column.name === "photo_data")) {
  database.exec("ALTER TABLE lodge_rooms ADD COLUMN photo_data TEXT");
}

database.exec(`CREATE INDEX IF NOT EXISTS booking_enquiries_room_dates_idx
  ON booking_enquiries(room_id, arrival_date, departure_date, status);`);
