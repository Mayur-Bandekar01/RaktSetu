// Run: npm test  (Node 22.18+ strips TypeScript types natively)
import { test } from "node:test";
import assert from "node:assert/strict";
import { BLOOD_GROUPS, CAN_RECEIVE_FROM, canDonateTo, donorsFor } from "../lib/compatibility.ts";
import { hashPin, verifyPin, newToken, hashToken, tokenMatches } from "../lib/security.ts";

test("O- is the universal donor, AB+ the universal recipient", () => {
  assert.deepEqual([...canDonateTo("O-")].sort(), [...BLOOD_GROUPS].sort());
  assert.equal(donorsFor("AB+").length, 8);
  assert.deepEqual(donorsFor("O-"), ["O-"]);
});

test("compatibility matrix is consistent both ways", () => {
  for (const r of BLOOD_GROUPS)
    for (const d of CAN_RECEIVE_FROM[r]) assert.ok(canDonateTo(d).includes(r), `${d} -> ${r}`);
  assert.deepEqual([...donorsFor("A+")].sort(), ["A+", "A-", "O+", "O-"]);
  assert.ok(!donorsFor("B-").includes("B+"));
});

test("PIN hashing round-trips and rejects wrong PINs", async () => {
  const h = await hashPin("4821");
  assert.ok(await verifyPin("4821", h));
  assert.ok(!(await verifyPin("4822", h)));
  assert.ok(!(await verifyPin("4821", null)));
  assert.ok(!(await verifyPin("4821", "garbage")));
});

test("manage tokens match only their own hash", () => {
  const t = newToken();
  assert.ok(tokenMatches(t, hashToken(t)));
  assert.ok(!tokenMatches(newToken(), hashToken(t)));
  assert.ok(!tokenMatches(t, null));
});
