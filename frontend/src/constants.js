export const CATEGORIES = ["ID card", "Wallet", "Book", "Keys", "Water bottle", "Earphones", "Mobile phone", "Bag", "Watch", "Calculator", "Other"];
export const LOCATIONS = ["Library", "Canteen", "Main Building", "Laboratory", "Playground", "Parking Area", "Auditorium", "Hostel", "Other"];
export const MAX_IMAGES = 3;      // Firestore-stored photos: keep the total small
export const MAX_IMAGE_MB = 8;    // limit on the file picked; it is shrunk before saving
export const DEFAULT_EXPIRY_DAYS = 30; // becomes an admin setting in Phase 8
export const STATUS_LABEL = { pending: "Pending", under_review: "Under review", approved: "Approved", rejected: "Rejected", returned: "Returned" };
