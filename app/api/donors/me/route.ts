import { jsonError, parseBody, route } from "@/lib/api";
import { repo } from "@/lib/repo";
import { tokenLookupSchema } from "@/lib/schemas";
import { tokenMatches } from "@/lib/security";

/** id + manage token (saved on the registering device) -> that donor's own profile. */
export const POST = route(async (req) => {
  const body = await parseBody(req, tokenLookupSchema);
  if (!body.ok) return body.response;
  const found = await repo().findDonor({ id: body.data.id });
  if (!found || !tokenMatches(body.data.token, found.manage_token_hash))
    return jsonError("We couldn’t find your saved donor profile.", 404);
  return Response.json({ donor: found.donor });
});
