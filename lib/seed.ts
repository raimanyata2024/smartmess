import type { DB, Dish, InventoryItem, Slot, User, Txn, Scan, Settings } from "./types";
import { SLOTS } from "./types";
import { hashPassword, id } from "./crypto";
import { PHOTO_LIBRARY, matchPhoto } from "./image-library";
import { addDays, dateKey, hm, isoAt, minutesOfDay, today, weekday } from "./time";

/* Deterministic PRNG so every fresh install gets the same demo history. */
function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const DEFAULT_SETTINGS: Settings = {
  messName: "Central Mess Hall 1",
  mealPrices: { breakfast: 40, lunch: 70, snacks: 30, dinner: 70 },
  skipRebate: { breakfast: 30, lunch: 55, snacks: 20, dinner: 55 },
  monthlyPlanPrice: 5200,
  slots: {
    breakfast: { start: "07:30", end: "09:30", cutoff: "06:00" },
    lunch: { start: "12:30", end: "14:30", cutoff: "10:00" },
    snacks: { start: "16:30", end: "18:00", cutoff: "15:30" },
    dinner: { start: "19:30", end: "21:45", cutoff: "17:00" },
  },
  escalationHours: 48,
  qrWindowSeconds: 30,
};

const INVENTORY: InventoryItem[] = [
  { id: "inv_rice", name: "Basmati / Sona Rice", unit: "kg", qty: 140, minQty: 80, costPerUnit: 62, category: "Grains" },
  { id: "inv_atta", name: "Wheat Atta", unit: "kg", qty: 95, minQty: 60, costPerUnit: 38, category: "Grains" },
  { id: "inv_dal", name: "Toor / Moong Dal", unit: "kg", qty: 28, minQty: 35, costPerUnit: 128, category: "Pulses" },
  { id: "inv_chana", name: "Kabuli Chana", unit: "kg", qty: 18, minQty: 10, costPerUnit: 110, category: "Pulses" },
  { id: "inv_rava", name: "Rava / Sooji", unit: "kg", qty: 22, minQty: 12, costPerUnit: 44, category: "Grains" },
  { id: "inv_besan", name: "Besan", unit: "kg", qty: 9, minQty: 10, costPerUnit: 92, category: "Grains" },
  { id: "inv_oil", name: "Sunflower Oil", unit: "L", qty: 48, minQty: 30, costPerUnit: 145, category: "Oils" },
  { id: "inv_onion", name: "Onion", unit: "kg", qty: 60, minQty: 40, costPerUnit: 34, category: "Vegetables" },
  { id: "inv_tomato", name: "Tomato", unit: "kg", qty: 24, minQty: 30, costPerUnit: 28, category: "Vegetables" },
  { id: "inv_potato", name: "Potato", unit: "kg", qty: 75, minQty: 40, costPerUnit: 30, category: "Vegetables" },
  { id: "inv_veg", name: "Mixed Vegetables", unit: "kg", qty: 35, minQty: 25, costPerUnit: 45, category: "Vegetables" },
  { id: "inv_paneer", name: "Paneer", unit: "kg", qty: 8, minQty: 10, costPerUnit: 360, category: "Dairy" },
  { id: "inv_milk", name: "Milk", unit: "L", qty: 70, minQty: 50, costPerUnit: 56, category: "Dairy" },
  { id: "inv_curd", name: "Curd", unit: "kg", qty: 30, minQty: 20, costPerUnit: 70, category: "Dairy" },
  { id: "inv_chicken", name: "Chicken", unit: "kg", qty: 26, minQty: 20, costPerUnit: 240, category: "Meat & Eggs" },
  { id: "inv_eggs", name: "Eggs", unit: "pcs", qty: 420, minQty: 300, costPerUnit: 6.5, category: "Meat & Eggs" },
  { id: "inv_tea", name: "Tea Powder", unit: "kg", qty: 4, minQty: 3, costPerUnit: 480, category: "Beverages" },
  { id: "inv_sugar", name: "Sugar", unit: "kg", qty: 32, minQty: 20, costPerUnit: 44, category: "Staples" },
];

const D = (
  idx: string, name: string, emoji: string, veg: boolean, kcal: number, protein: number,
  description: string, ingredients: [string, number][],
): Dish => ({ id: "dish_" + idx, name, emoji, veg, kcal, protein, description, ingredients: ingredients.map(([itemId, perPlate]) => ({ itemId: "inv_" + itemId, perPlate })) });

const DISHES: Dish[] = [
  D("idli", "Idli with Sambar & Chutney", "🍚", true, 140, 6, "Soft steamed rice cakes with drumstick sambar and coconut chutney.", [["rice", 0.08], ["dal", 0.03], ["veg", 0.03], ["oil", 0.005]]),
  D("dosa", "Crispy Masala Dosa", "🥞", true, 240, 7, "Thin fermented crepe with tempered potato masala and chutneys.", [["rice", 0.09], ["dal", 0.02], ["potato", 0.08], ["oil", 0.015], ["onion", 0.02]]),
  D("poha", "Kanda Poha", "🍛", true, 210, 5, "Flattened rice tossed with onion, peanuts, curry leaves and lemon.", [["rice", 0.07], ["onion", 0.03], ["oil", 0.01], ["potato", 0.03]]),
  D("upma", "Ven Pongal with Sambar", "🥣", true, 230, 7, "Soft rice-moong pongal tempered with pepper, cumin, cashew and ghee.", [["rava", 0.08], ["veg", 0.04], ["oil", 0.012], ["onion", 0.02]]),
  D("paratha", "Aloo Paratha with Curd", "🫓", true, 320, 8, "Whole-wheat flatbread stuffed with spiced potato, served with curd.", [["atta", 0.1], ["potato", 0.08], ["curd", 0.06], ["oil", 0.012]]),
  D("poori", "Poori with Potato Sagu", "🫓", true, 340, 7, "Puffed fried bread with a mild potato curry.", [["atta", 0.09], ["potato", 0.08], ["oil", 0.025]]),
  D("eggbhurji", "Upma with Boiled Eggs", "🍳", false, 300, 16, "Vegetable rava upma served with two masala boiled eggs.", [["eggs", 2], ["onion", 0.03], ["tomato", 0.03], ["oil", 0.008]]),
  D("rice_sambar", "Steamed Rice + Sambar + Poriyal", "🍛", true, 380, 11, "Rice with lentil-vegetable sambar and a dry vegetable side.", [["rice", 0.14], ["dal", 0.04], ["veg", 0.08], ["oil", 0.01]]),
  D("rajma", "Dal Tadka & Steamed Rice", "🍲", true, 400, 14, "Yellow dal with garlic-cumin tempering over steamed rice.", [["rice", 0.13], ["dal", 0.06], ["onion", 0.03], ["tomato", 0.04], ["oil", 0.01]]),
  D("chole", "Chole with Jeera Rice", "🍲", true, 430, 14, "Punjabi chickpea curry with cumin rice.", [["rice", 0.12], ["chana", 0.07], ["onion", 0.03], ["tomato", 0.04], ["oil", 0.012]]),
  D("biryani", "Chicken Dum Biryani", "🍗", false, 540, 32, "Layered basmati and marinated chicken with raita.", [["rice", 0.15], ["chicken", 0.14], ["onion", 0.05], ["curd", 0.05], ["oil", 0.02]]),
  D("vegbiryani", "Vegetable Pulav with Raita", "🍛", true, 420, 10, "Basmati cooked with peas, carrots, beans and whole spices.", [["rice", 0.15], ["veg", 0.1], ["curd", 0.05], ["oil", 0.015]]),
  D("dal_rice", "Dal Tadka, Rice & Roti", "🍛", true, 410, 14, "Yellow dal with garlic tempering, rice and two rotis.", [["rice", 0.1], ["atta", 0.06], ["dal", 0.06], ["oil", 0.01]]),
  D("curdrice", "Curd Rice & Pickle", "🥣", true, 260, 9, "Cool tempered curd rice with pomegranate and pickle.", [["rice", 0.1], ["curd", 0.12], ["oil", 0.004]]),
  D("chickencurry", "Chicken Curry & Rice", "🍗", false, 470, 28, "Home-style chicken curry with steamed rice and roti.", [["rice", 0.12], ["chicken", 0.13], ["onion", 0.05], ["tomato", 0.04], ["oil", 0.015]]),
  D("samosa", "Samosa & Masala Chai", "🥟", true, 260, 5, "Crisp pastry with spiced potato and peas, with tea.", [["atta", 0.04], ["potato", 0.06], ["oil", 0.02], ["tea", 0.003], ["milk", 0.08], ["sugar", 0.01]]),
  D("bonda", "Aloo Bonda & Coffee", "🧆", true, 230, 4, "Besan-coated potato fritters with filter coffee.", [["besan", 0.04], ["potato", 0.06], ["oil", 0.02], ["milk", 0.08], ["sugar", 0.01]]),
  D("pakora", "Masala Corn Chaat & Tea", "🌽", true, 200, 5, "Sweet corn tossed with onion, lemon and chaat masala, with ginger tea.", [["besan", 0.05], ["onion", 0.06], ["oil", 0.02], ["tea", 0.003], ["milk", 0.08]]),
  D("sandwich", "Veg Cutlet & Ketchup", "🥔", true, 240, 6, "Crisp shallow-fried potato and vegetable cutlets.", [["veg", 0.05], ["potato", 0.04], ["oil", 0.005]]),
  D("chicken65", "Chicken 65 & Tea", "🍗", false, 340, 26, "Kashmiri chilli chicken bites with curry leaves.", [["chicken", 0.1], ["oil", 0.02], ["tea", 0.003], ["milk", 0.08]]),
  D("paneer", "Paneer Butter Masala & Naan", "🧀", true, 460, 19, "Paneer in tomato-cashew gravy with soft naan.", [["paneer", 0.08], ["atta", 0.1], ["tomato", 0.06], ["milk", 0.03], ["oil", 0.015]]),
  D("chapati_dal", "Chapati, Dal & Mix Veg", "🫓", true, 380, 13, "Three chapatis with dal and seasonal mixed vegetables.", [["atta", 0.1], ["dal", 0.05], ["veg", 0.08], ["oil", 0.01]]),
  D("eggcurry", "Egg Curry & Rice", "🥚", false, 430, 18, "Boiled eggs in onion-tomato masala with rice.", [["eggs", 2], ["rice", 0.12], ["onion", 0.04], ["tomato", 0.04], ["oil", 0.012]]),
  D("friedrice", "Veg Fried Rice & Manchurian", "🍜", true, 450, 9, "Wok-tossed rice with vegetable manchurian.", [["rice", 0.13], ["veg", 0.1], ["oil", 0.02]]),
  D("aloo_gobi", "Roti & Mixed Vegetable Curry", "🥘", true, 390, 11, "Phulkas with a home-style mixed vegetable curry.", [["atta", 0.1], ["potato", 0.06], ["veg", 0.06], ["dal", 0.04], ["oil", 0.012]]),
  D("khichdi", "Dal Khichdi & Kadhi", "🍲", true, 360, 12, "Comforting rice-lentil khichdi with besan kadhi.", [["rice", 0.09], ["dal", 0.05], ["besan", 0.02], ["curd", 0.06], ["oil", 0.01]]),
  D("gulab", "Gulab Jamun (Sweet)", "🍡", true, 280, 5, "Saturday dessert — soft dumplings in cardamom syrup.", [["milk", 0.05], ["sugar", 0.04], ["oil", 0.01]]),
];

/** Dish photos (from the MessMap reference project's public/images/dishes). */
const IMAGES: Record<string, string> = {
  idli: "idli", dosa: "masala_dosa", poha: "poha", upma: "pongal", paratha: "aloo_paratha", poori: "poori",
  eggbhurji: "upma", rice_sambar: "rice_sambar", rajma: "dal_rice", chole: "chole", biryani: "chicken_biryani",
  vegbiryani: "veg_pulav", dal_rice: "dal_rice", curdrice: "curd_rice", chickencurry: "chicken_curry", samosa: "samosa",
  bonda: "aloo_bonda", pakora: "corn_chat", sandwich: "veg_cutlet", chicken65: "chicken_65", paneer: "paneer_naan",
  chapati_dal: "chapati_dal", eggcurry: "egg_curry", friedrice: "veg_fried_rice", aloo_gobi: "aloo_gobhi", khichdi: "dal_rice",
};
for (const d of DISHES) {
  const f = IMAGES[d.id.replace("dish_", "")];
  if (f) d.image = `/images/dishes/${f}.jpg`;
  else d.image = matchPhoto(d.name, PHOTO_LIBRARY)?.url;
}

/** Weekly rotation [breakfast, lunch, snacks, dinner] indexed by weekday (0 = Sunday). */
const ROTATION: string[][] = [
  ["poori", "biryani", "chicken65", "paneer"],
  ["idli", "rice_sambar", "samosa", "chapati_dal"],
  ["dosa", "curdrice", "bonda", "paneer"],
  ["upma", "rajma", "pakora", "eggcurry"],
  ["poha", "chickencurry", "sandwich", "aloo_gobi"],
  ["paratha", "chole", "chicken65", "friedrice"],
  ["eggbhurji", "vegbiryani", "samosa", "khichdi"],
];

const FIRST = ["Aarav", "Priya", "Rohan", "Ananya", "Vikram", "Sneha", "Karthik", "Meera", "Arjun", "Divya", "Rahul", "Ishita", "Nikhil", "Pooja", "Siddharth", "Kavya", "Aditya", "Riya", "Varun", "Neha", "Harsh", "Tanvi", "Manish", "Shreya", "Yash", "Aditi", "Kunal", "Nandini", "Pranav", "Sakshi", "Gautam", "Lakshmi", "Omkar", "Bhavana", "Tejas", "Pallavi", "Abhishek", "Swati", "Rajat", "Kritika"];
const LAST = ["Sharma", "Iyer", "Reddy", "Nair", "Kulkarni", "Patel", "Gupta", "Menon", "Rao", "Joshi", "Das", "Hegde", "Singh", "Bhat", "Verma"];

export function buildSeed(): DB {
  const rand = rng(20261208);
  const pick = <T,>(a: T[]) => a[Math.floor(rand() * a.length)];
  const now = new Date();
  const T = today();
  const nowMin = minutesOfDay(now);
  const settings = structuredClone(DEFAULT_SETTINGS);
  const HISTORY_DAYS = 35;
  const monthStart = T.slice(0, 8) + "01";
  const monthEnd = addDays(addDays(monthStart, 32).slice(0, 8) + "01", -1);

  const demoHash = hashPassword("student123");
  const commonHash = hashPassword("password123");
  const users: User[] = [
    { id: "u_admin", name: "Raghav Rao", email: "admin@campus.edu", passwordHash: hashPassword("admin123"), role: "admin", plan: "payg", wallet: 0, qrSecret: id(), diet: "veg", createdAt: isoAt(addDays(T, -120), 600), phone: "+91 98450 00001" },
    { id: "u_warden", name: "Dr. Shalini Menon", email: "warden@campus.edu", passwordHash: hashPassword("warden123"), role: "warden", plan: "payg", wallet: 0, qrSecret: id(), diet: "veg", createdAt: isoAt(addDays(T, -120), 600), phone: "+91 98450 00002" },
  ];
  for (let i = 0; i < 40; i++) {
    const first = FIRST[i];
    const last = i === 0 ? "Sharma" : i === 1 ? "Iyer" : pick(LAST);
    const monthly = i === 1 || (i !== 0 && rand() < 0.55);
    users.push({
      id: `u_s${String(i + 1).padStart(2, "0")}`,
      name: `${first} ${last}`,
      email: i === 0 ? "aarav@campus.edu" : i === 1 ? "priya@campus.edu" : `${first.toLowerCase()}.${last.toLowerCase()}@campus.edu`,
      passwordHash: i < 2 ? demoHash : commonHash,
      role: "student",
      rollNo: `2024CS${String(i + 1).padStart(3, "0")}`,
      hostel: `Block ${"ABCD"[i % 4]}`,
      room: String(100 + ((i * 7) % 60) + 1),
      plan: monthly ? "monthly" : "payg",
      planValidUntil: monthly ? monthEnd : undefined,
      wallet: 0,
      qrSecret: id(),
      diet: rand() < 0.6 ? "veg" : "nonveg",
      createdAt: isoAt(addDays(T, -HISTORY_DAYS - 10), 600),
    });
  }
  const students = users.filter((u) => u.role === "student");

  // Menu: history + 7 days ahead
  const menu = [] as DB["menu"];
  for (let d = -HISTORY_DAYS; d <= 7; d++) {
    const date = addDays(T, d);
    const rot = ROTATION[weekday(date)];
    SLOTS.forEach((slot, i) =>
      menu.push({ id: id("m_"), date, slot, dishId: "dish_" + rot[i], special: weekday(date) === 0 && slot === "lunch" }),
    );
  }
  const dishFor = (date: string, slot: Slot) => menu.find((m) => m.date === date && m.slot === slot)!.dishId;

  const txns: Txn[] = [];
  const scans: Scan[] = [];
  const optOuts: DB["optOuts"] = [];
  const ratings: DB["ratings"] = [];
  const foodRecords: DB["foodRecords"] = [];
  const attendProb: Record<Slot, number> = { breakfast: 0.62, lunch: 0.84, snacks: 0.52, dinner: 0.86 };
  const peak: Record<Slot, number[]> = {
    breakfast: [0.42, 0.18], // peak position in window, spread
    lunch: [0.28, 0.16],
    snacks: [0.3, 0.22],
    dinner: [0.35, 0.2],
  };

  // Subscription purchases at start of each covered month
  for (const s of students.filter((u) => u.plan === "monthly")) {
    for (const m of [addDays(monthStart, -1).slice(0, 8) + "01", monthStart]) {
      if (m < addDays(T, -HISTORY_DAYS)) continue;
      txns.push({ id: id("t_"), userId: s.id, type: "subscription", amount: 0, paid: settings.monthlyPlanPrice, note: `Monthly plan ${m.slice(0, 7)} (all meals)`, at: isoAt(m, 9 * 60 + 5), method: rand() < 0.5 ? "UPI" : "Card" });
    }
  }
  // Initial top-ups for pay-per-meal students
  const bal: Record<string, number> = {};
  for (const s of students) {
    bal[s.id] = 0;
    if (s.plan === "payg") {
      const amt = s.id === "u_s01" ? 2000 : pick([1000, 1500, 2000]);
      bal[s.id] = amt;
      txns.push({ id: id("t_"), userId: s.id, type: "topup", amount: amt, paid: amt, note: "Wallet top-up via UPI", at: isoAt(addDays(T, -HISTORY_DAYS), 20 * 60), method: "UPI" });
    }
  }

  for (let d = -HISTORY_DAYS; d <= 0; d++) {
    const date = addDays(T, d);
    const wd = weekday(date);
    for (const slot of SLOTS) {
      const cfg = settings.slots[slot];
      const start = hm(cfg.start);
      const end = hm(cfg.end);
      if (d === 0 && start > nowMin) continue; // not served yet today
      let served = 0;
      for (const s of students) {
        let p = attendProb[slot];
        if ((wd === 0 || wd === 6) && slot === "breakfast") p -= 0.2;
        if (s.plan === "monthly") p += 0.06;
        if (rand() < 0.04) {
          const rebate = s.plan === "monthly" ? settings.skipRebate[slot] : 0;
          const o = { id: id("o_"), userId: s.id, date, slot, createdAt: isoAt(addDays(date, -1), 21 * 60), rebate } as DB["optOuts"][number];
          if (rebate) {
            const t: Txn = { id: id("t_"), userId: s.id, type: "rebate", amount: rebate, note: `Meal cancelled before cutoff — ${slot} ${date}`, at: o.createdAt };
            txns.push(t);
            o.rebateTxnId = t.id;
            bal[s.id] += rebate;
          }
          optOuts.push(o);
          continue;
        }
        if (rand() > p) continue;
        // arrival time: gaussian around the slot's peak
        const [pos, spread] = peak[slot];
        const g = (rand() + rand() + rand() - 1.5) / 1.5;
        let m = Math.round(start + (pos + g * spread * 1.7) * (end - start));
        m = Math.max(start, Math.min(end - 3, m));
        if (d === 0 && m > nowMin) continue;
        const price = settings.mealPrices[slot];
        let mode: Scan["mode"] = s.plan === "monthly" ? "plan" : "wallet";
        if (mode === "wallet" && bal[s.id] < price) {
          const amt = pick([500, 1000]);
          bal[s.id] += amt;
          txns.push({ id: id("t_"), userId: s.id, type: "topup", amount: amt, paid: amt, note: "Wallet top-up via UPI", at: isoAt(date, Math.max(0, start - 30)), method: pick(["UPI", "UPI", "Card", "NetBanking"]) });
        }
        const scan: Scan = { id: id("sc_"), userId: s.id, date, slot, at: isoAt(date, m), charge: mode === "wallet" ? price : 0, mode, scannedBy: "u_admin", gate: pick(["Gate 1", "Gate 2"]) };
        if (mode === "wallet") {
          const t: Txn = { id: id("t_"), userId: s.id, type: "meal", amount: -price, note: `${slot[0].toUpperCase() + slot.slice(1)} — ${DISHES.find((x) => x.id === dishFor(date, slot))!.name}`, at: scan.at, scanId: scan.id };
          txns.push(t);
          scan.txnId = t.id;
          bal[s.id] -= price;
        }
        scans.push(scan);
        served++;
        if (rand() < 0.22) {
          const dishId = dishFor(date, slot);
          const base = dishId === "dish_sandwich" ? 2.6 : dishId === "dish_khichdi" ? 3.0 : 4.2;
          const stars = Math.max(1, Math.min(5, Math.round(base + (rand() - 0.5) * 2)));
          ratings.push({ id: id("r_"), userId: s.id, date, slot, dishId, stars, comment: stars >= 4 ? pick(["Tasty and hot!", "Loved it", "Good portion size", "Well seasoned"]) : stars <= 2 ? pick(["Too oily", "Served cold", "Bland today", "Undercooked"]) : undefined, at: isoAt(date, m + 25) });
        }
      }
      if (d < 0 || end < nowMin) {
        const per = 0.42;
        const prepared = +(served * per * (1.08 + rand() * 0.18)).toFixed(1);
        const leftover = +(prepared - served * per * (0.97 + rand() * 0.05)).toFixed(1);
        foodRecords.push({ id: id("f_"), date, slot, preparedKg: prepared, leftoverKg: Math.max(0.3, leftover), served });
      }
    }
  }
  for (const s of students) s.wallet = Math.round(bal[s.id]);
  // demo student: make the balance look realistic
  const aarav = users.find((u) => u.id === "u_s01")!;
  if (aarav.wallet < 300) {
    const amt = 500;
    txns.push({ id: id("t_"), userId: aarav.id, type: "topup", amount: amt, paid: amt, note: "Wallet top-up via UPI", at: isoAt(addDays(T, -1), 21 * 60), method: "UPI" });
    aarav.wallet += amt;
  }

  // Complaints: a fresh one, one about to be escalated, one resolved, one billing dispute
  const aar = "u_s01";
  const complaints: DB["complaints"] = [
    { id: id("c_"), code: "C-104", userId: aar, category: "food_quality", title: "Chapatis were dry at dinner", body: "Rotis were hard and cold by 8:30 PM. Please keep them in insulated containers.", status: "in_progress", createdAt: isoAt(addDays(T, -1), 20 * 60 + 40), updatedAt: isoAt(T, 9 * 60), remarks: [{ by: "Raghav Rao", role: "admin", text: "Noted with the chef — insulated roti boxes ordered.", at: isoAt(T, 9 * 60) }] },
    { id: id("c_"), code: "C-103", userId: "u_s05", category: "hygiene", title: "Water cooler near Gate 2 not cleaned", body: "There is visible residue inside the cooler tap area.", status: "open", createdAt: isoAt(addDays(T, -3), 13 * 60 + 10), updatedAt: isoAt(addDays(T, -3), 13 * 60 + 10), remarks: [] },
    { id: id("c_"), code: "C-102", userId: aar, category: "hygiene", title: "Sanitizer dispenser empty", body: "Dispenser at the dining hall entrance is empty.", status: "resolved", createdAt: isoAt(addDays(T, -5), 12 * 60 + 50), updatedAt: isoAt(addDays(T, -5), 16 * 60), resolvedAt: isoAt(addDays(T, -5), 16 * 60), remarks: [{ by: "Raghav Rao", role: "admin", text: "Refilled; daily check added to the closing checklist.", at: isoAt(addDays(T, -5), 16 * 60) }] },
    { id: id("c_"), code: "C-101", userId: "u_s09", category: "service", title: "Long queue at lunch counter", body: "Only one counter was open at 1 PM on Monday.", status: "escalated", createdAt: isoAt(addDays(T, -6), 13 * 60 + 20), updatedAt: isoAt(addDays(T, -4), 13 * 60 + 20), escalatedAt: isoAt(addDays(T, -4), 13 * 60 + 20), remarks: [{ by: "System", role: "admin", text: "Not resolved within 48 hours — escalated to the warden.", at: isoAt(addDays(T, -4), 13 * 60 + 20) }] },
  ];

  // Expenses (staff, gas, utilities) + grocery purchases
  const expenses: DB["expenses"] = [];
  const stockMoves: DB["stockMoves"] = [];
  for (let d = -HISTORY_DAYS; d <= 0; d++) {
    const date = addDays(T, d);
    if (date.endsWith("-01")) {
      expenses.push({ id: id("e_"), date, category: "staff", amount: 168000, note: "Cooks & helpers salaries (12 staff)" });
      expenses.push({ id: id("e_"), date, category: "utilities", amount: 21500, note: "Electricity & water" });
    }
    if (weekday(date) === 1) expenses.push({ id: id("e_"), date, category: "gas", amount: 14200, note: "Commercial LPG cylinders ×8" });
    if (weekday(date) === 1 || weekday(date) === 4) {
      let total = 0;
      for (const it of INVENTORY) {
        const qty = Math.round(it.minQty * (0.45 + rand() * 0.3));
        const cost = Math.round(qty * it.costPerUnit);
        total += cost;
        stockMoves.push({ id: id("sm_"), itemId: it.id, delta: qty, reason: "purchase", cost, at: isoAt(date, 7 * 60), note: "Vendor delivery" });
      }
      expenses.push({ id: id("e_"), date, category: "groceries", amount: total, note: "Vegetables, grains, dairy & meat delivery" });
    }
    if (d === -12) expenses.push({ id: id("e_"), date, category: "maintenance", amount: 8600, note: "Dishwasher repair" });
  }

  const notifications: DB["notifications"] = [
    { id: id("n_"), userId: "all", title: "Next week's menu is out", body: "Sunday lunch: Chicken Dum Biryani. Saturday dessert night is back!", at: isoAt(addDays(T, -1), 18 * 60), readBy: [], kind: "menu" },
    { id: id("n_"), userId: aar, title: "Complaint C-104 in progress", body: "Mess committee replied: insulated roti boxes ordered.", at: isoAt(T, 9 * 60), readBy: [], kind: "complaint" },
    { id: id("n_"), userId: "all", title: "Cut queues: check 'Best time to go'", body: "Lunch is quietest after 1:50 PM most days.", at: isoAt(addDays(T, -2), 11 * 60), readBy: [], kind: "system" },
    { id: id("n_"), userId: "role:warden", title: "Complaint C-101 escalated", body: "'Long queue at lunch counter' was not resolved within 48 hours.", at: isoAt(addDays(T, -4), 13 * 60 + 20), readBy: [], kind: "complaint" },
  ];

  const audit: DB["audit"] = [
    { id: id("a_"), at: isoAt(addDays(T, -4), 13 * 60 + 20), actor: "System", action: "complaint.escalate", detail: "C-101 escalated to warden after 48h" },
    { id: id("a_"), at: isoAt(addDays(T, -1), 18 * 60), actor: "Raghav Rao", action: "menu.publish", detail: "Published menu for the next 7 days" },
  ];

  return {
    version: 2,
    users,
    settings,
    dishes: DISHES,
    menu,
    optOuts,
    scans,
    txns: txns.sort((a, b) => a.at.localeCompare(b.at)),
    ratings,
    complaints,
    notifications,
    inventory: structuredClone(INVENTORY),
    stockMoves,
    foodRecords,
    expenses,
    audit,
  };
}

export { dateKey };
