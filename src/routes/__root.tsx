import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router";
import { AuthProvider } from "@/lib/auth/provider";
import { PreviewHostBridge } from "@/components/preview-host-bridge";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { WhatsappFloat } from "@/components/whatsapp-float";
import { DemandBoot } from "@/components/demand-boot";
import { getPublicContact } from "@/lib/orders.functions";
import { SITE } from "@/lib/site";
import appCss from "../styles.css?url";

export const Route = createRootRoute({
  loader: () => getPublicContact(),
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: `${SITE.name} — vehicle parts in Nepal` },
      { name: "description", content: SITE.description },
      { name: "theme-color", content: "#0B1F3A" },
      { name: "author", content: SITE.legal },
      { name: "geo.region", content: "NP-BA" },
      { name: "geo.placename", content: "Kathmandu" },
    ],
    links: [
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
      { rel: "stylesheet", href: appCss },
      { rel: "manifest", href: "/__grok/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/__grok/icon-180.png" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600&family=Barlow:wght@400;500;600&display=swap",
      },
    ],
  }),
  component: RootDocument,
});

function RootDocument() {
  const { contactEmail: email, whatsappE164 } = Route.useLoaderData();
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        <PreviewHostBridge />
        <DemandBoot />
        <AuthProvider>
          <SiteHeader />
          <Outlet />
          <SiteFooter contactEmail={email} whatsappE164={whatsappE164} />
          <WhatsappFloat whatsappE164={whatsappE164} />
        </AuthProvider>
        <Scripts />
      </body>
    </html>
  );
}
