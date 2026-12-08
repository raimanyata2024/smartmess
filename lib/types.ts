export type Role = "student" | "admin" | "warden";
export type Slot = "breakfast" | "lunch" | "snacks" | "dinner";
/** The four daily meals in serving order. */
export const SLOTS: Slot[] = ["breakfast", "lunch", "snacks", "dinner"];

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  rollNo?: string;
  hostel?: string;
  room?: string;
  phone?: string;
  /** monthly = subscription covers all meals, payg = each meal is charged to the wallet */
  plan: "monthly" | "payg";
  planValidUntil?: string; // YYYY-MM-DD
  wallet: number;
  /** per-student secret mixed into the rotating QR so a leaked token for one student can't be forged for another */
  qrSecret: string;
  /** bumped on password change so every older session cookie stops working */
  sessionVersion?: number;
  diet: "veg" | "nonveg";
  createdAt: string;
}

export interface SlotConfig {
  start: string; // HH:mm
  end: string;
  cutoff: string;
}

export interface Settings {
  messName: string;
  mealPrices: Record<Slot, number>;
  /** credited to a monthly subscriber's wallet when they cancel a meal before the cutoff */
  skipRebate: Record<Slot, number>;
  monthlyPlanPrice: number;
  slots: Record<Slot, SlotConfig>;
  escalationHours: number;
  qrWindowSeconds: number;
}

export interface Dish {
  id: string;
  name: string;
  description: string;
  veg: boolean;
  kcal: number;
  protein: number;
  emoji: string;
  /** photo URL: an Unsplash library photo or an uploaded one under /api/uploads */
  image?: string;
  /** grams (or ml / pieces, matching the inventory unit) of each item per plate */
  ingredients: { itemId: string; perPlate: number }[];
}

export interface MenuEntry {
  id: string;
  date: string; // YYYY-MM-DD
  slot: Slot;
  dishId: string;
  special?: boolean;
}

export interface OptOut {
  id: string;
  userId: string;
  date: string;
  slot: Slot;
  createdAt: string;
  rebate: number;
  rebateTxnId?: string;
}

export interface Scan {
  id: string;
  userId: string;
  date: string;
  slot: Slot;
  at: string; // ISO
  charge: number;
  mode: "plan" | "wallet";
  scannedBy: string;
  txnId?: string;
  gate: string;
}

export type TxnType = "topup" | "meal" | "rebate" | "subscription" | "dispute_refund" | "guest_meal" | "guest_refund";
export interface Txn {
  id: string;
  userId: string;
  type: TxnType;
  amount: number; // + credit to wallet, - debit from wallet (subscription is paid online, recorded as 0 wallet impact with `paid`)
  paid?: number; // money received by the mess from outside (top-ups, subscription purchases)
  note: string;
  at: string;
  method?: string;
  scanId?: string;
}

export interface Rating {
  id: string;
  userId: string;
  date: string;
  slot: Slot;
  dishId: string;
  stars: number;
  comment?: string;
  at: string;
}

export type ComplaintStatus = "open" | "in_progress" | "resolved" | "escalated";
export type ComplaintCategory = "food_quality" | "hygiene" | "service" | "billing_dispute" | "timing" | "other";

export type Priority = "critical" | "high" | "normal" | "low";

/** Result of complaint triage (Gemini or the keyword fallback). */
export interface Triage {
  priority: Priority;
  /** possible health/safety risk: the warden is alerted immediately */
  safety: boolean;
  summary: string;
  /** draft for staff; never sent automatically */
  suggestedReply: string;
  reason: string;
  source: "gemini" | "rules";
  /** what each layer proposed, so staff can see how the final priority was reached */
  trail?: TriageTrail;
}

export interface TriageTrail {
  /** priority from the keyword safety check (always runs) */
  rules: Priority;
  rulesReason: string;
  /** priority Gemini proposed; absent when Gemini was unavailable or its answer was rejected */
  ai?: Priority;
  /** true when the safety floor raised Gemini's priority */
  overridden: boolean;
}

/** Weekly mess report shown to the admin and warden. */
export interface MessReport {
  id: string;
  weekEnding: string;
  generatedAt: string;
  generatedBy: string;
  source: "gemini" | "rules";
  headline: string;
  wins: string[];
  concerns: string[];
  actions: string[];
  studentVoice: string;
  facts: Record<string, number | string>;
}

/** A prepaid meal a student books for a visitor (parent, friend). Single use, for one meal. */
export interface GuestPass {
  id: string;
  hostId: string;
  guestName: string;
  date: string;
  slot: Slot;
  price: number;
  status: "booked" | "used" | "cancelled";
  createdAt: string;
  usedAt?: string;
  txnId?: string;
}

export interface Complaint {
  id: string;
  code: string;
  userId: string;
  category: ComplaintCategory;
  title: string;
  body: string;
  status: ComplaintStatus;
  createdAt: string;
  updatedAt: string;
  escalatedAt?: string;
  resolvedAt?: string;
  scanId?: string;
  refunded?: number;
  remarks: { by: string; role: Role; text: string; at: string }[];
  triage?: Triage;
}

export interface Notification {
  id: string;
  userId: string | "all" | "role:admin" | "role:warden";
  title: string;
  body: string;
  at: string;
  readBy: string[];
  kind: "menu" | "wallet" | "complaint" | "system" | "meal";
}

export interface InventoryItem {
  id: string;
  name: string;
  unit: "kg" | "L" | "pcs";
  qty: number;
  minQty: number;
  costPerUnit: number;
  category: string;
}

export interface StockMove {
  id: string;
  itemId: string;
  delta: number;
  reason: "purchase" | "consumed" | "wasted" | "adjust";
  cost: number;
  at: string;
  note?: string;
}

export interface FoodRecord {
  id: string;
  date: string;
  slot: Slot;
  preparedKg: number;
  leftoverKg: number;
  served: number;
}

export interface Expense {
  id: string;
  date: string;
  category: "groceries" | "staff" | "utilities" | "maintenance" | "gas" | "other";
  amount: number;
  note: string;
}

export interface AuditEntry {
  id: string;
  at: string;
  actor: string;
  action: string;
  detail: string;
}

export interface DB {
  version: number;
  users: User[];
  settings: Settings;
  dishes: Dish[];
  menu: MenuEntry[];
  optOuts: OptOut[];
  scans: Scan[];
  txns: Txn[];
  ratings: Rating[];
  complaints: Complaint[];
  notifications: Notification[];
  inventory: InventoryItem[];
  stockMoves: StockMove[];
  foodRecords: FoodRecord[];
  expenses: Expense[];
  audit: AuditEntry[];
  /** photos uploaded by the admin; added to the library for future matching */
  photos?: { url: string; label: string; tags: string[]; source: "upload" }[];
  reports?: MessReport[];
  guestPasses?: GuestPass[];
}
