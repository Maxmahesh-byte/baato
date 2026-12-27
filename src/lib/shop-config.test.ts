import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseWhatsappE164, publicConfigFromEnv } from "./shop-config.ts";
import {
  formatWhatsappDisplay,
  publicWhatsappE164,
  PUBLISHED_WHATSAPP_E164,
  quoteWhatsappMessage,
} from "./whatsapp.ts";

describe("public WhatsApp", () => {
  it("accepts the published Nepal mobile and formats it for the store", () => {
    assert.equal(parseWhatsappE164("+977 984-9044030"), "9779849044030");
    assert.equal(publicWhatsappE164(""), PUBLISHED_WHATSAPP_E164);
    assert.equal(publicWhatsappE164("9849044030"), "9779849044030");
    assert.equal(formatWhatsappDisplay("9779849044030"), "+977 9849044030");
  });

  it("keeps a Worker override when WHATSAPP_E164 is set", () => {
    const config = publicConfigFromEnv({ WHATSAPP_E164: "9801112233", STORE_MODE: "live" });
    assert.equal(config.whatsappE164, "9779801112233");
    assert.equal(config.liveStore, true);
  });

  it("omits empty quote fields from the WhatsApp message", () => {
    const message = quoteWhatsappMessage({
      vehicle: "Suzuki Alto",
      year: "",
      part: "",
      photoKind: "part",
    });
    assert.equal(message.includes("Year:"), false);
    assert.equal(message.includes("Part:"), false);
    assert.match(message, /Vehicle: Suzuki Alto/);
    assert.match(message, /photo of the old part/);
  });
});
