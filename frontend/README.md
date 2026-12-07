# Digital Executive Lodge frontend

Responsive Next.js site for Digital Executive Lodge.

## Run locally

```bash
npm run dev
```

On Windows PowerShell, use `npm.cmd run dev` if script execution policy blocks `npm`.
Open [http://localhost:3000](http://localhost:3000). Start the backend separately for booking enquiries.

## Project structure

- `src/app/page.tsx` is the route entry.
- `src/components/lodge/LodgeHome.tsx` composes the page and owns shared suite selection and guest-access modal state.
- `src/components/lodge/` contains the header, hero, photo gallery, suite catalog, stay finder, booking flow, location map, reviews, concierge, footer, and smaller booking components.
- `src/data/lodge.ts` holds suite details, filter categories, concierge topics, and the stay-length helper.
- `src/app/globals.css` contains the shared responsive lodge styles.

Suite selection is shared between the catalog, stay finder, and booking form. The booking form posts enquiries to the backend at `http://localhost:4000` by default; set `NEXT_PUBLIC_API_URL` to use a different API address.

The lodge's provided photos are stored in `public/lodge/` and displayed in the home-page gallery.

```mermaid
flowchart TD
  Page[app/page.tsx] --> Home[LodgeHome]
  Home --> Header[SiteHeader]
  Home --> Browse[SuitesSection]
  Home --> Finder[StayFinderSection]
  Home --> Booking[BookingSection]
  Browse -->|selected suite| Home
  Finder -->|recommended suite| Home
  Home -->|shared suite selection| Booking
  Booking --> Picker[SuitePicker]
  Booking --> Estimate[StayEstimate]
  Booking -->|POST /api/bookings| API[Backend]
  Home --> Location[LocationSection]
  Home --> Concierge[ConciergeSection]
  Home --> Reviews[ReviewsSection]
  Header -->|Sign In| GuestModal[GuestAccessModal]
  Reviews -->|Sign In| GuestModal
  Concierge -->|Tracked inquiry| GuestModal
```

The main guest path is **browse suites → compare a suggested fit → send a booking enquiry → contact the concierge**. The header and closing call-to-action both lead directly to booking.
## Backend connection

The frontend reads `NEXT_PUBLIC_API_URL` from `.env.local`. The local file is set to `http://localhost:4000`; start the API in a second terminal from `../backend` with `npm.cmd run dev`.

Room availability and rates come from the backend inventory. An administrator must add the lodge’s real rooms, guest capacities, and nightly rates in the staff dashboard before guests can submit online booking requests. Requests remain pending until staff confirms them.
