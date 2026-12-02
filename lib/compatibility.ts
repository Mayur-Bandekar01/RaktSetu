// Single source of truth for red-cell compatibility, shared by the API and the UI.
export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;
export type BloodGroup = (typeof BLOOD_GROUPS)[number];

/** recipient -> blood groups that can donate red cells to them */
export const CAN_RECEIVE_FROM: Record<BloodGroup, readonly BloodGroup[]> = {
  "O-": ["O-"],
  "O+": ["O+", "O-"],
  "A-": ["A-", "O-"],
  "A+": ["A+", "A-", "O+", "O-"],
  "B-": ["B-", "O-"],
  "B+": ["B+", "B-", "O+", "O-"],
  "AB-": ["AB-", "A-", "B-", "O-"],
  "AB+": BLOOD_GROUPS,
};

export const donorsFor = (recipient: BloodGroup) => CAN_RECEIVE_FROM[recipient];

export const canDonateTo = (donor: BloodGroup) =>
  BLOOD_GROUPS.filter((recipient) => CAN_RECEIVE_FROM[recipient].includes(donor));

export const isBloodGroup = (v: unknown): v is BloodGroup =>
  typeof v === "string" && (BLOOD_GROUPS as readonly string[]).includes(v);
