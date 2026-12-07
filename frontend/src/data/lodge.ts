export type Suite = {
  id: string;
  name: string;
  category: string;
  nightly: number | null;
  guests: number | null;
  area: number | null;
  setting: string;
  description: string;
  details: string;
  bedding: string;
  image: string;
};

// Room names, capacities, and rates can be added when the lodge confirms them.
export const suites: Suite[] = [
  {
    id: "guest-room",
    name: "Guest Room",
    category: "Guest Room",
    nightly: null,
    guests: null,
    area: null,
    setting: "Digital Executive Lodge · Babati, Manyara",
    description: "A comfortable room for your stay in Babati. Contact the lodge to confirm availability, room details, and the rate for your dates.",
    details: "Availability and room details confirmed by the lodge",
    bedding: "Room details on request",
    image: "/lodge/lodge-entry-sign.jpeg",
  },
];

export const suiteCategories = ["All Rooms"];

export const conciergeTopics = [
  "Room availability and rates",
  "Booking for one or more days",
  "Check-in and arrival details",
  "Other questions about the lodge",
];

export function countNights(checkIn: string, checkOut: string) {
  if (!checkIn || !checkOut) return 0;
  const nights = (new Date(`${checkOut}T00:00:00`).getTime() - new Date(`${checkIn}T00:00:00`).getTime()) / 86_400_000;
  return Number.isFinite(nights) && nights > 0 ? nights : 0;
}
