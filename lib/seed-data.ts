// Fictional demo data. Used to generate supabase/seed.sql and by the in-memory fallback.
// No imports on purpose: scripts/generate-seed.mjs loads this file directly with Node.

/** Demo PIN for every sample donor is 1234 (scrypt hash below). */
export const SEED_PIN_HASH =
  "scrypt$fa919259eb0e5d6bd3430f3e6e707001$fb44a9dcbaf8bbfc5a9a7d2fdb09686bea9eb8a8454d4a5e2ffda4d26024247a";

export const seedDonorPhone = (i: number) => `90000000${String(i + 1).padStart(2, "0")}`;

// [full_name, blood_group, city, locality, age, last donated N days ago (null = never), available]
export const SEED_DONORS: [string, string, string, string, number, number | null, boolean][] = [
  ["Aarav Kulkarni", "O+", "Belagavi", "Tilakwadi", 29, 120, true],
  ["Sneha Patil", "A+", "Belagavi", "Shahapur", 34, 45, false],
  ["Rohan Desai", "B+", "Belagavi", "Camp", 26, 200, true],
  ["Pooja Jadhav", "AB+", "Belagavi", "Vadgaon", 31, null, true],
  ["Vinayak Hegde", "O-", "Belagavi", "Sadashiv Nagar", 42, 95, true],
  ["Kavya Joshi", "A-", "Belagavi", "Hindwadi", 24, 30, false],
  ["Sagar Naik", "B-", "Belagavi", "Angol", 38, 160, true],
  ["Meera Shetty", "O+", "Belagavi", "Malmaruti", 27, 400, true],
  ["Prakash Hiremath", "A+", "Hubballi", "Vidyanagar", 36, 100, true],
  ["Anjali Kamat", "O+", "Hubballi", "Gokul Road", 28, 20, false],
  ["Basavaraj Angadi", "B+", "Hubballi", "Keshwapur", 45, 180, true],
  ["Nikita Bhat", "AB-", "Hubballi", "Deshpande Nagar", 30, null, true],
  ["Santosh Patil", "O-", "Hubballi", "Old Hubli", 33, 70, false],
  ["Divya Rao", "A+", "Hubballi", "Unkal", 25, 130, true],
  ["Mahesh Gouda", "B+", "Hubballi", "Vidyanagar", 40, 365, true],
  ["Shruti Kulkarni", "AB+", "Hubballi", "Gokul Road", 29, 92, true],
  ["Ashwin Joshi", "O+", "Dharwad", "Saptapur", 23, 150, true],
  ["Lakshmi Hosamani", "A-", "Dharwad", "Malmaddi", 35, 60, false],
  ["Girish Patil", "B+", "Dharwad", "Kalyan Nagar", 31, 110, true],
  ["Rashmi Desai", "O+", "Dharwad", "Sattur", 26, null, true],
  ["Kiran Naik", "AB+", "Dharwad", "Shivagiri", 39, 220, true],
  ["Vidya Hegde", "B-", "Dharwad", "Saptapur", 28, 15, false],
  ["Manjunath Kori", "A+", "Dharwad", "Kalyan Nagar", 44, 300, true],
  ["Spoorthi Rao", "O-", "Dharwad", "Malmaddi", 22, 98, true],
  ["Arjun Nair", "O+", "Bengaluru", "Koramangala", 30, 140, true],
  ["Priya Menon", "A+", "Bengaluru", "Indiranagar", 27, 40, false],
  ["Rahul Sharma", "B+", "Bengaluru", "Jayanagar", 35, 100, true],
  ["Deepa Iyer", "AB-", "Bengaluru", "Whitefield", 32, null, true],
  ["Suresh Gowda", "O-", "Bengaluru", "Malleshwaram", 41, 190, true],
  ["Ananya Krishnan", "A-", "Bengaluru", "HSR Layout", 24, 85, true],
  ["Naveen Kumar", "B-", "Bengaluru", "Rajajinagar", 37, 260, false],
  ["Farah Siddiqui", "AB+", "Bengaluru", "BTM Layout", 29, 120, true],
  ["Omkar Deshmukh", "O+", "Pune", "Kothrud", 28, 130, true],
  ["Gauri Kulkarni", "A+", "Pune", "Aundh", 31, 25, false],
  ["Tejas Pawar", "B+", "Pune", "Hadapsar", 26, 210, true],
  ["Neha Bhosale", "AB+", "Pune", "Baner", 33, null, true],
  ["Siddharth Joshi", "O-", "Pune", "Viman Nagar", 38, 150, true],
  ["Rutuja Shinde", "A-", "Pune", "Shivajinagar", 23, 92, true],
  ["Aditya Gaikwad", "B-", "Pune", "Wakad", 42, 75, false],
  ["Sayali More", "O+", "Pune", "Kothrud", 27, 330, true],
];

export const SEED_REQUESTS = [
  { patient_name: "Ramesh K.", blood_group: "O-", units: 2, hospital: "Lakeview Demo Hospital", city: "Belagavi", locality: "Tilakwadi", contact_name: "Suma K.", contact_phone: "9800000001", urgency: "critical", neededInHours: 3, postedMinutesAgo: 12, notes: "Post-surgery, ICU ward 3. Please call before coming." },
  { patient_name: "Baby of Asha M.", blood_group: "B+", units: 1, hospital: "Riverside Demo Children's Hospital", city: "Hubballi", locality: "Vidyanagar", contact_name: "Mohan M.", contact_phone: "9800000002", urgency: "critical", neededInHours: 5, postedMinutesAgo: 35, notes: "NICU. Platelet donors also welcome." },
  { patient_name: "Fatima S.", blood_group: "A+", units: 3, hospital: "Greenfield Demo Medical Centre", city: "Bengaluru", locality: "Jayanagar", contact_name: "Imran S.", contact_phone: "9800000003", urgency: "high", neededInHours: 12, postedMinutesAgo: 90, notes: "Scheduled surgery tomorrow morning." },
  { patient_name: "Vithal P.", blood_group: "AB+", units: 2, hospital: "Hillside Demo Hospital", city: "Dharwad", locality: "Saptapur", contact_name: "Savita P.", contact_phone: "9800000004", urgency: "high", neededInHours: 20, postedMinutesAgo: 180, notes: "Dengue, low platelet count." },
  { patient_name: "Sunita J.", blood_group: "O+", units: 4, hospital: "Citycare Demo Hospital", city: "Pune", locality: "Kothrud", contact_name: "Ajay J.", contact_phone: "9800000005", urgency: "moderate", neededInHours: 36, postedMinutesAgo: 300, notes: "Knee replacement surgery." },
  { patient_name: "Harish N.", blood_group: "B-", units: 1, hospital: "Lakeview Demo Hospital", city: "Belagavi", locality: "Camp", contact_name: "Rekha N.", contact_phone: "9800000006", urgency: "moderate", neededInHours: 48, postedMinutesAgo: 600, notes: "Regular thalassemia transfusion." },
];

// [name, type, city, locality, phone] - fictional services with fake numbers.
export const SEED_SERVICES: [string, string, string, string, string][] = [
  ["Lakeview Demo Hospital", "hospital", "Belagavi", "Tilakwadi", "0831-000-0001"],
  ["Belagavi Demo Blood Bank", "blood_bank", "Belagavi", "Camp", "0831-000-0002"],
  ["Swift Demo Ambulance", "ambulance", "Belagavi", "Shahapur", "0831-000-0003"],
  ["Riverside Demo Children's Hospital", "hospital", "Hubballi", "Vidyanagar", "0836-000-0001"],
  ["Hubballi Demo Blood Centre", "blood_bank", "Hubballi", "Keshwapur", "0836-000-0002"],
  ["Rapid Demo Ambulance", "ambulance", "Hubballi", "Gokul Road", "0836-000-0003"],
  ["Hillside Demo Hospital", "hospital", "Dharwad", "Saptapur", "0836-100-0001"],
  ["Dharwad Demo Blood Bank", "blood_bank", "Dharwad", "Kalyan Nagar", "0836-100-0002"],
  ["Greenfield Demo Medical Centre", "hospital", "Bengaluru", "Jayanagar", "080-0000-0001"],
  ["Bengaluru Demo Blood Bank", "blood_bank", "Bengaluru", "Koramangala", "080-0000-0002"],
  ["Metro Demo Ambulance", "ambulance", "Bengaluru", "Indiranagar", "080-0000-0003"],
  ["Citycare Demo Hospital", "hospital", "Pune", "Kothrud", "020-0000-0001"],
  ["Pune Demo Blood Bank", "blood_bank", "Pune", "Shivajinagar", "020-0000-0002"],
  ["Lifeline Demo Ambulance", "ambulance", "Pune", "Hadapsar", "020-0000-0003"],
];
