// API smoke test: valid + invalid input for every route. Usage: npm run test:api [-- http://host:port]
// Writes a few rows (marked with "Smoke" names); run it against local/demo data, not production.
const BASE = process.argv[2] ?? process.env.BASE_URL ?? "http://localhost:3000";
let failed = 0;

async function call(method, path, body) {
  const res = await fetch(BASE + path, {
    method,
    headers: body === undefined ? undefined : { "content-type": "application/json" },
    body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
  });
  return { status: res.status, json: await res.json().catch(() => null) };
}
function check(name, ok, detail = "") {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : `  ${detail}`}`);
}
const expect = async (name, method, path, body, status, extra = () => true) => {
  const r = await call(method, path, body);
  check(name, r.status === status && extra(r.json), `got ${r.status} ${JSON.stringify(r.json)?.slice(0, 160)}`);
  return r.json;
};

const phone = `9${String(Date.now()).slice(-9)}`;
const inSixHours = new Date(Date.now() + 6 * 3600e3).toISOString();

await expect("health", "GET", "/api/health", undefined, 200, (j) => j.ok === true && typeof j.db === "string");
await expect("donors list hides secrets", "GET", "/api/donors", undefined, 200, (j) =>
  j.donors.length > 0 && j.donors.every((d) => !("pin_hash" in d) && !("manage_token_hash" in d)),
);
await expect("donors compatible filter (O- gets only O-)", "GET", "/api/donors?bloodGroup=O-&compatible=true", undefined, 200, (j) =>
  j.donors.every((d) => d.blood_group === "O-"),
);
await expect("donors bad blood group -> 400", "GET", "/api/donors?bloodGroup=Z", undefined, 400);
await expect("donors bad city -> 400", "GET", "/api/donors?city=Atlantis", undefined, 400);
await expect("register invalid -> 400 with fields", "POST", "/api/donors", { full_name: "A", phone: "123" }, 400, (j) => j.fields?.phone);
await expect("register bad JSON -> 400", "POST", "/api/donors", "{oops", 400);
const reg = await expect(
  "register valid -> 201 + token",
  "POST",
  "/api/donors",
  { full_name: "Smoke Test Donor", phone, blood_group: "B+", city: "Pune", locality: "Kothrud", age: 30, pin: "4321", consent: true },
  201,
  (j) => j.manageToken && j.donor.id && !("pin_hash" in j.donor),
);
await expect(
  "register duplicate phone -> 409",
  "POST",
  "/api/donors",
  { full_name: "Smoke Test Donor", phone, blood_group: "B+", city: "Pune", locality: "Kothrud", age: 30, pin: "4321", consent: true },
  409,
);
await expect("lookup valid", "POST", "/api/donors/lookup", { phone, pin: "4321" }, 200, (j) => j.donor.phone === phone);
await expect("lookup wrong PIN -> 401", "POST", "/api/donors/lookup", { phone, pin: "0000" }, 401);
await expect("me with token", "POST", "/api/donors/me", { id: reg?.donor.id, token: reg?.manageToken }, 200);
await expect("me wrong token -> 404", "POST", "/api/donors/me", { id: reg?.donor.id, token: "x".repeat(32) }, 404);
const id = reg?.donor.id;
await expect("availability via token", "PATCH", `/api/donors/${id}/availability`, { is_available: false, token: reg?.manageToken }, 200, (j) => j.donor.is_available === false);
await expect("availability via phone+PIN", "PATCH", `/api/donors/${id}/availability`, { is_available: true, phone, pin: "4321" }, 200, (j) => j.donor.is_available === true);
await expect("availability wrong token -> 403", "PATCH", `/api/donors/${id}/availability`, { is_available: false, token: "y".repeat(32) }, 403);
await expect("availability no auth -> 400", "PATCH", `/api/donors/${id}/availability`, { is_available: false }, 400);
await expect("availability bad id -> 404", "PATCH", "/api/donors/nope/availability", { is_available: false, token: "y".repeat(32) }, 404);

await expect("requests list (open)", "GET", "/api/requests", undefined, 200, (j) => j.requests.every((r) => r.status === "open" && !("manage_token_hash" in r)));
await expect("requests bad status -> 400", "GET", "/api/requests?status=lost", undefined, 400);
await expect("post request invalid -> 400", "POST", "/api/requests", { blood_group: "X", units: 99 }, 400);
const req = await expect(
  "post request valid -> 201 + token",
  "POST",
  "/api/requests",
  {
    patient_name: "Smoke Patient", blood_group: "AB-", units: 2, hospital: "Smoke Demo Hospital", city: "Dharwad",
    locality: "Saptapur", contact_name: "Smoke", contact_phone: phone, urgency: "critical", needed_by: inSixHours,
  },
  201,
  (j) => j.manageToken && j.request.status === "open",
);
await expect("fulfil wrong token -> 403", "PATCH", `/api/requests/${req?.request.id}/fulfill`, { token: "z".repeat(32) }, 403);
await expect("fulfil valid", "PATCH", `/api/requests/${req?.request.id}/fulfill`, { token: req?.manageToken }, 200, (j) => j.request.status === "fulfilled");
await expect("fulfil twice -> 409", "PATCH", `/api/requests/${req?.request.id}/fulfill`, { token: req?.manageToken }, 409);

await expect("services by city", "GET", "/api/services?city=Pune", undefined, 200, (j) => j.services.every((s) => s.city === "Pune"));
await expect("services bad city -> 400", "GET", "/api/services?city=Mars", undefined, 400);
await expect("stats", "GET", "/api/stats", undefined, 200, (j) => ["donors", "available", "openRequests", "cities"].every((k) => Number.isInteger(j[k])));

console.log(failed ? `\n${failed} check(s) failed` : "\nAll API checks passed");
process.exit(failed ? 1 : 0);
