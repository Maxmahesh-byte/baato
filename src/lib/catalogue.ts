import { createServerFn } from "@tanstack/react-start";
import type { Part } from "@/lib/catalog";

export const listCatalogue = createServerFn({ method: "GET" }).handler(async (): Promise<Part[]> => {
  const { listParts } = await import("./catalogue.server");
  return listParts();
});

export const replaceCatalogue = createServerFn({ method: "POST" })
  .inputValidator((csv: string) => csv)
  .handler(async ({ data }): Promise<{ count: number } | { error: string }> => {
    const { replaceCatalogue: replace } = await import("./catalogue.server");
    return replace(data);
  });
