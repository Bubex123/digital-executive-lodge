# Digital Executive Lodge API

Local Express API for the lodge website. Room inventory, booking requests, staff accounts, and guest check-ins are stored in a local SQLite database at `data/wild-fig.sqlite`.

## Run locally

Use Node.js 26 or later (the API uses Node's built-in SQLite and TypeScript support).

```sh
npm install
npm run dev
```

The API listens on port `4000` and allows browser requests from `http://localhost:3000` by default. Copy `.env.example` to `.env` to override these settings.

The first administrator must be configured locally in `backend/.env` using `ADMIN_EMAIL` and a unique `ADMIN_PASSWORD` of 12–128 characters with uppercase and lowercase letters, a number, and a symbol. Sign in at `http://localhost:3000/staff`, then add the lodge's real rooms, guest capacities, and nightly rates under **Rooms**. Public booking requests will then show those rooms and live date availability; staff confirms each request.

To create the first administrator, set `ADMIN_EMAIL` and a unique strong `ADMIN_PASSWORD` in `.env`, then start the API. The account is created only if that email is not already present. After the first startup, remove the password from `.env`; the administrator can add staff through the protected API.

## Routes

- `GET /api/health` — service health check.
- `GET /api/rooms` — lists active rooms and availability for optional dates and guest count.
- `POST /api/bookings` — creates a pending online booking request with a selected room and estimated rate. Arrival is not a reservation confirmation.
- `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` — staff session endpoints.
- `GET /api/admin/dashboard` — staff dashboard metrics, room status, bookings, and check-in history.
- `GET /api/bookings`, `PATCH /api/bookings/:id` — staff booking review, room assignment, confirmation, and check-in/check-out updates.
- `POST /api/rooms`, `PATCH /api/rooms/:id` — administrator-only room inventory and nightly rate management.
- `GET /api/staff`, `POST /api/staff`, `PATCH /api/staff/:id`, `POST /api/staff/:id/password` — administrator-only staff management.

Staff passwords are stored as scrypt hashes. Sessions use random tokens in HTTP-only cookies, with only token hashes stored in SQLite. Roles are `ADMIN` and `STAFF`; both can manage enquiries, while only administrators can manage staff accounts.

Example request:

```json
{
  "fullName": "Sam Guest",
  "email": "sam@example.com",
  "phone": "+254700000000",
  "arrivalDate": "2026-12-10",
  "departureDate": "2026-12-12",
  "guests": 2,
  "message": "A garden-facing room, if available."
}
```

The booking route records an enquiry; it does not check room availability or confirm a reservation. The frontend can be connected to this endpoint once the enquiry form collects guest contact details.
