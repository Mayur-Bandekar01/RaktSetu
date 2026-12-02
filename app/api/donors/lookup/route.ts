import { jsonError, parseBody, PIN_LOCKED_MESSAGE, pinLocked, recordPinAttempt, route } from "@/lib/api";
import { repo } from "@/lib/repo";
import { phonePinSchema } from "@/lib/schemas";
import { verifyPin } from "@/lib/security";

/** Phone + PIN -> the caller's own donor profile. Works from any device. */
export const POST = route(
  async (req) => {
    const body = await parseBody(req, phonePinSchema);
    if (!body.ok) return body.response;
    const { phone, pin } = body.data;
    if (pinLocked(phone)) return jsonError(PIN_LOCKED_MESSAGE, 429);
    const found = await repo().findDonor({ phone });
    const ok = await verifyPin(pin, found?.pin_hash); // runs even when not found, to keep timing uniform
    recordPinAttempt(phone, ok);
    if (!found || !ok) return jsonError("No donor matches that phone number and PIN.", 401);
    return Response.json({ donor: found.donor });
  },
  { limit: true },
);
