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
    eta: "Same day",
    promise: "In-stock orders placed before 2pm leave the same day. Later orders leave the next morning.",
    garage: "koteshwor",
  },
  {
    slug: "lalitpur",
    name: "Lalitpur",
    province: "Bagmati",
    hub: "Kathmandu",
    eta: "Same day",
    promise: "Patan and Satdobato are on the same Kathmandu delivery run.",
    garage: "koteshwor",
  },
  {
    slug: "bhaktapur",
    name: "Bhaktapur",
    province: "Bagmati",
    hub: "Kathmandu",
    eta: "Same day",
    promise: "Bhaktapur is on the Kathmandu run. In-stock orders placed before 2pm go out the same day.",
  },
  {
    slug: "bharatpur",
    name: "Bharatpur",
    province: "Bagmati",
    hub: "Hetauda",
    eta: "Next day",
    promise: "Orders leave Kathmandu and reach Bharatpur the next day.",
  },
  {
    slug: "hetauda",
    name: "Hetauda",
    province: "Bagmati",
    hub: "Hetauda",
    eta: "Next day",
    promise: "Orders reach Hetauda the next day.",
  },
  {
    slug: "pokhara",
    name: "Pokhara",
    province: "Gandaki",
    hub: "Pokhara",
    eta: "Next day",
    promise:
      "Orders reach Pokhara the next day. If the part is already at the Pokhara garage, it can be the same day.",
    garage: "pokhara",
  },
  {
    slug: "butwal",
    name: "Butwal",
    province: "Lumbini",
    hub: "Butwal",
    eta: "Next day",
    promise: "Orders reach Butwal the next day. Towns farther west are supplied from Butwal.",
    garage: "butwal",
  },
  {
    slug: "nepalgunj",
    name: "Nepalgunj",
    province: "Lumbini",
    hub: "Butwal",
    eta: "Two days",
    promise: "The part goes to Butwal first, then on to Nepalgunj. Allow two days.",
  },
  {
    slug: "dhangadhi",
    name: "Dhangadhi",
    province: "Sudurpashchim",
    hub: "Butwal",
    eta: "Two days",
    promise: "Orders go through Butwal. Allow two days. If that truck is missed, it waits for the next one.",
  },
  {
    slug: "birgunj",
    name: "Birgunj",
    province: "Madhesh",
    hub: "Birgunj",
    eta: "Next day",
    promise: "Orders reach Birgunj the next day.",
  },
  {
    slug: "janakpur",
    name: "Janakpur",
    province: "Madhesh",
    hub: "Birgunj",
    eta: "Two days",
    promise: "Orders go through Birgunj. Allow two days.",
  },
  {
    slug: "biratnagar",
    name: "Biratnagar",
    province: "Koshi",
    hub: "Biratnagar",
    eta: "Next day",
    promise: "Orders reach Biratnagar the next day.",
  },
  {
    slug: "dharan",
    name: "Dharan",
    province: "Koshi",
    hub: "Biratnagar",
    eta: "Next day",
    promise: "Orders go through Biratnagar and reach Dharan the next day if they leave on time.",
  },
  {
    slug: "itahari",
    name: "Itahari",
    province: "Koshi",
    hub: "Biratnagar",
    eta: "Next day",
    promise: "Orders go through Biratnagar and reach Itahari the next day.",
  },
  {
    slug: "damak",
    name: "Damak",
    province: "Koshi",
    hub: "Biratnagar",
    eta: "Two days",
    promise: "Damak is at the end of the east run. Allow two days.",
  },
  {
    slug: "jumla",
    name: "Jumla",
    province: "Karnali",
    hub: "Nepalgunj",
    eta: "On request",
    promise: "We quote the flight or the road jeep after the part reaches Nepalgunj. We do not promise a fixed day.",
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
