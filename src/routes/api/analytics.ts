import { createFileRoute } from "@tanstack/react-router";

async function handle({ request }: { request: Request }) {
  const { handleAnalyticsRequest } = await import("@/lib/analytics.server");
  return handleAnalyticsRequest(request);
}

export const Route = createFileRoute("/api/analytics")({
  server: {
    handlers: {
      POST: handle,
    },
  },
});
