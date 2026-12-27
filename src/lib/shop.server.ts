import { ESEWA_FORM_URL, ESEWA_STATUS_URL } from "./payments/esewa";
import { FONEPAY_API } from "./payments/fonepay";
import { KHALTI_API } from "./payments/khalti";
import { readRuntimeEnv } from "./runtime-env";
import { publicConfigFromEnv, type PublicShopConfig } from "./shop-config";
import { contactEmail, SITE } from "./site";
import { isLiveStore } from "./store-mode";

function shopEnv(): Record<string, string | undefined> {
  return {
    WHATSAPP_E164: readRuntimeEnv("WHATSAPP_E164"),
    SELLER_PAN: readRuntimeEnv("SELLER_PAN"),
    CONTACT_EMAIL: contactEmail(),
    STORE_MODE: isLiveStore() ? "live" : "test",
    ESEWA_ENV: readRuntimeEnv("ESEWA_ENV"),
    ESEWA_PRODUCT_CODE: readRuntimeEnv("ESEWA_PRODUCT_CODE"),
    ESEWA_SECRET_KEY: readRuntimeEnv("ESEWA_SECRET_KEY"),
    KHALTI_SECRET_KEY: readRuntimeEnv("KHALTI_SECRET_KEY"),
    FONEPAY_MERCHANT_CODE: readRuntimeEnv("FONEPAY_MERCHANT_CODE"),
    FONEPAY_USERNAME: readRuntimeEnv("FONEPAY_USERNAME"),
    FONEPAY_PASSWORD: readRuntimeEnv("FONEPAY_PASSWORD"),
    FONEPAY_SECRET: readRuntimeEnv("FONEPAY_SECRET"),
  };
}

export function getPublicShopConfig(): PublicShopConfig {
  return publicConfigFromEnv(shopEnv());
}

export function sellerFromEnv() {
  return {
    legalName: readRuntimeEnv("SELLER_LEGAL_NAME") || SITE.operator,
    address: readRuntimeEnv("SELLER_ADDRESS") || SITE.address,
    pan: readRuntimeEnv("SELLER_PAN") || "",
    phone: readRuntimeEnv("SELLER_PHONE") || "",
    registration: readRuntimeEnv("SELLER_REGISTRATION") || SITE.registration,
  };
}

export function esewaEnv() {
  const productCode = readRuntimeEnv("ESEWA_PRODUCT_CODE") ?? "";
  const secret = readRuntimeEnv("ESEWA_SECRET_KEY") ?? "";
  const prod = readRuntimeEnv("ESEWA_ENV") === "prod";
  const sandboxBlocked = isLiveStore() && !prod;
  return {
    enabled: Boolean(productCode && secret) && !sandboxBlocked && !isLiveStore(),
    productCode,
    secret,
    formUrl: readRuntimeEnv("ESEWA_FORM_URL") || (prod ? ESEWA_FORM_URL.prod : ESEWA_FORM_URL.uat),
    statusUrl: readRuntimeEnv("ESEWA_STATUS_URL") || (prod ? ESEWA_STATUS_URL.prod : ESEWA_STATUS_URL.uat),
  };
}

export function khaltiEnv() {
  const secret = readRuntimeEnv("KHALTI_SECRET_KEY") ?? "";
  const prod = readRuntimeEnv("KHALTI_ENV") === "prod";
  return {
    enabled: Boolean(secret),
    secret,
    baseUrl: readRuntimeEnv("KHALTI_API_URL") || (prod ? KHALTI_API.prod : KHALTI_API.uat),
  };
}

export function fonepayEnv() {
  const merchantCode = readRuntimeEnv("FONEPAY_MERCHANT_CODE") ?? "";
  const username = readRuntimeEnv("FONEPAY_USERNAME") ?? "";
  const password = readRuntimeEnv("FONEPAY_PASSWORD") ?? "";
  const secret = readRuntimeEnv("FONEPAY_SECRET") ?? "";
  const prod = readRuntimeEnv("FONEPAY_ENV") === "prod";
  const root = readRuntimeEnv("FONEPAY_API_URL") || (prod ? FONEPAY_API.prod : FONEPAY_API.uat);
  return {
    enabled: Boolean(merchantCode && username && password && secret),
    merchantCode,
    username,
    password,
    secret,
    qrUrl: `${root}/thirdPartyDynamicQrDownload`,
    statusUrl: `${root}/thirdPartyDynamicQrGetStatus`,
  };
}
