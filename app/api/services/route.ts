import { parseQuery, route, zodError } from "@/lib/api";
import { repo } from "@/lib/repo";
import { servicesQuerySchema } from "@/lib/schemas";

export const GET = route(async (req) => {
  const q = parseQuery(req, servicesQuerySchema);
  if (!q.success) return zodError(q.error);
  return Response.json({ services: await repo().listServices(q.data.city) });
});
