import { jsonError, parseBody, parseQuery, route, zodError } from "@/lib/api";
import { donorsFor } from "@/lib/compatibility";
import { DONATION_GAP_DAYS } from "@/lib/constants";
import { repo } from "@/lib/repo";
import { donorQuerySchema, donorRegisterSchema } from "@/lib/schemas";
import { hashPin, hashToken, newToken } from "@/lib/security";

export const GET = route(async (req) => {
  const q = parseQuery(req, donorQuerySchema);
  if (!q.success) return zodError(q.error);
  const { bloodGroup, city, locality, available, compatible } = q.data;
  const donors = await repo().listDonors({
    groups: bloodGroup ? (compatible === "true" ? donorsFor(bloodGroup) : [bloodGroup]) : undefined,
    city,
    locality: locality || undefined,
    available: available === undefined ? undefined : available === "true",
  });
  return Response.json({ donors });
});

export const POST = route(
  async (req) => {
    const body = await parseBody(req, donorRegisterSchema);
    if (!body.ok) return body.response;
    const { pin, consent: _consent, ...fields } = body.data;
    const manageToken = newToken();
    const lastMs = fields.last_donated_on ? Date.parse(fields.last_donated_on) : Number.NaN;
    const donor = await repo().insertDonor({
      ...fields,
      // Donated within the 90-day gap -> start as "not available" (general guidance).
      is_available: !(Date.now() - lastMs < DONATION_GAP_DAYS * 86_400_000),
      pin_hash: await hashPin(pin),
      manage_token_hash: hashToken(manageToken),
    });
    if (donor === "duplicate")
      return jsonError(
        "This phone number is already registered. Use “Manage my availability” with your PIN instead.",
        409,
        { fields: { phone: "This number is already registered" } },
      );
    // The raw token is returned exactly once; only its hash is stored.
    return Response.json({ donor, manageToken }, { status: 201 });
  },
  { limit: true },
);
