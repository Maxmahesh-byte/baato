import { SHIPPING } from "./checkout";
import { parseWhatsappE164, publicWhatsappE164 } from "./whatsapp";

export type PublicShopConfig = {
  whatsappE164: string;
  contactEmail: string;
  liveStore: boolean;
  methods: { cod: true; esewa: boolean; khalti: boolean; fonepay: boolean };
  sellerReady: boolean;
  shipping: {
    valleyFeePaisa: number;
    valleyFreeOverPaisa: number;
    outsideFeePaisa: number;
    outsideFreeOverPaisa: number;
  };
};

export { parseWhatsappE164 };

export function publicConfigFromEnv(env: Record<string, string | undefined>): PublicShopConfig {
  const pan = env.SELLER_PAN?.trim() ?? "";
  const live = (env.STORE_MODE ?? "").trim().toLowerCase() === "live";
  return {
    whatsappE164: publicWhatsappE164(env.WHATSAPP_E164),
    contactEmail: env.CONTACT_EMAIL?.trim() ?? "",
    liveStore: live,
    methods: {
      cod: true,
      esewa: !live && Boolean(env.ESEWA_PRODUCT_CODE?.trim() && env.ESEWA_SECRET_KEY?.trim()),
      khalti: !live && Boolean(env.KHALTI_SECRET_KEY?.trim()),
      fonepay:
        !live &&
        Boolean(
          env.FONEPAY_MERCHANT_CODE?.trim() &&
            env.FONEPAY_USERNAME?.trim() &&
            env.FONEPAY_PASSWORD?.trim() &&
            env.FONEPAY_SECRET?.trim(),
        ),
    },
    sellerReady: /^\d{9}$/.test(pan),
    shipping: { ...SHIPPING },
  };
}
