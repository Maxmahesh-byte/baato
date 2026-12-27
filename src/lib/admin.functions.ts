import { createServerFn } from "@tanstack/react-start";
import type { Fulfillment } from "./fulfillment";

export const loadAdmin = createServerFn({ method: "GET" }).handler(async () => {
  const { loadAdminPage } = await import("./admin.server");
  return loadAdminPage();
});

export const adminLogin = createServerFn({ method: "POST" })
  .validator((data: { password: string }) => data)
  .handler(async ({ data }) => {
    const { loginAdmin } = await import("./admin.server");
    return loginAdmin(typeof data?.password === "string" ? data.password : "");
  });

export const adminLogout = createServerFn({ method: "POST" }).handler(async () => {
  const { logoutAdmin } = await import("./admin.server");
  logoutAdmin();
  return { ok: true as const };
});

export const adminSetFulfillment = createServerFn({ method: "POST" })
  .validator((data: { code: string; fulfillment: Fulfillment }) => data)
  .handler(async ({ data }) => {
    const { updateFulfillment } = await import("./admin.server");
    return updateFulfillment(data?.code ?? "", data?.fulfillment ?? "");
  });

export const adminSetStock = createServerFn({ method: "POST" })
  .validator((data: { slug: string; stock: number; available: boolean }) => data)
  .handler(async ({ data }) => {
    const { updateStock } = await import("./admin.server");
    return updateStock(data);
  });

export const adminDownloadInvoice = createServerFn({ method: "POST" })
  .validator((data: { code: string }) => data)
  .handler(async ({ data }) => {
    const { adminInvoice } = await import("./admin.server");
    return adminInvoice(data?.code ?? "");
  });

export const adminSaveGarage = createServerFn({ method: "POST" })
  .validator((data: unknown) => data)
  .handler(async ({ data }) => {
    const { saveGarageAdmin } = await import("./admin.server");
    return saveGarageAdmin(data);
  });

export const adminDeleteGarage = createServerFn({ method: "POST" })
  .validator((data: { slug: string }) => data)
  .handler(async ({ data }) => {
    const { deleteGarageAdmin } = await import("./admin.server");
    return deleteGarageAdmin(data?.slug ?? "");
  });

export const adminSetBookingStatus = createServerFn({ method: "POST" })
  .validator((data: { id: string; status: string }) => data)
  .handler(async ({ data }) => {
    const { setBookingStatusAdmin } = await import("./admin.server");
    return setBookingStatusAdmin(data?.id ?? "", data?.status ?? "");
  });

export const adminSetApplicationStatus = createServerFn({ method: "POST" })
  .validator((data: { id: string; status: string }) => data)
  .handler(async ({ data }) => {
    const { setApplicationStatusAdmin } = await import("./admin.server");
    return setApplicationStatusAdmin(data?.id ?? "", data?.status ?? "");
  });

export const adminSetInquiryStatus = createServerFn({ method: "POST" })
  .validator((data: { id: string; status: string }) => data)
  .handler(async ({ data }) => {
    const { setInquiryStatusAdmin } = await import("./admin.server");
    return setInquiryStatusAdmin(data?.id ?? "", data?.status ?? "");
  });

export const adminSaveProduct = createServerFn({ method: "POST" })
  .validator((data: unknown) => data)
  .handler(async ({ data }) => {
    const { saveProductAdmin } = await import("./admin.server");
    return saveProductAdmin(data);
  });

export const adminImportCatalogue = createServerFn({ method: "POST" })
  .validator((data: { csv: string; mode?: string }) => data)
  .handler(async ({ data }) => {
    const { importCatalogueAdmin } = await import("./admin.server");
    return importCatalogueAdmin(data?.csv ?? "", undefined, data?.mode);
  });

export const adminPreviewCatalogue = createServerFn({ method: "POST" })
  .validator((data: { csv: string; mode?: string }) => data)
  .handler(async ({ data }) => {
    const { previewCatalogueAdmin } = await import("./admin.server");
    return previewCatalogueAdmin(data?.csv ?? "", undefined, data?.mode);
  });

export const adminExportCatalogue = createServerFn({ method: "GET" }).handler(async () => {
  const { exportCatalogueAdmin } = await import("./admin.server");
  return exportCatalogueAdmin();
});

export const adminSeedCatalogue = createServerFn({ method: "POST" }).handler(async () => {
  const { seedCatalogueAdmin } = await import("./admin.server");
  return seedCatalogueAdmin();
});

export const adminDemandReport = createServerFn({ method: "GET" })
  .validator((data: { days?: number }) => data)
  .handler(async ({ data }) => {
    const { demandReportAdmin } = await import("./admin.server");
    return demandReportAdmin(data?.days);
  });

export const adminDemandCsv = createServerFn({ method: "GET" })
  .validator((data: { days?: number }) => data)
  .handler(async ({ data }) => {
    const { demandCsvAdmin } = await import("./admin.server");
    return demandCsvAdmin(data?.days);
  });
