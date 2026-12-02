import { parseBody, parseQuery, route, zodError } from "@/lib/api";
import { repo } from "@/lib/repo";
import { requestQuerySchema, requestSchema } from "@/lib/schemas";
import { hashToken, newToken } from "@/lib/security";

export const GET = route(async (req) => {
  const q = parseQuery(req, requestQuerySchema);
  if (!q.success) return zodError(q.error);
  const { status = "open", bloodGroup, city } = q.data;
  return Response.json({ requests: await repo().listRequests({ status, bloodGroup, city }) });
});

export const POST = route(
  async (req) => {
    const body = await parseBody(req, requestSchema);
    if (!body.ok) return body.response;
    const manageToken = newToken();
    const request = await repo().insertRequest({ ...body.data, manage_token_hash: hashToken(manageToken) });
    return Response.json({ request, manageToken }, { status: 201 });
  },
  { limit: true },
);
