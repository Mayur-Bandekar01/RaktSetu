import { z } from "zod";
import { jsonError, parseBody, route } from "@/lib/api";
import { repo } from "@/lib/repo";
import { fulfillSchema } from "@/lib/schemas";
import { tokenMatches } from "@/lib/security";

export const PATCH = route(
  async (req, ctx: RouteContext<"/api/requests/[id]/fulfill">) => {
    const { id } = await ctx.params;
    if (!z.uuid().safeParse(id).success) return jsonError("Request not found.", 404);
    const body = await parseBody(req, fulfillSchema);
    if (!body.ok) return body.response;

    const found = await repo().findRequestSecrets(id);
    if (!found) return jsonError("Request not found.", 404);
    if (!tokenMatches(body.data.token, found.manage_token_hash))
      return jsonError("Only the device that posted this request can mark it fulfilled.", 403);
    if (found.status === "fulfilled") return jsonError("This request is already marked fulfilled.", 409);

    const request = await repo().fulfillRequest(id);
    return request ? Response.json({ request }) : jsonError("This request is already marked fulfilled.", 409);
  },
  { limit: true },
);
