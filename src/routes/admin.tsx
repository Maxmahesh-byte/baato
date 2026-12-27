import { createFileRoute } from "@tanstack/react-router";
import { AdminDesk, AdminLogin, AdminSetup } from "@/components/admin-desk";
import { loadAdmin } from "@/lib/admin.functions";

export const Route = createFileRoute("/admin")({
  loader: () => loadAdmin(),
  head: () => ({
    meta: [
      { title: "Desk — Nepal Auto World" },
      { name: "description", content: "Nepal Auto World order and inventory desk." },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: AdminPage,
});

function AdminPage() {
  const data = Route.useLoaderData();
  if (!data.configured) return <AdminSetup />;
  if (!data.authed) return <AdminLogin />;
  return (
    <AdminDesk
      orders={data.orders}
      inventory={data.inventory}
      products={data.products}
      garages={data.garages}
      bookings={data.bookings}
      applications={data.applications}
      inquiries={data.inquiries}
    />
  );
}
