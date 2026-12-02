export const APP_NAME = "RaktSetu";

export const CITIES = ["Belagavi", "Hubballi", "Dharwad", "Bengaluru", "Pune"] as const;
export type City = (typeof CITIES)[number];

/** Suggestions for the locality inputs (free text is still allowed). */
export const LOCALITIES: Record<City, string[]> = {
  Belagavi: ["Tilakwadi", "Camp", "Shahapur", "Vadgaon", "Sadashiv Nagar", "Hindwadi", "Angol", "Malmaruti"],
  Hubballi: ["Vidyanagar", "Gokul Road", "Keshwapur", "Deshpande Nagar", "Old Hubli", "Unkal"],
  Dharwad: ["Saptapur", "Malmaddi", "Kalyan Nagar", "Sattur", "Shivagiri"],
  Bengaluru: ["Koramangala", "Indiranagar", "Jayanagar", "Whitefield", "Malleshwaram", "HSR Layout", "Rajajinagar", "BTM Layout"],
  Pune: ["Kothrud", "Aundh", "Hadapsar", "Baner", "Viman Nagar", "Shivajinagar", "Wakad"],
};

export const URGENCIES = ["critical", "high", "moderate"] as const;
export type Urgency = (typeof URGENCIES)[number];

export const SERVICE_TYPES = ["hospital", "blood_bank", "ambulance"] as const;
export type ServiceType = (typeof SERVICE_TYPES)[number];

export const EMERGENCY_CONTACTS = [
  { number: "112", label: "National Emergency", short: "Emergency" },
  { number: "108", label: "Ambulance", short: "Ambulance" },
  { number: "100", label: "Police", short: "Police" },
  { number: "101", label: "Fire", short: "Fire" },
  { number: "102", label: "Ambulance (mother & child)", short: "Mother" },
] as const;

/** General guidance: whole-blood donors wait ~90 days between donations. */
export const DONATION_GAP_DAYS = 90;
