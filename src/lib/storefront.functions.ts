import { createServerFn } from "@tanstack/react-start";
import type { Part } from "./catalog";
import type { CatalogPageResult, CatalogSearch } from "./catalog-query";

export const getStorefrontPart = createServerFn({ method: "GET" })
  .validator((slug: string) => slug)
  .handler(async ({ data }): Promise<Part | null> => {
    const { storefrontPart } = await import("./storefront.server");
    return storefrontPart(typeof data === "string" ? data : "");
  });

export const getStorefrontCatalogPage = createServerFn({ method: "GET" })
  .validator((search: CatalogSearch) => search ?? {})
  .handler(async ({ data }): Promise<CatalogPageResult> => {
    const { storefrontCatalogPage } = await import("./storefront.server");
    return storefrontCatalogPage(data ?? {});
  });

export const getStorefrontFeatured = createServerFn({ method: "GET" }).handler(async (): Promise<Part[]> => {
  const { storefrontFeatured } = await import("./storefront.server");
  return storefrontFeatured();
});

export const getStorefrontCategoryPage = createServerFn({ method: "GET" })
  .validator((input: { category: string; page?: string }) => input)
  .handler(async ({ data }) => {
    const { storefrontCategoryPage } = await import("./storefront.server");
    return storefrontCategoryPage(data.category, data.page);
  });

export const getStorefrontVehiclePage = createServerFn({ method: "GET" })
  .validator((input: { vehicle: string; page?: string }) => input)
  .handler(async ({ data }) => {
    const { storefrontVehiclePage } = await import("./storefront.server");
    return storefrontVehiclePage(data.vehicle, data.page);
  });

export const getStorefrontTypePage = createServerFn({ method: "GET" })
  .validator((input: { slug: string; page?: string }) => input)
  .handler(async ({ data }) => {
    const { partTypeBySlug } = await import("./part-types");
    const { storefrontTypePage } = await import("./storefront.server");
    const type = partTypeBySlug(data.slug);
    if (!type) return null;
    return storefrontTypePage(type.match, data.page);
  });

export const getStorefrontRelated = createServerFn({ method: "GET" })
  .validator((slug: string) => slug)
  .handler(async ({ data }) => {
    const { storefrontPart, storefrontRelated } = await import("./storefront.server");
    const part = await storefrontPart(typeof data === "string" ? data : "");
    if (!part) return { items: [] as Part[], siblings: [] as Part[] };
    return storefrontRelated(part);
  });

export const getStorefrontPartsBySlugs = createServerFn({ method: "GET" })
  .validator((slugs: string[]) => (Array.isArray(slugs) ? slugs.filter((slug) => typeof slug === "string") : []))
  .handler(async ({ data }): Promise<Part[]> => {
    const { storefrontPartsBySlugs } = await import("./storefront.server");
    return storefrontPartsBySlugs(data);
  });

export const getStorefrontIndexableTypes = createServerFn({ method: "GET" }).handler(async () => {
  const { storefrontIndexableTypes } = await import("./storefront.server");
  return storefrontIndexableTypes();
});
