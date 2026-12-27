import { categoryBySlug, isQuoteOnly, vehicleBySlug, vehicleName, type Part } from "./catalog.ts";
import { listingImage } from "./part-image.ts";

export type PartKind =
  | "chain"
  | "belt"
  | "pads"
  | "shoes"
  | "oil-filter"
  | "air-filter"
  | "cabin-filter"
  | "fuel-filter"
  | "spark-plug"
  | "clutch"
  | "battery"
  | "wipers"
  | "shock"
  | "general";

export type PartFaq = { q: string; a: string };

export type PartContent = {
  kind: PartKind;
  searchName: string;
  title: string;
  description: string;
  image: string;
  sections: { heading: string; body: string }[];
  localTerms: string[];
  faqs: PartFaq[];
  guideSlug: string;
  shopNote: string;
};

const KIND_COPY: Record<
  PartKind,
  {
    searchName: string;
    does: string[];
    check: string[];
    terms: string[];
    faqs: { q: string; a: string }[];
    guideSlug: string;
  }
> = {
  chain: {
    searchName: "chain kit",
    does: [
      "A chain kit is the chain and the sprockets that turn the rear wheel.",
      "The drive kit is the chain and both sprockets.",
    ],
    check: [
      "Count the teeth on the old sprockets and read the pitch stamped on the chain before you ask for a price.",
      "A kit from a similar-looking model can have a different pitch or tooth count. Match the parts you take off.",
    ],
    terms: ["chain kit", "chain set", "चेन किट", "चेन सेट"],
    faqs: [
      {
        q: "Should the chain and sprockets be changed together?",
        a: "Yes. A new chain on worn sprocket teeth wears quickly. This listing is the kit, not the chain alone.",
      },
      {
        q: "Is this sold as a genuine manufacturer kit?",
        a: "No. Nepal Auto World lists aftermarket parts. Ask with a photo of the old chain if you want the size checked.",
      },
    ],
    guideSlug: "bike-chain-and-brakes",
  },
  belt: {
    searchName: "CVT belt",
    does: [
      "A scooter CVT belt carries drive from the engine to the rear wheel. These scooters do not use a motorcycle chain.",
      "The drive belt is the wear part inside the scooter CVT case.",
    ],
    check: [
      "Belt length differs between scooter models. Read the code on the old belt if it is still readable.",
      "Do not fit a belt from a different scooter just because the engine size looks similar.",
    ],
    terms: ["CVT belt", "drive belt", "बेल्ट"],
    faqs: [
      {
        q: "Does this scooter use a chain kit?",
        a: "No. This listing is the CVT belt. Chain kits are for motorcycles.",
      },
    ],
    guideSlug: "ask-with-a-photo",
  },
  pads: {
    searchName: "brake pads",
    does: [
      "Brake pads press on the disc to slow the wheel.",
      "This is a disc pad set, not a drum shoe.",
    ],
    check: [
      "Front and rear pads are often different shapes. Say which axle you need.",
      "If the caliper was changed in a repair, compare the old pad with a photo before you order.",
    ],
    terms: ["brake pad", "disc pad", "ब्रेक प्याड"],
    faqs: [
      {
        q: "Are car pads sold for one wheel?",
        a: "Car front pads are listed as the axle set. Bike pads are listed for the model on this page.",
      },
    ],
    guideSlug: "car-service-kit",
  },
  shoes: {
    searchName: "brake shoes",
    does: [
      "Brake shoes press inside a drum to slow the wheel.",
      "Drum shoes are listed as a pair for that brake.",
    ],
    check: [
      "Some years of the same model use a rear disc instead of a drum. Check the wheel before you ask.",
      "Shoes are listed as a pair. A single shoe from another model may not match the arc.",
    ],
    terms: ["brake shoe", "brake shoes", "ब्रेक सु"],
    faqs: [
      {
        q: "Can I use a disc pad on a drum brake?",
        a: "No. Drum brakes use shoes. Disc brakes use pads.",
      },
    ],
    guideSlug: "bike-chain-and-brakes",
  },
  "oil-filter": {
    searchName: "oil filter",
    does: [
      "The oil filter cleans engine oil as it circulates.",
      "The oil filter is changed with the engine oil on most services.",
    ],
    check: [
      "Engines that share a model name do not always share a filter. Check the engine, not only the badge.",
      "Match the thread and the height of the old filter if you still have it.",
    ],
    terms: ["oil filter", "mobil filter", "आयल फिल्टर", "तेल फिल्टर"],
    faqs: [
      {
        q: "Should the oil filter be changed with the engine oil?",
        a: "Workshops usually change the filter when they change the oil. Ask if you only need the filter.",
      },
    ],
    guideSlug: "car-service-kit",
  },
  "air-filter": {
    searchName: "air filter",
    does: [
      "The air filter keeps dust out of the engine intake.",
      "The air filter is the element that sits in the stock airbox.",
    ],
    check: [
      "This is the stock airbox element, not a cone filter.",
      "A torn seal or a filter from another model can let dust past the element.",
    ],
    terms: ["air filter", "air cleaner", "एयर फिल्टर"],
    faqs: [
      {
        q: "Can I wash and reuse this filter?",
        a: "Follow the type of element in the listing. If you are unsure, send a photo of the old filter.",
      },
    ],
    guideSlug: "car-service-kit",
  },
  "cabin-filter": {
    searchName: "cabin filter",
    does: [
      "The cabin filter cleans air coming into the passenger compartment.",
      "The cabin filter is the pollen filter for the passenger compartment.",
    ],
    check: [
      "The filter sits behind the glove box or under the scuttle, depending on the car.",
      "A petrol or diesel version of a related model may use a different cabin filter.",
    ],
    terms: ["cabin filter", "pollen filter", "एसी फिल्टर"],
    faqs: [
      {
        q: "Is a cabin filter the same as an engine air filter?",
        a: "No. The cabin filter is for the passenger compartment. The engine air filter is a separate part.",
      },
    ],
    guideSlug: "car-service-kit",
  },
  "fuel-filter": {
    searchName: "fuel filter",
    does: [
      "The fuel filter catches dirt before fuel reaches the engine.",
      "The fuel filter sits in the fuel line or housing, depending on the engine.",
    ],
    check: [
      "Petrol and diesel versions of some models use different fuel filters.",
      "Note whether the old filter is inline or in a housing before you ask for a price.",
    ],
    terms: ["fuel filter", "फ्युल फिल्टर"],
    faqs: [
      {
        q: "Is this the same as the oil filter?",
        a: "No. The fuel filter and the oil filter are different parts.",
      },
    ],
    guideSlug: "car-service-kit",
  },
  "spark-plug": {
    searchName: "spark plug",
    does: [
      "The spark plug ignites the air and fuel mix in a petrol engine.",
      "A petrol engine uses a spark plug to ignite the mixture.",
    ],
    check: [
      "Heat range and thread reach should match the plug you take out.",
      "Electric cars and hub-motor scooters do not use a spark plug.",
    ],
    terms: ["spark plug", "स्पार्क प्लग"],
    faqs: [
      {
        q: "Can I use a plug from another bike with the same engine size?",
        a: "Not without checking reach and heat range. Match the old plug or send a photo.",
      },
    ],
    guideSlug: "ask-with-a-photo",
  },
  clutch: {
    searchName: "clutch plate set",
    does: [
      "Clutch plates connect engine power to the gearbox when you release the lever or pedal.",
      "Clutch plates are listed as a set for that gearbox.",
    ],
    check: [
      "Plate count and diameter should match the old pack.",
      "Electric cars do not use a clutch.",
    ],
    terms: ["clutch plate", "clutch plates", "क्लच प्लेट"],
    faqs: [
      {
        q: "Are clutch plates sold one at a time?",
        a: "This page is the clutch plate set. Ask if you only need part of the pack.",
      },
    ],
    guideSlug: "bike-chain-and-brakes",
  },
  battery: {
    searchName: "12V battery",
    does: [
      "The 12V battery starts the vehicle and runs the lights and horn.",
      "The 12V battery is the starting and lighting battery.",
    ],
    check: [
      "Case size and which side the terminals face should match the old battery.",
      "On an electric car or scooter, this is the 12V battery, not the traction battery.",
    ],
    terms: ["battery", "12V battery", "ब्याट्री"],
    faqs: [
      {
        q: "Do you sell EV traction batteries?",
        a: "No. This listing is the 12V battery. Traction battery work stays with the vehicle dealer.",
      },
    ],
    guideSlug: "ev-routine-parts",
  },
  wipers: {
    searchName: "wiper blades",
    does: [
      "Wiper blades clear rain from the windscreen.",
      "Wiper blades are the rubber strips that clear the windscreen.",
    ],
    check: [
      "Driver and passenger blades can be different lengths. Measure the old blades.",
      "Check the arm fitting if the car has had a windscreen repair.",
    ],
    terms: ["wiper", "wiper blade", "वाइपर"],
    faqs: [
      {
        q: "Are both blades the same length?",
        a: "Often not. Measure each old blade before you ask for a price.",
      },
    ],
    guideSlug: "car-service-kit",
  },
  shock: {
    searchName: "shock absorber",
    does: [
      "A shock absorber damps suspension movement over bumps.",
      "The shock absorber, often called a shocker, controls bounce after a bump.",
    ],
    check: [
      "Front and rear shocks are different parts. Say which one you need.",
      "Workshops often call this a shocker. Send a photo if the vehicle has a different shock fitted.",
    ],
    terms: ["shock absorber", "shocker", "शकर", "शक अवशोषक"],
    faqs: [
      {
        q: "Is a shocker the same as a shock absorber?",
        a: "Yes. Shocker is the workshop name for a shock absorber.",
      },
    ],
    guideSlug: "ask-with-a-photo",
  },
  general: {
    searchName: "part",
    does: ["This is an aftermarket part listed for the vehicle on this page."],
    check: ["Compare the old part, the model, and the year before you ask for a price."],
    terms: [],
    faqs: [
      {
        q: "How do I ask for a price?",
        a: "Use WhatsApp or the quote form with the vehicle and a photo of the old part.",
      },
    ],
    guideSlug: "ask-with-a-photo",
  },
};

function pick<T>(slug: string, options: T[]): T {
  let hash = 0;
  for (let i = 0; i < slug.length; i += 1) hash = (hash + slug.charCodeAt(i) * (i + 1)) % 997;
  return options[hash % options.length] ?? options[0];
}

export function partKind(part: Pick<Part, "name" | "category">): PartKind {
  const name = part.name.toLowerCase();
  if (name.includes("chain")) return "chain";
  if (name.includes("belt") || name.includes("cvt")) return "belt";
  if (name.includes("shoe")) return "shoes";
  if (name.includes("pad")) return "pads";
  if (name.includes("cabin")) return "cabin-filter";
  if (name.includes("fuel filter")) return "fuel-filter";
  if (name.includes("oil filter")) return "oil-filter";
  if (name.includes("air filter")) return "air-filter";
  if (name.includes("spark")) return "spark-plug";
  if (name.includes("clutch")) return "clutch";
  if (name.includes("battery")) return "battery";
  if (name.includes("wiper")) return "wipers";
  if (name.includes("shock")) return "shock";
  if (part.category === "chains") return "chain";
  if (part.category === "filters") return "oil-filter";
  return "general";
}

function vehicleLabel(part: Part): string {
  return part.vehicles.map((id) => vehicleName(id)).join(", ") || "the listed vehicle";
}

export function partSearchName(part: Part): string {
  const kind = partKind(part);
  const vehicle = vehicleLabel(part);
  if (kind === "general") return `${part.name} in Nepal`;
  return `${vehicle} ${KIND_COPY[kind].searchName}`;
}

export function enrichPart(part: Part): PartContent {
  const kind = partKind(part);
  const copy = KIND_COPY[kind];
  const vehicle = vehicleLabel(part);
  const searchName = partSearchName(part);
  const quoteOnly = isQuoteOnly(part);
  const priceBit = quoteOnly ? "Price on request." : `NPR ${part.price}.`;
  const title = quoteOnly
    ? `${searchName} in Nepal | Nepal Auto World`
    : `${searchName} in Nepal — NPR ${part.price} | Nepal Auto World`;
  const description = quoteOnly
    ? `${searchName} from Nepal Auto World. Aftermarket part for ${vehicle}. Send the model year or a photo of the old part if you want the size checked.`
    : `${searchName} from Nepal Auto World. Aftermarket part for ${vehicle}. ${priceBit} Cash on delivery.`;
  const ev = part.vehicles.some((id) => vehicleBySlug(id)?.ev);
  const sections = [
    {
      heading: "What this part does",
      body: `${pick(part.slug, copy.does)} This page is the ${copy.searchName} for ${vehicle}.`,
    },
    {
      heading: "What to check",
      body: pick(`${part.slug}-check`, copy.check),
    },
    {
      heading: "How this listing is sold",
      body: quoteOnly
        ? `Nepal Auto World sells this as an aftermarket part for ${vehicle}, not as a genuine manufacturer part. Ask on WhatsApp or send a quote when you want the current price. Cash on delivery applies after you place an order.`
        : `Nepal Auto World sells this as an aftermarket part for ${vehicle}, not as a genuine manufacturer part. The listed price is NPR ${part.price}. Payment is cash on delivery.`,
    },
  ];
  if (ev && (kind === "battery" || kind === "pads" || kind === "cabin-filter" || kind === "wipers")) {
    sections.push({
      heading: "Electric vehicle note",
      body: `${vehicle} does not use engine oil, an oil filter, or a clutch. This listing is only the ${copy.searchName}.`,
    });
  }
  const rawNote = part.body && part.body !== part.lead ? part.body : "";
  const shopNote = rawNote
    .replace(/\s*The price is available on request\./gi, "")
    .replace(/\s*Price is available on request\./gi, "")
    .trim();
  return {
    kind,
    searchName,
    title,
    description,
    image: listingImage(part),
    sections,
    localTerms: copy.terms,
    faqs: copy.faqs.map((faq) => ({
      q: faq.q,
      a: faq.a,
    })),
    guideSlug: ev && kind !== "chain" && kind !== "clutch" ? "ev-routine-parts" : copy.guideSlug,
    shopNote,
  };
}

export function categoryPath(part: Part): string {
  return categoryBySlug(part.category) ? `/category/${part.category}` : "/parts";
}
