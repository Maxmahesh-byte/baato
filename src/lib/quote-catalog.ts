import { categories, vehicleBySlug, vehicleName, type Part } from "./catalog.ts";

/**
 * Initial quote-only catalog for the live store.
 * Listings describe the part and the vehicle in general terms.
 * No OEM numbers, sizes, or year-specific fitment are stated here.
 * Sample/demo catalog rows stay in catalog.ts and remain hidden in live mode.
 */

type Kind =
  | "chain"
  | "belt"
  | "front-pads"
  | "rear-shoes"
  | "oil-filter"
  | "air-filter"
  | "cabin-filter"
  | "fuel-filter"
  | "spark-plug"
  | "clutch"
  | "battery"
  | "wipers"
  | "shock";

type VehiclePlan = {
  slug: string;
  kinds: Kind[];
};

const IMAGE: Record<string, string> = {
  chains: "/media/cat-chains.svg",
  brakes: "/media/cat-brakes.svg",
  filters: "/media/cat-filters.svg",
  electrical: "/media/cat-electrical.svg",
  engine: "/media/cat-engine.svg",
  suspension: "/media/cat-suspension.svg",
  body: "/media/cat-body.svg",
};

const BIKE_CHAIN: Kind[] = [
  "chain",
  "front-pads",
  "rear-shoes",
  "oil-filter",
  "air-filter",
  "spark-plug",
  "clutch",
  "battery",
];

const BIKE_DRUM: Kind[] = [
  "chain",
  "rear-shoes",
  "oil-filter",
  "air-filter",
  "spark-plug",
  "clutch",
  "battery",
];

const SCOOTER: Kind[] = ["belt", "rear-shoes", "air-filter", "spark-plug", "battery"];

const CAR: Kind[] = [
  "oil-filter",
  "air-filter",
  "cabin-filter",
  "front-pads",
  "spark-plug",
  "wipers",
  "battery",
];

const DIESEL: Kind[] = [
  "oil-filter",
  "air-filter",
  "cabin-filter",
  "fuel-filter",
  "front-pads",
  "wipers",
  "battery",
];

const EV_CAR: Kind[] = ["cabin-filter", "front-pads", "wipers", "battery"];

const EV_SCOOTER: Kind[] = ["front-pads", "rear-shoes", "battery"];

const PLANS: VehiclePlan[] = [
  { slug: "bajaj-pulsar-150", kinds: BIKE_CHAIN },
  { slug: "bajaj-pulsar-ns200", kinds: BIKE_CHAIN },
  { slug: "bajaj-pulsar-220f", kinds: BIKE_CHAIN },
  { slug: "honda-shine", kinds: BIKE_DRUM },
  { slug: "honda-xr150l", kinds: BIKE_CHAIN },
  { slug: "honda-cb-hornet-160r", kinds: BIKE_CHAIN },
  { slug: "yamaha-fz", kinds: BIKE_CHAIN },
  { slug: "yamaha-mt-15", kinds: BIKE_CHAIN },
  { slug: "tvs-apache-rtr-160", kinds: BIKE_CHAIN },
  { slug: "tvs-apache-rtr-200", kinds: BIKE_CHAIN },
  { slug: "hero-splendor", kinds: BIKE_DRUM },
  { slug: "hero-xpulse-200", kinds: BIKE_CHAIN },
  { slug: "suzuki-gixxer", kinds: BIKE_CHAIN },
  { slug: "royal-enfield-classic-350", kinds: BIKE_CHAIN },
  { slug: "ktm-duke-200", kinds: BIKE_CHAIN },
  { slug: "tvs-ntorq-125", kinds: SCOOTER },
  { slug: "yamaha-rayzr", kinds: SCOOTER },
  { slug: "honda-dio", kinds: SCOOTER },
  { slug: "suzuki-access-125", kinds: SCOOTER },
  { slug: "yamaha-fascino-125", kinds: SCOOTER },
  { slug: "tvs-jupiter", kinds: SCOOTER },
  { slug: "suzuki-alto", kinds: CAR },
  { slug: "suzuki-swift", kinds: CAR },
  { slug: "suzuki-wagon-r", kinds: CAR },
  { slug: "suzuki-brezza", kinds: CAR },
  { slug: "hyundai-i10", kinds: CAR },
  { slug: "hyundai-i20", kinds: CAR },
  { slug: "hyundai-creta", kinds: CAR },
  { slug: "tata-nexon", kinds: CAR },
  { slug: "tata-tiago", kinds: CAR },
  { slug: "kia-seltos", kinds: CAR },
  { slug: "mahindra-scorpio", kinds: DIESEL },
  { slug: "mahindra-bolero", kinds: DIESEL },
  { slug: "mahindra-thar", kinds: DIESEL },
  { slug: "toyota-hilux", kinds: DIESEL },
  { slug: "toyota-land-cruiser", kinds: CAR },
  { slug: "suzuki-jimny", kinds: CAR },
  { slug: "byd-atto-3", kinds: EV_CAR },
  { slug: "byd-dolphin", kinds: EV_CAR },
  { slug: "tata-nexon-ev", kinds: EV_CAR },
  { slug: "tata-tiago-ev", kinds: EV_CAR },
  { slug: "mg-zs-ev", kinds: EV_CAR },
  { slug: "hyundai-kona-electric", kinds: EV_CAR },
  { slug: "niu-electric-scooter", kinds: EV_SCOOTER },
  { slug: "yadea-electric-scooter", kinds: EV_SCOOTER },
];

const EXTRA: { slug: string; kind: Kind }[] = [
  { slug: "bajaj-pulsar-150", kind: "shock" },
  { slug: "honda-shine", kind: "shock" },
  { slug: "hero-splendor", kind: "shock" },
  { slug: "yamaha-fz", kind: "shock" },
  { slug: "suzuki-alto", kind: "shock" },
  { slug: "suzuki-swift", kind: "shock" },
  { slug: "hyundai-creta", kind: "shock" },
  { slug: "toyota-hilux", kind: "shock" },
  { slug: "mahindra-scorpio", kind: "clutch" },
  { slug: "suzuki-swift", kind: "clutch" },
  { slug: "hyundai-i10", kind: "clutch" },
  { slug: "tata-nexon", kind: "fuel-filter" },
];

function shortVehicle(slug: string): string {
  return slug.replace(/^(bajaj|honda|yamaha|tvs|hero|suzuki|hyundai|toyota|tata|mahindra|kia|byd|mg|royal-enfield|ktm|niu|yadea)-/, "");
}

function skuFor(vehicle: string, kind: Kind): string {
  const raw = `NAW-${kind}-${shortVehicle(vehicle)}`.toUpperCase().replace(/[^A-Z0-9-]/g, "");
  return raw.slice(0, 40);
}

function slugFor(vehicle: string, kind: Kind): string {
  return `${vehicle}-${kind}-quote`;
}

function categoryFor(kind: Kind): string {
  if (kind === "chain" || kind === "belt") return "chains";
  if (kind === "front-pads" || kind === "rear-shoes") return "brakes";
  if (kind === "oil-filter" || kind === "air-filter" || kind === "cabin-filter" || kind === "fuel-filter") {
    return "filters";
  }
  if (kind === "battery") return "electrical";
  if (kind === "spark-plug" || kind === "clutch") return "engine";
  if (kind === "shock") return "suspension";
  return "body";
}

function partName(vehicle: string, kind: Kind): string {
  const name = vehicleName(vehicle);
  switch (kind) {
    case "chain":
      return `${name} chain and sprocket kit`;
    case "belt":
      return `${name} CVT drive belt`;
    case "front-pads":
      return `${name} front brake pads`;
    case "rear-shoes":
      return `${name} rear brake shoes`;
    case "oil-filter":
      return `${name} oil filter`;
    case "air-filter":
      return `${name} air filter`;
    case "cabin-filter":
      return `${name} cabin filter`;
    case "fuel-filter":
      return `${name} fuel filter`;
    case "spark-plug":
      return `${name} spark plug`;
    case "clutch":
      return `${name} clutch plate set`;
    case "battery":
      return `${name} 12V battery`;
    case "wipers":
      return `${name} wiper blades`;
    case "shock":
      return `${name} shock absorber`;
  }
}

function leadFor(vehicle: string, kind: Kind): string {
  const name = vehicleName(vehicle);
  switch (kind) {
    case "chain":
      return `Chain and sprocket kit listed for the ${name}. Price is available on request.`;
    case "belt":
      return `CVT drive belt listed for the ${name}. Price is available on request.`;
    case "front-pads":
      return `Front brake pads listed for the ${name}. Price is available on request.`;
    case "rear-shoes":
      return `Rear brake shoes listed for the ${name}. Price is available on request.`;
    case "oil-filter":
      return `Oil filter listed for the ${name}. Price is available on request.`;
    case "air-filter":
      return `Air filter listed for the ${name}. Price is available on request.`;
    case "cabin-filter":
      return `Cabin filter listed for the ${name}. Price is available on request.`;
    case "fuel-filter":
      return `Fuel filter listed for the ${name}. Price is available on request.`;
    case "spark-plug":
      return `Spark plug listed for the ${name}. Price is available on request.`;
    case "clutch":
      return `Clutch plate set listed for the ${name}. Price is available on request.`;
    case "battery":
      return `12V battery listed for the ${name}. Price is available on request.`;
    case "wipers":
      return `Wiper blades listed for the ${name}. Price is available on request.`;
    case "shock":
      return `Shock absorber listed for the ${name}. Price is available on request.`;
  }
}

function bodyFor(vehicle: string, kind: Kind): string {
  const name = vehicleName(vehicle);
  const ev = Boolean(vehicleBySlug(vehicle)?.ev);
  const common =
    `This is an aftermarket listing for the ${name}. It is not sold as a genuine manufacturer part. ` +
    `The price is available on request. Ask on WhatsApp or send a quote with the model year and a photo of the old part if you want the size checked.`;
  switch (kind) {
    case "chain":
      return `A chain kit for the ${name} is the chain and the sprockets for that bike. Pitch and tooth count can differ between models that look similar, so match the old chain before you order. ${common}`;
    case "belt":
      return `The ${name} uses a CVT belt, not a motorcycle chain. Belt length differs between scooter models. ${common}`;
    case "front-pads":
      return `Front pads for the ${name} are listed as the pad set for that model. Pad shape can change after a caliper repair. ${common}`;
    case "rear-shoes":
      return `Rear shoes for the ${name} are listed as a pair for the drum brake. Disc-brake versions of some models use a pad instead. ${common}`;
    case "oil-filter":
      return `The oil filter for the ${name} is listed by model. Engines that share a badge do not always share a filter. ${common}`;
    case "air-filter":
      return `The air filter for the ${name} is the service element for the stock airbox. ${common}`;
    case "cabin-filter":
      return `The cabin filter for the ${name} is the pollen filter behind the glove box or under the scuttle, depending on the car. ${common}`;
    case "fuel-filter":
      return `The fuel filter for the ${name} is listed for that model. Petrol and diesel versions of some cars use different filters. ${common}`;
    case "spark-plug":
      return `The spark plug listing for the ${name} is for that model. Heat range and reach should match the plug you take out. ${common}`;
    case "clutch":
      return `The clutch plate set for the ${name} is listed for that model. Plate count and diameter should be checked against the old pack. ${common}`;
    case "battery":
      return ev
        ? `This is the 12V auxiliary battery listing for the ${name}. It is not the traction battery. ${common}`
        : `The 12V battery listing for the ${name} is for that model. Case size and terminal side should match the old battery. ${common}`;
    case "wipers":
      return `Wiper blades for the ${name} are listed for that car. Driver and passenger blades can be different lengths. ${common}`;
    case "shock":
      return `The shock absorber listing for the ${name} is for that model. Front and rear shocks are different parts. ${common}`;
  }
}

function toPart(vehicle: string, kind: Kind): Part {
  const category = categoryFor(kind);
  if (!vehicleBySlug(vehicle)) {
    throw new Error(`Quote catalog vehicle is missing: ${vehicle}`);
  }
  if (!categories.some((item) => item.slug === category)) {
    throw new Error(`Quote catalog category is missing: ${category}`);
  }
  const descriptionLead = leadFor(vehicle, kind);
  return {
    slug: slugFor(vehicle, kind),
    sku: skuFor(vehicle, kind),
    name: partName(vehicle, kind),
    category,
    vehicles: [vehicle],
    price: 0,
    stock: 0,
    quality: "Road Spec",
    image: IMAGE[category] ?? "/media/chain.jpg",
    lead: descriptionLead,
    body: bodyFor(vehicle, kind),
    specs: [
      { label: "Vehicle", value: vehicleName(vehicle) },
      { label: "Price", value: "Available on request" },
    ],
    eta: "Price is available on request.",
    quoteOnly: true,
  };
}

function buildCatalog(): Part[] {
  const rows: Part[] = [];
  const seenSlug = new Set<string>();
  const seenSku = new Set<string>();
  const add = (vehicle: string, kind: Kind) => {
    const part = toPart(vehicle, kind);
    if (seenSlug.has(part.slug) || seenSku.has(part.sku.toLowerCase())) return;
    seenSlug.add(part.slug);
    seenSku.add(part.sku.toLowerCase());
    rows.push(part);
  };
  for (const plan of PLANS) {
    for (const kind of plan.kinds) add(plan.slug, kind);
  }
  for (const extra of EXTRA) add(extra.slug, extra.kind);
  return rows;
}

export const quoteCatalog: Part[] = buildCatalog();

const bySlug = new Map(quoteCatalog.map((part) => [part.slug, part]));
const bySku = new Map(quoteCatalog.map((part) => [part.sku.toLowerCase(), part]));

export function quotePartBySlug(slug: string): Part | undefined {
  return bySlug.get(slug);
}

export function quotePartBySku(sku: string): Part | undefined {
  return bySku.get(sku.trim().toLowerCase());
}

export function quoteCatalogCounts(): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const part of quoteCatalog) counts[part.category] = (counts[part.category] ?? 0) + 1;
  return counts;
}
