import { writeFileSync } from "node:fs";
import { indexablePaths, robotsTxt, sitemapXml } from "../src/lib/seo.ts";
import { siteOrigin } from "../src/lib/site.ts";

const origin = siteOrigin();
const root = new URL("../public/", import.meta.url);
writeFileSync(new URL("sitemap.xml", root), sitemapXml(indexablePaths(), origin));
writeFileSync(new URL("robots.txt", root), robotsTxt(origin));
console.log(`[seo] wrote sitemap and robots for ${origin}`);
