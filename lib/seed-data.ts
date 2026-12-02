// Fictional demo data. Used to generate supabase/seed.sql and by the in-memory fallback.
// No imports on purpose: scripts/generate-seed.mjs loads this file directly with Node.

/** Demo PIN for every sample donor is 1234 (scrypt hash below). */
export const SEED_PIN_HASH =
  "scrypt$fa919259eb0e5d6bd3430f3e6e707001$fb44a9dcbaf8bbfc5a9a7d2fdb09686bea9eb8a8454d4a5e2ffda4d26024247a";

export const seedDonorPhone = (i: number) => `90000000${String(i + 1).padStart(2, "0")}`;

// [full_name, blood_group, city, locality, age, last donated N days ago (null = never), available]
export const SEED_DONORS: [string, string, string, string, number, number | null, boolean][] = [
  ["Aarav Kulkarni", "O+", "Belagavi", "Tilakwadi", 29, 120, true],
  ["Prakash Hiremath", "A+", "Hubballi", "Vidyanagar", 36, 100, true],
  ["Girish Patil", "B+", "Dharwad", "Kalyan Nagar", 31, 110, true],
  ["Deepa Iyer", "AB-", "Bengaluru", "Whitefield", 32, null, true],
  ["Siddharth Joshi", "O-", "Pune", "Viman Nagar", 38, 150, true],
];

export const SEED_REQUESTS = [
  { patient_name: "Ramesh K.", blood_group: "O-", units: 2, hospital: "Lakeview Demo Hospital", city: "Belagavi", locality: "Tilakwadi", contact_name: "Suma K.", contact_phone: "9800000001", urgency: "critical", neededInHours: 3, postedMinutesAgo: 12, notes: "Post-surgery, ICU ward 3. Please call before coming." },
  { patient_name: "Baby of Asha M.", blood_group: "B+", units: 1, hospital: "Riverside Demo Children's Hospital", city: "Hubballi", locality: "Vidyanagar", contact_name: "Mohan M.", contact_phone: "9800000002", urgency: "critical", neededInHours: 5, postedMinutesAgo: 35, notes: "NICU. Platelet donors also welcome." },
  { patient_name: "Fatima S.", blood_group: "A+", units: 3, hospital: "Greenfield Demo Medical Centre", city: "Bengaluru", locality: "Jayanagar", contact_name: "Imran S.", contact_phone: "9800000003", urgency: "high", neededInHours: 12, postedMinutesAgo: 90, notes: "Scheduled surgery tomorrow morning." },
  { patient_name: "Vithal P.", blood_group: "AB+", units: 2, hospital: "Hillside Demo Hospital", city: "Dharwad", locality: "Saptapur", contact_name: "Savita P.", contact_phone: "9800000004", urgency: "high", neededInHours: 20, postedMinutesAgo: 180, notes: "Dengue, low platelet count." },
  { patient_name: "Sunita J.", blood_group: "O+", units: 4, hospital: "Citycare Demo Hospital", city: "Pune", locality: "Kothrud", contact_name: "Ajay J.", contact_phone: "9800000005", urgency: "moderate", neededInHours: 36, postedMinutesAgo: 300, notes: "Knee replacement surgery." },
];

// [name, type, city, locality, phone] - fictional services with fake numbers.
export const SEED_SERVICES: [string, string, string, string, string][] = [
  ["Belagavi Demo Blood Bank", "blood_bank", "Belagavi", "Camp", "0831-000-0002"],
  ["Hubballi Demo Blood Centre", "blood_bank", "Hubballi", "Keshwapur", "0836-000-0002"],
  ["Dharwad Demo Blood Bank", "blood_bank", "Dharwad", "Kalyan Nagar", "0836-100-0002"],
  ["Bengaluru Demo Blood Bank", "blood_bank", "Bengaluru", "Koramangala", "080-0000-0002"],
  ["Pune Demo Blood Bank", "blood_bank", "Pune", "Shivajinagar", "020-0000-0002"],
];
