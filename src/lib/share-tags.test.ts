import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { applyPageShareTags } from "../../server/middleware/00-share-tags.ts";

describe("page share tags", () => {
  it("replaces site-wide share tags with the page title and description", () => {
    const html = `<html><head>
      <title>Honda XR150L clutch plate set in Nepal | Nepal Auto World</title>
      <meta name="description" content="Honda XR150L clutch plate set from Nepal Auto World.">
      <meta property="og:title" content="Nepal Auto World">
      <meta property="og:description" content="Motorcycle, car, and EV parts in Nepal.">
    </head><body></body></html>`;
    const out = applyPageShareTags(html);
    assert.match(out, /property="og:title" content="Honda XR150L clutch plate set in Nepal \| Nepal Auto World"/);
    assert.match(out, /property="og:description" content="Honda XR150L clutch plate set from Nepal Auto World."/);
    assert.match(out, /name="twitter:title" content="Honda XR150L clutch plate set in Nepal \| Nepal Auto World"/);
    assert.equal(out.includes('content="Nepal Auto World"'), false);
  });
});
