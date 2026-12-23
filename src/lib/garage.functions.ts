import { createServerFn } from "@tanstack/react-start";
import type { GarageSummary, PublicGarage } from "./garages";

export const listGarageIndex = createServerFn({ method: "GET" }).handler(
  async (): Promise<GarageSummary[]> => {
    const { getSql } = await import("./db");
    const { listActiveGarageSummaries } = await import("./garages.server");
    return listActiveGarageSummaries(await getSql());
  },
);

export const loadPublicGarage = createServerFn({ method: "GET" })
  .validator((slug: string) => slug)
  .handler(async ({ data }): Promise<PublicGarage | null> => {
    const { getSql } = await import("./db");
    const { publicGarage } = await import("./garages.server");
    return publicGarage(await getSql(), typeof data === "string" ? data : "");
  });

export const submitBooking = createServerFn({ method: "POST" })
  .validator((data: unknown) => data)
  .handler(async ({ data }) => {
    const { getSql } = await import("./db");
    const { saveBookingRecord } = await import("./garages.server");
    const { clientAddress } = await import("./client-address.server");
    return saveBookingRecord(await getSql(), data, clientAddress());
  });

export const submitApplication = createServerFn({ method: "POST" })
  .validator((data: unknown) => data)
  .handler(async ({ data }) => {
    const { getSql } = await import("./db");
    const { saveApplicationRecord } = await import("./garages.server");
    const { clientAddress } = await import("./client-address.server");
    return saveApplicationRecord(await getSql(), data, clientAddress());
  });
