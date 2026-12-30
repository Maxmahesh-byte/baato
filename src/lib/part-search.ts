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

const PREPARED_ALIASES = SEARCH_ALIASES.map((alias) => ({
  alias,
  terms: alias.terms.map((term) => ({
    normalized: normalizeSearchText(term),
    compact: compactPartNumber(term),
  })),
}));

function aliasHits(query: string): SearchAlias[] {
  const normalized = normalizeSearchText(query);
  const compact = compactPartNumber(query);
  if (!normalized) return [];
  return PREPARED_ALIASES.filter((entry) =>
    entry.terms.some(
      (term) =>
        normalized === term.normalized ||
        normalized.includes(term.normalized) ||
        (term.compact.length >= 3 && compact.includes(term.compact)),
    ),
  ).map((entry) => entry.alias);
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

type PreparedPart = {
  haystack: string;
  compactSku: string;
  compactName: string;
  compactSpecs: string[];
};

const preparedParts = new WeakMap<Part, PreparedPart>();

function preparedPart(part: Part): PreparedPart {
  const cached = preparedParts.get(part);
  if (cached) return cached;
  const prepared = {
    haystack: partHaystack(part),
    compactSku: compactPartNumber(part.sku),
    compactName: compactPartNumber(part.name),
    compactSpecs: part.specs.map((spec) => compactPartNumber(spec.value)),
  };
  preparedParts.set(part, prepared);
  return prepared;
}

function compactMatch(part: Part, compact: string): boolean {
  if (compact.length < 3) return false;
  const prepared = preparedPart(part);
  if (prepared.compactSku.includes(compact) || prepared.compactName.includes(compact)) {
    return true;
  }
  return prepared.compactSpecs.some((spec) => spec.includes(compact));
}

function termMatch(haystack: string, terms: string[]): boolean {
  return terms.some((term) => term.length > 0 && haystack.includes(term));
}

const preparedTokens = new Map<string, string>();

function preparedToken(token: string): string {
  const cached = preparedTokens.get(token);
  if (cached) return cached;
  const compact = compactPartNumber(token);
  preparedTokens.set(token, compact);
  return compact;
}

function requirementMatches(part: Part, haystack: string, terms: string[]): boolean {
  if (termMatch(haystack, terms)) return true;
  for (const term of terms) {
    if (compactMatch(part, preparedToken(term))) return true;
  }
  return false;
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

type PreparedQuery = {
  expanded: ExpandedQuery;
  requirements: SearchRequirement[];
};

const preparedQueries = new Map<string, PreparedQuery>();

function preparedQuery(query: string): PreparedQuery {
  const cached = preparedQueries.get(query);
  if (cached) return cached;
  const prepared = { expanded: expandSearchQuery(query), requirements: searchRequirements(query) };
  if (preparedQueries.size > 200) preparedQueries.clear();
  preparedQueries.set(query, prepared);
  return prepared;
}

export function partMatchesQuery(part: Part, query: string): boolean {
  const { expanded, requirements } = preparedQuery(query);
  if (!expanded.normalized) return true;
  const haystack = preparedPart(part).haystack;
  if (compactMatch(part, expanded.compact)) return true;
  if (!requirements.length) return true;
  return requirements.every((requirement) => requirementMatches(part, haystack, requirement.terms));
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
