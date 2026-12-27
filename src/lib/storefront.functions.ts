import { createServerFn } from "@tanstack/react-start";
import type { Part } from "./catalog";

export const getStorefrontCatalog = createServerFn({ method: "GET" }).handler(async (): Promise<Part[]> => {
  const { listStorefrontParts } = await import("./storefront.server");
  return listStorefrontParts();
});

export const getStorefrontPart = createServerFn({ method: "GET" })
  .validator((slug: string) => slug)
  .handler(async ({ data }): Promise<Part | null> => {
    const { storefrontPart } = await import("./storefront.server");
    return storefrontPart(typeof data === "string" ? data : "");
  });
