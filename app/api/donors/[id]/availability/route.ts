import { z } from "zod";
import { jsonError, parseBody, PIN_LOCKED_MESSAGE, pinLocked, recordPinAttempt, route } from "@/lib/api";
import { repo } from "@/lib/repo";
import { availabilitySchema } from "@/lib/schemas";
import { tokenMatches, verifyPin } from "@/lib/security";

export const PATCH = route(
  async (req, ctx: RouteContext<"/api/donors/[id]/availability">) => {
    const { id } = await ctx.params;
    if (!z.uuid().safeParse(id).success) return jsonError("Donor not found.", 404);
    const body = await parseBody(req, availabilitySchema);
    if (!body.ok) return body.response;
    const { is_available, token, phone, pin } = body.data;

    const found = await repo().findDonor({ id });
    if (!found) return jsonError("Donor not found.", 404);

    let allowed = false;
    if (token) allowed = tokenMatches(token, found.manage_token_hash);
    else if (phone && pin) {
      if (pinLocked(phone)) return jsonError(PIN_LOCKED_MESSAGE, 429);
      allowed = phone === found.donor.phone && (await verifyPin(pin, found.pin_hash));
      recordPinAttempt(phone, allowed);
    }
    if (!allowed) return jsonError("You can only change your own availability. Check your PIN.", 403);

    const donor = await repo().setAvailability(id, is_available);
    return donor ? Response.json({ donor }) : jsonError("Donor not found.", 404);
  },
  { limit: true },
);
