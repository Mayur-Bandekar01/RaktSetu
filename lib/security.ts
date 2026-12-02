// Server-side crypto helpers. Uses only node:crypto (no native modules).
import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";

const scrypt = (pin: string, salt: Buffer) =>
  new Promise<Buffer>((resolve, reject) =>
    scryptCb(pin, salt, 32, (err, key) => (err ? reject(err) : resolve(key))),
  );

/** Format: scrypt$<saltHex>$<hashHex> */
export async function hashPin(pin: string): Promise<string> {
  const salt = randomBytes(16);
  return `scrypt$${salt.toString("hex")}$${(await scrypt(pin, salt)).toString("hex")}`;
}

// Used when no donor matches, so a miss costs the same time as a wrong PIN.
const DUMMY_HASH = "scrypt$00000000000000000000000000000000$" + "0".repeat(64);

export async function verifyPin(pin: string, stored: string | null | undefined): Promise<boolean> {
  const [algo, saltHex, hashHex] = (stored ?? DUMMY_HASH).split("$");
  if (algo !== "scrypt" || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  const actual = await scrypt(pin, Buffer.from(saltHex, "hex"));
  return stored != null && expected.length === actual.length && timingSafeEqual(expected, actual);
}

/** Random manage token shown to the client once; only its SHA-256 is stored. */
export const newToken = () => randomBytes(24).toString("base64url");
export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export function tokenMatches(token: string, storedHash: string | null | undefined): boolean {
  if (!storedHash) return false;
  const a = Buffer.from(hashToken(token), "hex");
  const b = Buffer.from(storedHash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}
