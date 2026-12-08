import type { DB, Dish, InventoryItem, Slot, User, Txn, Scan, Settings } from "./types";
import { SLOTS } from "./types";
import { hashPassword, id } from "./crypto";
import { PHOTOS, PHOTO_LIBRARY, matchPhoto } from "./image-library";
import { ruleTriage } from "./logic/triage";
import { addDays, dateKey, hm, isoAt, minutesOfDay, prettyDate, today, weekday } from "./time";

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

/** Each seeded dish gets a hand-checked photo; new dishes are matched by name. */
const IMAGES: Record<string, keyof typeof PHOTOS> = {
  idli: "idli", dosa: "masala_dosa", poha: "poha", upma: "pongal", paratha: "aloo_paratha", poori: "poori",
  eggbhurji: "pongal", rice_sambar: "thali", rajma: "dal_rice", chole: "chole", biryani: "chicken_biryani",
  vegbiryani: "veg_biryani", dal_rice: "dal", curdrice: "curd", chickencurry: "chicken_curry", samosa: "samosa",
  bonda: "pakora", pakora: "chana_chaat", sandwich: "tikki", chicken65: "chicken_fry", paneer: "paneer_masala",
  chapati_dal: "roti", eggcurry: "egg_curry", friedrice: "fried_rice", aloo_gobi: "mixed_veg", khichdi: "khichdi",
  gulab: "gulab_jamun",
};
for (const d of DISHES) {
  const key = IMAGES[d.id.replace("dish_", "")];
  d.image = key ? PHOTOS[key].url : matchPhoto(d.name, PHOTO_LIBRARY)?.url;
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
      phone: (() => { const n = String(400000000 + (((i + 1) * 104729) % 599999999)); return `+91 9${n.slice(0, 4)} ${n.slice(4)}`; })(),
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

  // whole-day "mess leave" (went home / trip) for the demo students — no scans those days
  const LEAVE: Record<string, [number, number, string]> = { u_s02: [-17, -16, "Home for the weekend"], u_s01: [-10, -9, "Department trip"] };
  // kitchen issues per day, from what was actually served (inventory "consumed" log)
  const consumed: Record<string, Record<string, number>> = {};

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
        const leave = LEAVE[s.id];
        if (leave && d >= leave[0] && d <= leave[1]) {
          const rebate = s.plan === "monthly" ? settings.skipRebate[slot] : 0;
          const o = { id: id("o_"), userId: s.id, date, slot, createdAt: isoAt(addDays(T, leave[0] - 2), 19 * 60 + 15), rebate } as DB["optOuts"][number];
          if (rebate) {
            const t: Txn = { id: id("t_"), userId: s.id, type: "rebate", amount: rebate, note: `Mess leave (${leave[2]}) — ${slot} ${date}`, at: o.createdAt };
            txns.push(t);
            o.rebateTxnId = t.id;
            bal[s.id] += rebate;
          }
          optOuts.push(o);
          continue;
        }
        // habits the smart-suggestions model should pick up: Priya sleeps in on Saturdays, Aarav skips Friday snacks
        if ((s.id === "u_s02" && wd === 6 && slot === "breakfast") || (s.id === "u_s01" && wd === 5 && slot === "snacks")) continue;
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
        const mode: Scan["mode"] = s.plan === "monthly" ? "plan" : "wallet";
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
      if (served && d >= -10) {
        const dish = DISHES.find((x) => x.id === dishFor(date, slot))!;
        const day = (consumed[date] ??= {});
        for (const ing of dish.ingredients) day[ing.itemId] = (day[ing.itemId] || 0) + ing.perPlate * served;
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
  const aar = "u_s01";
  const pri = "u_s02";
  const userOf = (uid: string) => users.find((u) => u.id === uid)!;
  const at = (d: number, min: number) => isoAt(addDays(T, d), min);
  const ago = (h: number) => new Date(now.getTime() - h * 3600_000).toISOString();
  const cap1 = (s: string) => s[0].toUpperCase() + s.slice(1);

  // demo student: make the balance look realistic
  const aarav = userOf(aar);
  if (aarav.wallet < 300) {
    const amt = 500;
    txns.push({ id: id("t_"), userId: aar, type: "topup", amount: amt, paid: amt, note: "Wallet top-up via UPI", at: at(-1, 21 * 60), method: "UPI" });
    aarav.wallet += amt;
  }

  // Upcoming meal cancellations (shows rebates + "Skipped" in the menu)
  const futureSkip = (uid: string, d: number, slot: Slot, why: string, madeAt: string) => {
    const u = userOf(uid);
    const date = addDays(T, d);
    const rebate = u.plan === "monthly" ? settings.skipRebate[slot] : 0;
    const o = { id: id("o_"), userId: uid, date, slot, createdAt: madeAt, rebate } as DB["optOuts"][number];
    if (rebate) {
      const t: Txn = { id: id("t_"), userId: uid, type: "rebate", amount: rebate, note: `${why} — ${slot} ${date}`, at: madeAt };
      txns.push(t);
      o.rebateTxnId = t.id;
      u.wallet += rebate;
    }
    optOuts.push(o);
  };
  futureSkip(pri, 1, "breakfast", "Meal cancelled before cutoff", ago(3));
  for (const d of [4, 5]) for (const slot of ["lunch", "snacks", "dinner"] as Slot[]) futureSkip(pri, d, slot, "Mess leave (sister's wedding)", ago(20));
  futureSkip(aar, 2, "dinner", "Meal cancelled before cutoff", ago(6));
  futureSkip(aar, 3, "breakfast", "Meal cancelled before cutoff", ago(6));

  // Billing disputes linked to real scans: one upheld with a refund (Aarav), one waiting
  const mealTxn = (uid: string, fromDay: number, toDay: number) =>
    txns.find((t) => t.userId === uid && t.type === "meal" && t.at >= at(fromDay, 0) && t.at < at(toDay, 0));
  const aDisputed = mealTxn(aar, -8, -5);
  const otherPayg = students.find((s) => s.plan === "payg" && s.id !== aar && mealTxn(s.id, -1, 0));
  const pDisputed = otherPayg && mealTxn(otherPayg.id, -1, 0);

  type Draft = Omit<DB["complaints"][number], "code" | "id"> & { key: string };
  const C = (key: string, userId: string, category: Draft["category"], title: string, body: string, createdAt: string, status: Draft["status"], remarks: Draft["remarks"] = [], extra: Partial<Draft> = {}): Draft => ({
    key, userId, category, title, body, createdAt, status, remarks,
    updatedAt: remarks.length ? remarks[remarks.length - 1].at : createdAt,
    ...(status === "resolved" && remarks.length ? { resolvedAt: remarks[remarks.length - 1].at } : {}),
    ...extra,
  });
  const ADMIN = "Raghav Rao";
  const WARDEN = "Dr. Shalini Menon";
  const drafts: Draft[] = [
    C("queue", "u_s09", "service", "Long queue at lunch counter", "Only one counter was open at 1 PM on Monday; waited 25 minutes and was late for class.", at(-6, 13 * 60 + 20), "escalated",
      [{ by: "System", role: "admin", text: "Not resolved within 48 hours — escalated to the warden.", at: at(-4, 13 * 60 + 20) },
       { by: WARDEN, role: "warden", text: "Asked the mess to open Counter 2 from 12:45 to 1:45 PM. Will review the crowd chart next week.", at: at(-3, 11 * 60) }],
      { escalatedAt: at(-4, 13 * 60 + 20) }),
    C("cooler", "u_s05", "hygiene", "Water cooler near Gate 2 not cleaned", "There is visible residue inside the cooler tap area.", at(-3, 13 * 60 + 10), "open"),
    C("sanitizer", aar, "hygiene", "Sanitizer dispenser empty", "Dispenser at the dining hall entrance is empty.", at(-5, 12 * 60 + 50), "resolved",
      [{ by: ADMIN, role: "admin", text: "Refilled; daily check added to the closing checklist.", at: at(-5, 16 * 60) }]),
    C("roti", aar, "food_quality", "Chapatis were dry at dinner", "Rotis were hard and cold by 8:30 PM. Please keep them in insulated containers.", at(-1, 20 * 60 + 40), "in_progress",
      [{ by: ADMIN, role: "admin", text: "Noted with the chef — insulated roti boxes ordered.", at: at(0, Math.min(nowMin, 9 * 60)) }]),
    C("paneer", pri, "food_quality", "Paneer was undercooked at dinner", "Paneer cubes were raw inside and the gravy was too salty.", at(-12, 20 * 60 + 5), "resolved",
      [{ by: ADMIN, role: "admin", text: "Spoke to the cook; paneer is now pan-fried before it goes in the gravy and salt is checked before service.", at: at(-11, 10 * 60) },
       { by: "Priya Iyer", role: "student", text: "Much better this week, thanks!", at: at(-9, 21 * 60) }]),
    C("labs", pri, "timing", "Breakfast closes before lab students can come", "Tuesday/Thursday labs end at 9:20 and breakfast closes at 9:30 — there's no time to eat.", at(-2, 9 * 60 + 40), "in_progress",
      [{ by: ADMIN, role: "admin", text: "Trial from next week: breakfast counter stays open until 9:45 AM on Tue/Thu.", at: at(-1, 12 * 60) }]),
    C("hair", "u_s14", "hygiene", "Hair found in dal", "Found a hair in the dal at lunch. Staff should wear hair nets.", at(-15, 13 * 60 + 5), "resolved",
      [{ by: ADMIN, role: "admin", text: "Apologies. Hair nets and gloves are now mandatory at the serving counter; supervisor does a check before each meal.", at: at(-15, 17 * 60) }]),
    C("water", "u_s21", "hygiene", "Drinking water tastes odd", "Water from the RO unit near the wash area has a metallic taste since Monday.", at(-20, 8 * 60 + 30), "resolved",
      [{ by: "System", role: "admin", text: "Not resolved within 48 hours — escalated to the warden.", at: at(-18, 8 * 60 + 30) },
       { by: WARDEN, role: "warden", text: "Water sample tested at the campus lab; RO membrane replaced and quarterly servicing scheduled.", at: at(-17, 15 * 60) }],
      { escalatedAt: at(-18, 8 * 60 + 30) }),
    C("curd", "u_s07", "food_quality", "Curd was sour", "Curd served at lunch was sour — probably not refrigerated.", at(-9, 13 * 60 + 30), "resolved",
      [{ by: ADMIN, role: "admin", text: "Curd is now set daily and stored in the walk-in cooler; batch from that day discarded.", at: at(-9, 18 * 60) }]),
    C("snacks", "u_s11", "service", "Snacks ran out by 5:15 PM", "Samosas were over within 30 minutes of snacks opening.", at(-7, 17 * 60 + 20), "resolved",
      [{ by: ADMIN, role: "admin", text: "Snacks quantity now follows the headcount forecast (+5%). Thanks for flagging.", at: at(-6, 10 * 60) }]),
    C("fans", "u_s17", "other", "Fans not working on the B side of the hall", "Three ceiling fans near the B-side tables have been off for two days.", at(-1, 14 * 60), "in_progress",
      [{ by: ADMIN, role: "admin", text: "Electrician booked for tomorrow morning.", at: at(-1, 18 * 60) }]),
    C("plates", "u_s23", "hygiene", "Plates are not dried properly", "Plates are stacked wet and smell of detergent.", ago(40), "open"),
    C("insect", "u_s19", "food_quality", "Small insect in the sambar at breakfast", "Found a small black insect in my sambar bowl at the breakfast counter. Two friends at my table stopped eating too.", ago(2), "open"),
    C("nonveg", "u_s28", "food_quality", "More non-veg options on weekdays", "Only one non-veg dinner on weekdays — can we add egg at breakfast twice a week?", ago(3), "open"),
    C("upi", "u_s31", "other", "UPI top-up failed but money was debited", "Paid ₹500 via UPI on Friday night; bank shows debit but the wallet wasn't updated.", at(-4, 22 * 60 + 15), "resolved",
      [{ by: ADMIN, role: "admin", text: "Payment gateway confirmed the payment arrived late; ₹500 credited to the wallet.", at: at(-3, 11 * 60 + 30) }]),
  ];
  if (aDisputed) {
    drafts.push(C("dispute_a", aar, "billing_dispute", `Dispute: ${aDisputed.note}`, "I was in the lab during this meal and didn't eat — please check the scan.", isoAt(aDisputed.at.slice(0, 10), 22 * 60), "resolved",
      [{ by: ADMIN, role: "admin", text: "Gate 2 tablet was in test mode that evening and double-logged some passes. Charge refunded.", at: new Date(new Date(aDisputed.at).getTime() + 26 * 3600_000).toISOString() }],
      { scanId: aDisputed.scanId, refunded: -aDisputed.amount }));
  }
  if (otherPayg && pDisputed) {
    drafts.push(C("dispute_b", otherPayg.id, "billing_dispute", `Dispute: ${pDisputed.note}`, "I had cancelled this meal from the app, but I was still charged.", ago(5), "open", [], { scanId: pDisputed.scanId }));
  }
  drafts.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const complaints: DB["complaints"] = drafts.map((dr, i) => {
    const c = { ...dr, id: id("c_"), code: `C-${101 + i}`, triage: ruleTriage(dr.category, dr.title, dr.body) } as DB["complaints"][number] & { key?: string };
    delete c.key;
    return c;
  });
  const code = (key: string) => `C-${101 + drafts.findIndex((d) => d.key === key)}`;

  // the upheld dispute refunds the wallet
  const disputeA = drafts.find((d) => d.key === "dispute_a");
  if (disputeA && aDisputed) {
    txns.push({ id: id("t_"), userId: aar, type: "dispute_refund", amount: disputeA.refunded!, note: `Refund for disputed charge (${code("dispute_a")})`, at: disputeA.resolvedAt!, scanId: aDisputed.scanId });
    aarav.wallet += disputeA.refunded!;
  }
  // the UPI complaint was fixed with a manual credit
  const upi = drafts.find((d) => d.key === "upi")!;
  txns.push({ id: id("t_"), userId: "u_s31", type: "topup", amount: 500, paid: 500, note: "Wallet top-up via UPI (delayed confirmation)", at: upi.resolvedAt!, method: "UPI" });
  userOf("u_s31").wallet += 500;

  // Expenses (staff, gas, utilities) + grocery purchases
  const expenses: DB["expenses"] = [];
  const stockMoves: DB["stockMoves"] = [];
  for (let d = -HISTORY_DAYS; d <= 0; d++) {
    const date = addDays(T, d);
    if (d === -HISTORY_DAYS && !date.endsWith("-01")) {
      const first = date.slice(0, 8) + "01"; // bill dated before the history window still belongs to this month
      expenses.push({ id: id("e_"), date: first, category: "utilities", amount: 9800, note: "Electricity & water (previous month)" });
    }
    // sized for a 40-student mess: wages paid weekly, utilities billed monthly in arrears
    if (date.endsWith("-01")) expenses.push({ id: id("e_"), date, category: "utilities", amount: 9800, note: "Electricity & water (previous month)" });
    if (weekday(date) === 6) expenses.push({ id: id("e_"), date, category: "staff", amount: 13800, note: "Weekly wages — 2 cooks & 3 helpers" });
    if (weekday(date) === 1) expenses.push({ id: id("e_"), date, category: "gas", amount: 4800, note: "Commercial LPG cylinders ×3" });
    if (weekday(date) === 1 || weekday(date) === 4) {
      let total = 0;
      for (const it of INVENTORY) {
        const qty = Math.round(it.minQty * (0.17 + rand() * 0.1));
        const cost = Math.round(qty * it.costPerUnit);
        total += cost;
        stockMoves.push({ id: id("sm_"), itemId: it.id, delta: qty, reason: "purchase", cost, at: isoAt(date, 7 * 60), note: "Vendor delivery" });
      }
      expenses.push({ id: id("e_"), date, category: "groceries", amount: total, note: "Vegetables, grains, dairy & meat delivery" });
    }
    if (d === -12) expenses.push({ id: id("e_"), date, category: "maintenance", amount: 8600, note: "Dishwasher repair" });
    if (d === -17) expenses.push({ id: id("e_"), date, category: "maintenance", amount: 4200, note: "RO membrane replacement" });
    if (d === -20) expenses.push({ id: id("e_"), date, category: "other", amount: 3100, note: "Hair nets, gloves & aprons" });
    if (d === -1) expenses.push({ id: id("e_"), date, category: "other", amount: 2400, note: "Insulated roti boxes ×6" });
  }
  // daily kitchen issues (what was cooked) + a few spoilage write-offs
  for (const [date, items] of Object.entries(consumed)) {
    for (const [itemId, q] of Object.entries(items)) {
      const qty = Math.round(q * 10) / 10;
      if (qty > 0) stockMoves.push({ id: id("sm_"), itemId, delta: -qty, reason: "consumed", cost: 0, at: isoAt(date, 21 * 60 + 45), note: "Issued to kitchen" });
    }
  }
  const spoil = (d: number, itemId: string, qty: number, note: string) => {
    if (INVENTORY.some((i) => i.id === itemId)) stockMoves.push({ id: id("sm_"), itemId, delta: -qty, reason: "wasted", cost: 0, at: at(d, 8 * 60), note });
  };
  spoil(-9, "inv_curd", 6, "Curd batch discarded (sour)");
  spoil(-4, "inv_tomato", 3, "Spoiled in storage");
  spoil(-2, "inv_paneer", 1.5, "Past use-by date");

  const N = (userId: string, title: string, body: string, when: string, kind: DB["notifications"][number]["kind"], read = false): DB["notifications"][number] =>
    ({ id: id("n_"), userId, title, body, at: when, readBy: read ? [aar, pri] : [], kind });
  const lowRated = ratings.filter((r) => r.userId === aar).at(-1);
  const notifications: DB["notifications"] = [
    // broadcasts
    N("all", "Welcome to SmartMess", "Your meal pass, menu, wallet and complaints are now in one place. Show the live QR at the gate.", at(-34, 9 * 60), "system", true),
    N("all", "Water supply maintenance", "Sunday 6–8 AM: drinking water will be served from cans at the counter.", at(-21, 18 * 60), "system", true),
    N("all", "Hair nets & gloves now mandatory", "Following your feedback, all serving staff wear hair nets and gloves. Report any lapse in Complaints.", at(-15, 18 * 60), "system", true),
    N("all", "Monthly accounts published", `Last month's income, expenses and wastage are on the Mess Accounts page.`, at(-7, 19 * 60), "system", true),
    N("all", "Cut queues: check 'Best time to go'", "Lunch is quietest after 1:50 PM most days.", at(-2, 11 * 60), "system"),
    N("all", "Next week's menu is out", "Sunday lunch: Chicken Dum Biryani. Saturday dessert night is back!", at(-1, 18 * 60), "menu"),
    N("all", "Exam week: late-night tea counter", "From next Monday, tea & biscuits at the snacks counter from 10–11:30 PM.", ago(4), "system"),
    // Aarav (pay-per-meal)
    N(aar, "Wallet topped up", "₹500 added via UPI.", at(-1, 21 * 60 + 1), "wallet", true),
    ...(disputeA ? [N(aar, `Dispute ${code("dispute_a")} upheld`, `₹${disputeA.refunded} refunded to your wallet.`, disputeA.resolvedAt!, "wallet", true)] : []),
    N(aar, `Complaint ${code("sanitizer")} resolved`, "Dispenser refilled; daily check added.", at(-5, 16 * 60), "complaint", true),
    N(aar, `Complaint ${code("roti")} in progress`, "Mess committee replied: insulated roti boxes ordered.", at(0, Math.min(nowMin, 9 * 60)), "complaint"),
    N(aar, "Dinner cancelled", `You won't be counted or charged for dinner on ${prettyDate(addDays(T, 2))}.`, ago(6), "meal"),
    ...(lowRated ? [N(aar, "Thanks for rating", `Your ${lowRated.stars}★ for ${lowRated.slot} was shared with the kitchen.`, lowRated.at, "meal", true)] : []),
    // Priya (monthly plan)
    N(pri, "Monthly plan renewed", `This month's plan is active — all meals covered until ${prettyDate(monthEnd)}.`, at(Number(monthStart.slice(8)) - Number(T.slice(8)), 9 * 60 + 6), "wallet", true),
    N(pri, "Mess leave saved", `Lunch, snacks and dinner cancelled for ${prettyDate(addDays(T, 4))} and ${prettyDate(addDays(T, 5))}. ₹${2 * (settings.skipRebate.lunch + settings.skipRebate.snacks + settings.skipRebate.dinner)} rebate credited.`, ago(20), "wallet"),
    N(pri, "Rebate credited", `₹${settings.skipRebate.breakfast} for cancelling tomorrow's breakfast before the cutoff.`, ago(3), "wallet"),
    N(pri, `Complaint ${code("paneer")} resolved`, "Paneer is now pan-fried before it goes in the gravy.", at(-11, 10 * 60), "complaint", true),
    N(pri, `Complaint ${code("labs")} in progress`, "Trial: breakfast until 9:45 AM on Tue/Thu.", at(-1, 12 * 60), "complaint"),
    // staff
    N("role:warden", `Complaint ${code("queue")} escalated`, "'Long queue at lunch counter' was not resolved within 48 hours.", at(-4, 13 * 60 + 20), "complaint"),
    N("role:warden", `Complaint ${code("water")} escalated`, "'Drinking water tastes odd' was not resolved within 48 hours.", at(-18, 8 * 60 + 30), "complaint"),
    N("role:warden", `Food-safety alert ${code("insect")}`, "'Small insect in the sambar at breakfast' was flagged as a possible health risk and sent to you straight away.", ago(2), "complaint"),
    N("role:admin", `Food-safety alert ${code("insect")}`, "Possible health risk reported at breakfast. Check the batch and reply to the student.", ago(2), "complaint"),
    N("role:admin", "Low stock alert", "Some items are below minimum stock — check Inventory.", at(0, Math.min(nowMin, 7 * 60 + 30)), "system"),
  ];

  notifications.sort((a, b) => b.at.localeCompare(a.at)); // newest first, like notify()
  const audit: DB["audit"] = [];
  const A = (when: string, actor: string, action: string, detail: string) => audit.push({ id: id("a_"), at: when, actor, action, detail });
  for (let d = -HISTORY_DAYS; d <= 0; d++) if (weekday(addDays(T, d)) === 6) A(at(d, 18 * 60), ADMIN, "menu.publish", "Published menu for the next 7 days");
  for (const e of expenses) A(isoAt(e.date, 7 * 60 + 30), ADMIN, "expense.add", `${cap1(e.category)} ₹${e.amount.toLocaleString("en-IN")} — ${e.note}`);
  for (const c of complaints) {
    A(c.createdAt, userOf(c.userId).name, "complaint.create", `${c.code} ${c.title}`);
    for (const r of c.remarks) {
      if (r.by === "System") A(r.at, "System", "complaint.escalate", `${c.code} escalated to warden after 48h`);
      else if (r.role !== "student") A(r.at, r.by, c.status === "resolved" && r === c.remarks[c.remarks.length - 1] ? "complaint.resolve" : "complaint.update", `${c.code}: ${r.text}`);
    }
    if (c.refunded) A(c.resolvedAt!, ADMIN, "dispute.refund", `${c.code}: refunded ₹${c.refunded} to ${userOf(c.userId).name}`);
  }
  A(at(-25, 11 * 60), ADMIN, "settings.update", "Snacks price ₹25 → ₹30; snacks cancellation rebate ₹15 → ₹20");
  A(at(-14, 10 * 60), ADMIN, "settings.update", "Escalation SLA confirmed at 48 hours");
  for (const n of notifications.filter((x) => x.userId === "all")) A(n.at, ADMIN, "broadcast", n.title);
  audit.sort((a, b) => b.at.localeCompare(a.at)); // newest first, like audit()

  return {
    version: 5,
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
