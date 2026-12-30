(function () {
  var CART_KEY = "baato-cart";
  var VEHICLE_KEY = "naw-saved-vehicle";

  function readCart() {
    try {
      var raw = JSON.parse(localStorage.getItem(CART_KEY) || "null");
      return raw && raw.state && Array.isArray(raw.state.lines) ? raw.state.lines : [];
    } catch (e) {
      return [];
    }
  }

  function writeCart(lines) {
    localStorage.setItem(CART_KEY, JSON.stringify({ state: { lines: lines }, version: 0 }));
    var count = lines.reduce(function (n, line) { return n + (line.qty || 0); }, 0);
    document.querySelectorAll("[data-cart-count]").forEach(function (node) {
      node.textContent = String(count);
    });
  }

  function readVehicle() {
    try {
      var value = JSON.parse(localStorage.getItem(VEHICLE_KEY) || "null");
      return value && typeof value.slug === "string" ? value : null;
    } catch (e) {
      return null;
    }
  }

  function track(kind, dim, extra, metric) {
    if (/bot|crawl|spider|preview/i.test(navigator.userAgent || "")) return;
    var body = JSON.stringify({ events: [{ kind: kind, dim: dim, extra: extra || "", metric: metric || 0 }] });
    try {
      if (navigator.sendBeacon && navigator.sendBeacon("/api/analytics", new Blob([body], { type: "application/json" }))) return;
    } catch (e) {}
    fetch("/api/analytics", { method: "POST", body: body, keepalive: true, headers: { "content-type": "application/json" } }).catch(function () {});
  }

  function classify(referrer) {
    if (!referrer) return "direct";
    try {
      var host = new URL(referrer).hostname.toLowerCase();
      if (host === location.hostname || host.endsWith("." + location.hostname)) return "internal";
      if (host.indexOf("google.") >= 0) return "google";
      if (host.indexOf("bing.") >= 0 || host.indexOf("yahoo.") >= 0) return "bing";
      if (host.indexOf("facebook.") >= 0 || host.indexOf("fb.") >= 0) return "facebook";
      if (host.indexOf("instagram.") >= 0) return "instagram";
      if (host.indexOf("youtube.") >= 0 || host.indexOf("youtu.be") >= 0) return "youtube";
      if (host.indexOf("whatsapp.") >= 0 || host === "wa.me") return "whatsapp";
      if (host.indexOf("duckduckgo.") >= 0 || host.indexOf("search.") >= 0) return "other_search";
      return "referral";
    } catch (e) {
      return "direct";
    }
  }

  writeCart(readCart());

  var menu = document.querySelector("[data-menu-button]");
  var panel = document.querySelector("[data-menu-panel]");
  if (menu && panel) {
    menu.addEventListener("click", function () {
      var open = panel.hasAttribute("hidden");
      if (open) panel.removeAttribute("hidden");
      else panel.setAttribute("hidden", "");
      menu.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  document.querySelectorAll("[data-add-cart]").forEach(function (button) {
    button.addEventListener("click", function () {
      var slug = button.getAttribute("data-add-cart");
      var stock = Number(button.getAttribute("data-stock") || "0");
      if (!slug || stock <= 0) return;
      var lines = readCart();
      var hit = lines.find(function (line) { return line.slug === slug; });
      if (hit) hit.qty = Math.min(stock, (hit.qty || 0) + 1);
      else lines.push({ slug: slug, qty: 1 });
      writeCart(lines);
      track("cart_add", slug);
      button.textContent = "Added — add another";
    });
  });

  document.querySelectorAll("[data-demand]").forEach(function (node) {
    node.addEventListener("click", function () {
      track(node.getAttribute("data-demand"), node.getAttribute("data-dim") || "", node.getAttribute("data-extra") || "");
    });
  });

  var vehicleForm = document.querySelector("[data-vehicle-form]");
  if (vehicleForm) {
    var saved = readVehicle();
    if (saved) {
      var select = vehicleForm.querySelector("select");
      var year = vehicleForm.querySelector("input[name=year]");
      if (select) select.value = saved.slug;
      if (year && saved.year) year.value = saved.year;
    }
    vehicleForm.addEventListener("submit", function (event) {
      event.preventDefault();
      var slug = vehicleForm.querySelector("select").value;
      var yearValue = (vehicleForm.querySelector("input[name=year]") || {}).value || "";
      localStorage.setItem(VEHICLE_KEY, JSON.stringify({ slug: slug, year: String(yearValue).trim() }));
      track("vehicle", slug);
      var url = new URL(location.href);
      if (url.pathname === "/parts") {
        url.searchParams.set("vehicle", slug);
        url.searchParams.delete("page");
        location.assign(url.pathname + url.search);
      } else {
        location.reload();
      }
    });
  }

  if (location.pathname === "/parts") {
    var params = new URLSearchParams(location.search);
    var savedVehicle = readVehicle();
    if (savedVehicle && !params.get("vehicle")) {
      params.set("vehicle", savedVehicle.slug);
      location.replace("/parts?" + params.toString());
      return;
    }
    var query = (params.get("q") || "").trim();
    if (query) track("search", query, document.body.getAttribute("data-result-count") || "0", Number(document.body.getAttribute("data-result-count") || "0"));
  }

  var partSlug = document.body.getAttribute("data-part-slug");
  if (partSlug) track("part_view", partSlug);

  if (!sessionStorage.getItem("naw-demand:traffic")) {
    sessionStorage.setItem("naw-demand:traffic", "1");
    track("traffic", classify(document.referrer));
  }
})();
