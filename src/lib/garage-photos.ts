export type BayPhotoAsset = {
  src: string;
  alt: string;
};

export const HERO_BAY: BayPhotoAsset = {
  src: "/media/hero-bay.jpg",
  alt: "Nepal Auto World service bay with a motorcycle, a white SUV on a lift, and parts shelves",
};

const GARAGE_PHOTOS: Record<string, BayPhotoAsset> = {
  koteshwor: {
    src: "/media/garage-koteshwor.jpg",
    alt: "Technician working on a motorcycle inside Nepal Auto World Garage Koteshwor",
  },
  pokhara: {
    src: "/media/garage-pokhara.jpg",
    alt: "Nepal Auto World Garage Pokhara with scooters, a car on a lift, and parts shelves",
  },
  butwal: {
    src: "/media/garage-butwal.jpg",
    alt: "Nepal Auto World Garage Butwal with a car on a lift and a motorcycle in the open bay",
  },
};

export function garagePhoto(slug: string): BayPhotoAsset {
  return GARAGE_PHOTOS[slug] ?? HERO_BAY;
}
