import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Town = {
  slug: string;
  name: string;
  province: string;
  hub: string;
  /** Kept for internal reference. Not shown: the site does not promise a delivery time. */
  eta: string;
  promise: string;
  /** Seeded bay slug, when this town has a Nepal Auto World Garage. */
  garage?: string;
};

export const towns: Town[] = [
  {
    slug: "kathmandu",
    name: "Kathmandu",
    province: "Bagmati",
    hub: "Kathmandu",
    eta: "We confirm the delivery time by phone when you order.",
    promise: "We confirm the delivery time by phone when you order.",
    garage: "koteshwor",
  },
  {
    slug: "lalitpur",
    name: "Lalitpur",
    province: "Bagmati",
    hub: "Kathmandu",
    eta: "We confirm the delivery time by phone when you order.",
    promise: "We confirm the delivery time by phone when you order.",
    garage: "koteshwor",
  },
  {
    slug: "bhaktapur",
    name: "Bhaktapur",
    province: "Bagmati",
    hub: "Kathmandu",
    eta: "We confirm the delivery time by phone when you order.",
    promise: "We confirm the delivery time by phone when you order.",
  },
  {
    slug: "bharatpur",
    name: "Bharatpur",
    province: "Bagmati",
    hub: "Hetauda",
    eta: "We confirm the delivery time by phone when you order.",
    promise: "We confirm the delivery time by phone when you order.",
  },
  {
    slug: "hetauda",
    name: "Hetauda",
    province: "Bagmati",
    hub: "Hetauda",
    eta: "We confirm the delivery time by phone when you order.",
    promise: "We confirm the delivery time by phone when you order.",
  },
  {
    slug: "pokhara",
    name: "Pokhara",
    province: "Gandaki",
    hub: "Pokhara",
    eta: "We confirm the delivery time by phone when you order.",
    promise: "We confirm the delivery time by phone when you order.",
    garage: "pokhara",
  },
  {
    slug: "butwal",
    name: "Butwal",
    province: "Lumbini",
    hub: "Butwal",
    eta: "We confirm the delivery time by phone when you order.",
    promise: "We confirm the delivery time by phone when you order.",
    garage: "butwal",
  },
  {
    slug: "nepalgunj",
    name: "Nepalgunj",
    province: "Lumbini",
    hub: "Butwal",
    eta: "We confirm the delivery time by phone when you order.",
    promise: "We confirm the delivery time by phone when you order.",
  },
  {
    slug: "dhangadhi",
    name: "Dhangadhi",
    province: "Sudurpashchim",
    hub: "Butwal",
    eta: "We confirm the delivery time by phone when you order.",
    promise: "We confirm the delivery time by phone when you order.",
  },
  {
    slug: "birgunj",
    name: "Birgunj",
    province: "Madhesh",
    hub: "Birgunj",
    eta: "We confirm the delivery time by phone when you order.",
    promise: "We confirm the delivery time by phone when you order.",
  },
  {
    slug: "janakpur",
    name: "Janakpur",
    province: "Madhesh",
    hub: "Birgunj",
    eta: "We confirm the delivery time by phone when you order.",
    promise: "We confirm the delivery time by phone when you order.",
  },
  {
    slug: "biratnagar",
    name: "Biratnagar",
    province: "Koshi",
    hub: "Biratnagar",
    eta: "We confirm the delivery time by phone when you order.",
    promise: "We confirm the delivery time by phone when you order.",
  },
  {
    slug: "dharan",
    name: "Dharan",
    province: "Koshi",
    hub: "Biratnagar",
    eta: "We confirm the delivery time by phone when you order.",
    promise: "We confirm the delivery time by phone when you order.",
  },
  {
    slug: "itahari",
    name: "Itahari",
    province: "Koshi",
    hub: "Biratnagar",
    eta: "We confirm the delivery time by phone when you order.",
    promise: "We confirm the delivery time by phone when you order.",
  },
  {
    slug: "damak",
    name: "Damak",
    province: "Koshi",
    hub: "Biratnagar",
    eta: "We confirm the delivery time by phone when you order.",
    promise: "We confirm the delivery time by phone when you order.",
  },
  {
    slug: "jumla",
    name: "Jumla",
    province: "Karnali",
    hub: "Nepalgunj",
    eta: "We confirm the delivery time by phone when you order.",
    promise: "We confirm the delivery time by phone when you order.",
  },
];

export function townBySlug(slug: string) {
  return towns.find((town) => town.slug === slug);
}

type PlaceState = {
  slug: string;
  setSlug: (slug: string) => void;
};

export const usePlace = create<PlaceState>()(
  persist(
    (set) => ({
      slug: "kathmandu",
      setSlug: (slug) => set({ slug }),
    }),
    { name: "naw-place" },
  ),
);
