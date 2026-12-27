import { vehicleName, vehicles, type Part } from "./catalog.ts";

/**
 * Local workshop names mapped to the catalog wording.
 * Only terms with a stable meaning in Nepal / north-India workshops are listed.
 * "jhola" is omitted: it is used for more than one suspension part.
 */
export type SearchAlias = {
  official: string;
  terms: string[];
};

export const SEARCH_ALIASES: SearchAlias[] = [
  {
    official: "control arm bush",
    terms: [
      "chimta bush",
      "chimta-bush",
      "chimtabush",
      "control arm bush",
      "control-arm bush",
      "चिम्ता बुश",
      "चिम्ताबुश",
    ],
  },
  {
    official: "control arm",
    terms: ["chimta", "lower chimta", "upper chimta", "चिम्ता"],
  },
  {
    official: "ball joint",
    terms: [
      "chimta goli",
      "lower chimta goli",
      "goli",
      "ball joint",
      "balljoint",
      "चिम्ता गोली",
      "गोली",
      "बल ज्वाइन्ट",
    ],
  },
  {
    official: "shock absorber",
    terms: [
      "shocker",
      "shockar",
      "shock absorber",
      "shockabsorber",
      "shock",
      "शक अवशोषक",
      "शकर",
    ],
  },
  {
    official: "leaf spring",
    terms: ["kaman", "kamani", "leaf spring", "leafspring", "कमान", "कमानी", "पत्ती स्प्रिङ"],
  },
  {
    official: "head gasket",
    terms: [
      "head gaski",
      "head gasket",
      "headgasket",
      "head gaskit",
      "हेड ग्यास्केट",
      "हेड गासकेट",
      "हेड गस्की",
    ],
  },
  {
    official: "clutch plate",
    terms: ["clutch plate", "clutch plates", "clutchplate", "क्लच प्लेट", "क्लच प्लेट्स"],
  },
  {
    official: "brake pad",
    terms: ["brake pad", "brake pads", "disc pad", "disk pad", "ब्रेक प्याड"],
  },
  {
    official: "brake shoe",
    terms: ["brake shoe", "brake shoes", "ब्रेक सु", "ब्रेक शु"],
  },
  {
    official: "oil filter",
    terms: ["oil filter", "mobil filter", "तेल फिल्टर", "आयल फिल्टर"],
  },
  {
    official: "air filter",
    terms: ["air filter", "air cleaner", "एयर फिल्टर"],
  },
  {
    official: "engine oil",
    terms: ["engine oil", "mobil", "mobile oil", "इन्जिन आयल", "मोबिल"],
  },
  {
    official: "spark plug",
    terms: ["spark plug", "sparkplug", "स्पार्क प्लग"],
  },
  {
    official: "chain kit",
    terms: ["chain kit", "chain set", "chain sprocket", "चेन किट", "चेन सेट"],
  },
];

export function normalizeSearchText(value: string): string {
  return value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[_/]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** OEM / SKU compare: ignore spaces, hyphens, and other punctuation. */
export function compactPartNumber(value: string): string {
  return value.normalize("NFKC").toLowerCase().replace(/[^a-z0-9\u0900-\u097f]+/g, "");
}

export function partHaystack(part: Part): string {
  return [
    part.name,
    part.sku,
    part.lead,
    part.body,
    part.quality,
    part.category,
    ...part.specs.flatMap((spec) => [spec.label, spec.value]),
    ...part.vehicles.map((id) => vehicleName(id)),
  ]
    .join(" ")
    .toLowerCase();
}

function aliasHits(query: string): SearchAlias[] {
  const normalized = normalizeSearchText(query);
  const compact = compactPartNumber(query);
  if (!normalized) return [];
  return SEARCH_ALIASES.filter((alias) =>
    alias.terms.some((term) => {
      const n = normalizeSearchText(term);
      const c = compactPartNumber(term);
      return normalized === n || normalized.includes(n) || (c.length >= 3 && compact.includes(c));
    }),
  );
}

export type ExpandedQuery = {
  raw: string;
  normalized: string;
  compact: string;
  terms: string[];
  official: string[];
};

export function expandSearchQuery(query: string): ExpandedQuery {
  const raw = query.trim();
  const normalized = normalizeSearchText(raw);
  const compact = compactPartNumber(raw);
  const aliases = aliasHits(raw);
  const terms = new Set<string>();
  if (normalized) terms.add(normalized);
  for (const alias of aliases) {
    terms.add(normalizeSearchText(alias.official));
    for (const term of alias.terms) terms.add(normalizeSearchText(term));
  }
  return {
    raw,
    normalized,
    compact,
    terms: [...terms].filter(Boolean),
    official: aliases.map((alias) => alias.official),
  };
}

const SEARCH_STOP_WORDS = new Set(["a", "an", "the", "for", "and", "of", "with"]);

type SearchRequirement = { terms: string[] };

function compactMatch(part: Part, compact: string): boolean {
  if (compact.length < 3) return false;
  if (compactPartNumber(part.sku).includes(compact) || compactPartNumber(part.name).includes(compact)) {
    return true;
  }
  return part.specs.some((spec) => compactPartNumber(spec.value).includes(compact));
}

function termMatch(haystack: string, terms: string[]): boolean {
  return terms.some((term) => term.length > 0 && haystack.includes(term));
}

function tokenMatches(part: Part, haystack: string, token: string): boolean {
  if (haystack.includes(token)) return true;
  if (compactMatch(part, compactPartNumber(token))) return true;
  return termMatch(haystack, expandSearchQuery(token).terms);
}

function aliasPhrases(): { phrase: string; terms: string[] }[] {
  const phrases: { phrase: string; terms: string[] }[] = [];
  for (const alias of SEARCH_ALIASES) {
    const terms = [alias.official, ...alias.terms].map(normalizeSearchText).filter(Boolean);
    for (const phrase of terms) phrases.push({ phrase, terms });
  }
  return phrases.sort((a, b) => b.phrase.length - a.phrase.length);
}

const ALIAS_PHRASES = aliasPhrases();

/** Split a query into required vehicle, part, and alias groups. Every group must match. */
export function searchRequirements(query: string): SearchRequirement[] {
  let rest = ` ${normalizeSearchText(query)} `;
  const requirements: SearchRequirement[] = [];
  for (const item of ALIAS_PHRASES) {
    const needle = ` ${item.phrase} `;
    if (!item.phrase || !rest.includes(needle)) continue;
    requirements.push({ terms: item.terms });
    rest = rest.replace(needle, " ");
  }
  for (const token of rest.split(" ").filter((part) => part && !SEARCH_STOP_WORDS.has(part))) {
    requirements.push({ terms: expandSearchQuery(token).terms });
  }
  return requirements;
}

export function partMatchesQuery(part: Part, query: string): boolean {
  const expanded = expandSearchQuery(query);
  if (!expanded.normalized) return true;
  const haystack = partHaystack(part);
  if (compactMatch(part, expanded.compact)) return true;
  const requirements = searchRequirements(query);
  if (!requirements.length) return true;
  return requirements.every((requirement) => termMatch(haystack, requirement.terms) || requirement.terms.some((term) => tokenMatches(part, haystack, term)));
}

export function matchingVehicles(query: string) {
  const expanded = expandSearchQuery(query);
  if (!expanded.normalized) return [];
  return vehicles.filter((vehicle) => {
    const hay = `${vehicle.name} ${vehicle.slug} ${vehicle.kind}`.toLowerCase();
    return expanded.terms.some((term) => hay.includes(term)) || hay.includes(expanded.normalized);
  });
}

export function searchHint(query: string): string | null {
  const official = expandSearchQuery(query).official;
  if (!official.length) return null;
  const unique = [...new Set(official)];
  return unique.join(", ");
}
