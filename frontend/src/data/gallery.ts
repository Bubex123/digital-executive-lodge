export type LodgePhoto = {
  slug: string;
  src: string;
  alt: string;
  title: string;
  caption: string;
  description: string;
};

export const lodgePhotos: LodgePhoto[] = [
  {
    slug: "lodge-entry-sign",
    src: "/lodge/lodge-entry-sign.jpeg",
    alt: "Digital Executive Lodge sign and main entrance at night",
    title: "The lodge entrance",
    caption: "The lodge entrance",
    description: "Arrive beneath the lodge’s illuminated green roofline and welcome sign. This is the main entrance guests see as they arrive.",
  },
  {
    slug: "lodge-front-courtyard",
    src: "/lodge/lodge-front-courtyard.jpeg",
    alt: "Lodge entrance and paved courtyard",
    title: "A warm welcome",
    caption: "A warm welcome",
    description: "A wider view of the entrance, front gate, and paved courtyard leading into the lodge.",
  },
  {
    slug: "lodge-night-front-angle",
    src: "/lodge/lodge-night-front-angle.jpeg",
    alt: "Digital Executive Lodge exterior at night",
    title: "Evenings at the lodge",
    caption: "Evenings at the lodge",
    description: "The lodge exterior after dark, with the roofline lighting and the front approach visible.",
  },
  {
    slug: "lodge-gate-side",
    src: "/lodge/lodge-gate-side.jpeg",
    alt: "Side view of the lodge gate and garden",
    title: "The garden entrance",
    caption: "The garden entrance",
    description: "A side view of the gated entrance, garden, and covered approach to the property.",
  },
  {
    slug: "lodge-courtyard",
    src: "/lodge/lodge-courtyard.jpeg",
    alt: "Open lodge courtyard and surrounding rooms",
    title: "Room to unwind",
    caption: "Room to unwind",
    description: "The open courtyard gives guests room to move between the lodge buildings and outdoor seating areas.",
  },
  {
    slug: "lodge-stairs",
    src: "/lodge/lodge-stairs.jpeg",
    alt: "Exterior stairs beside the upper lodge rooms",
    title: "The upper rooms",
    caption: "The upper rooms",
    description: "An exterior look at the upper floor, staircase, and access around the lodge building.",
  },
  {
    slug: "lodge-annex",
    src: "/lodge/lodge-annex.jpeg",
    alt: "Lodge annex entrance and paved approach",
    title: "A quiet corner",
    caption: "A quiet corner",
    description: "A separate entrance and paved approach to one of the lodge’s quieter areas.",
  },
  {
    slug: "lodge-kitchen-wide",
    src: "/lodge/lodge-kitchen-wide.jpeg",
    alt: "Wide view of the lodge kitchen and serving counter",
    title: "The shared kitchen",
    caption: "The shared kitchen",
    description: "A wide view across the kitchen, counter, and preparation area available to guests.",
  },
  {
    slug: "lodge-kitchen-island",
    src: "/lodge/lodge-kitchen-island.jpeg",
    alt: "Kitchen island and turquoise accent lighting",
    title: "Gather around the counter",
    caption: "Gather around the counter",
    description: "The kitchen island offers a spot to sit together, prepare a meal, or make a drink before heading out.",
  },
  {
    slug: "lodge-kitchen-ceiling",
    src: "/lodge/lodge-kitchen-ceiling.jpeg",
    alt: "Kitchen interior with pendant lighting",
    title: "Thoughtful details",
    caption: "Thoughtful details",
    description: "Pendant lighting and bright finishes bring a relaxed feel to the lodge’s shared kitchen.",
  },
  {
    slug: "lodge-kitchen-interior",
    src: "/lodge/lodge-kitchen-interior.jpeg",
    alt: "Kitchen and common dining space",
    title: "Spaces to share",
    caption: "Spaces to share",
    description: "A view across the shared interior, kitchen counter, and nearby common space.",
  },
];

export const heroPhotos = lodgePhotos.slice(0, 3);
