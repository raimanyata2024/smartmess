/** Static demo data: settings, stock items, dishes with recipes and photos, the weekly menu rotation and student names. */
import type { Dish, InventoryItem, Settings } from "../types";
import { PHOTOS, PHOTO_LIBRARY, matchPhoto } from "../image-library";

/* Deterministic PRNG so every fresh install gets the same demo history. */
export function rng(seed: number) {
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

// prettier-ignore
export const INVENTORY: InventoryItem[] = [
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

/** [id, name, emoji, veg, kcal, protein (g), description, [stock item, kg or units per plate][]] */
type DishRow = [string, string, string, boolean, number, number, string, [string, number][]];
const toDish = ([idx, name, emoji, veg, kcal, protein, description, ingredients]: DishRow): Dish => ({
  id: "dish_" + idx,
  name,
  emoji,
  veg,
  kcal,
  protein,
  description,
  ingredients: ingredients.map(([itemId, perPlate]) => ({ itemId: "inv_" + itemId, perPlate })),
});

// prettier-ignore
const DISH_ROWS: DishRow[] = [
  ["idli", "Idli with Sambar & Chutney", "🍚", true, 140, 6, "Soft steamed rice cakes with drumstick sambar and coconut chutney.", [["rice", 0.08], ["dal", 0.03], ["veg", 0.03], ["oil", 0.005]]],
  ["dosa", "Crispy Masala Dosa", "🥞", true, 240, 7, "Thin fermented crepe with tempered potato masala and chutneys.", [["rice", 0.09], ["dal", 0.02], ["potato", 0.08], ["oil", 0.015], ["onion", 0.02]]],
  ["poha", "Kanda Poha", "🍛", true, 210, 5, "Flattened rice tossed with onion, peanuts, curry leaves and lemon.", [["rice", 0.07], ["onion", 0.03], ["oil", 0.01], ["potato", 0.03]]],
  ["upma", "Ven Pongal with Sambar", "🥣", true, 230, 7, "Soft rice-moong pongal tempered with pepper, cumin, cashew and ghee.", [["rava", 0.08], ["veg", 0.04], ["oil", 0.012], ["onion", 0.02]]],
  ["paratha", "Aloo Paratha with Curd", "🫓", true, 320, 8, "Whole-wheat flatbread stuffed with spiced potato, served with curd.", [["atta", 0.1], ["potato", 0.08], ["curd", 0.06], ["oil", 0.012]]],
  ["poori", "Poori with Potato Sagu", "🫓", true, 340, 7, "Puffed fried bread with a mild potato curry.", [["atta", 0.09], ["potato", 0.08], ["oil", 0.025]]],
  ["eggbhurji", "Upma with Boiled Eggs", "🍳", false, 300, 16, "Vegetable rava upma served with two masala boiled eggs.", [["eggs", 2], ["onion", 0.03], ["tomato", 0.03], ["oil", 0.008]]],
  ["rice_sambar", "Steamed Rice + Sambar + Poriyal", "🍛", true, 380, 11, "Rice with lentil-vegetable sambar and a dry vegetable side.", [["rice", 0.14], ["dal", 0.04], ["veg", 0.08], ["oil", 0.01]]],
  ["rajma", "Dal Tadka & Steamed Rice", "🍲", true, 400, 14, "Yellow dal with garlic-cumin tempering over steamed rice.", [["rice", 0.13], ["dal", 0.06], ["onion", 0.03], ["tomato", 0.04], ["oil", 0.01]]],
  ["chole", "Chole with Jeera Rice", "🍲", true, 430, 14, "Punjabi chickpea curry with cumin rice.", [["rice", 0.12], ["chana", 0.07], ["onion", 0.03], ["tomato", 0.04], ["oil", 0.012]]],
  ["biryani", "Chicken Dum Biryani", "🍗", false, 540, 32, "Layered basmati and marinated chicken with raita.", [["rice", 0.15], ["chicken", 0.14], ["onion", 0.05], ["curd", 0.05], ["oil", 0.02]]],
  ["vegbiryani", "Vegetable Pulav with Raita", "🍛", true, 420, 10, "Basmati cooked with peas, carrots, beans and whole spices.", [["rice", 0.15], ["veg", 0.1], ["curd", 0.05], ["oil", 0.015]]],
  ["dal_rice", "Dal Tadka, Rice & Roti", "🍛", true, 410, 14, "Yellow dal with garlic tempering, rice and two rotis.", [["rice", 0.1], ["atta", 0.06], ["dal", 0.06], ["oil", 0.01]]],
  ["curdrice", "Curd Rice & Pickle", "🥣", true, 260, 9, "Cool tempered curd rice with pomegranate and pickle.", [["rice", 0.1], ["curd", 0.12], ["oil", 0.004]]],
  ["chickencurry", "Chicken Curry & Rice", "🍗", false, 470, 28, "Home-style chicken curry with steamed rice and roti.", [["rice", 0.12], ["chicken", 0.13], ["onion", 0.05], ["tomato", 0.04], ["oil", 0.015]]],
  ["samosa", "Samosa & Masala Chai", "🥟", true, 260, 5, "Crisp pastry with spiced potato and peas, with tea.", [["atta", 0.04], ["potato", 0.06], ["oil", 0.02], ["tea", 0.003], ["milk", 0.08], ["sugar", 0.01]]],
  ["bonda", "Aloo Bonda & Coffee", "🧆", true, 230, 4, "Besan-coated potato fritters with filter coffee.", [["besan", 0.04], ["potato", 0.06], ["oil", 0.02], ["milk", 0.08], ["sugar", 0.01]]],
  ["pakora", "Masala Corn Chaat & Tea", "🌽", true, 200, 5, "Sweet corn tossed with onion, lemon and chaat masala, with ginger tea.", [["besan", 0.05], ["onion", 0.06], ["oil", 0.02], ["tea", 0.003], ["milk", 0.08]]],
  ["sandwich", "Veg Cutlet & Ketchup", "🥔", true, 240, 6, "Crisp shallow-fried potato and vegetable cutlets.", [["veg", 0.05], ["potato", 0.04], ["oil", 0.005]]],
  ["chicken65", "Chicken 65 & Tea", "🍗", false, 340, 26, "Kashmiri chilli chicken bites with curry leaves.", [["chicken", 0.1], ["oil", 0.02], ["tea", 0.003], ["milk", 0.08]]],
  ["paneer", "Paneer Butter Masala & Naan", "🧀", true, 460, 19, "Paneer in tomato-cashew gravy with soft naan.", [["paneer", 0.08], ["atta", 0.1], ["tomato", 0.06], ["milk", 0.03], ["oil", 0.015]]],
  ["chapati_dal", "Chapati, Dal & Mix Veg", "🫓", true, 380, 13, "Three chapatis with dal and seasonal mixed vegetables.", [["atta", 0.1], ["dal", 0.05], ["veg", 0.08], ["oil", 0.01]]],
  ["eggcurry", "Egg Curry & Rice", "🥚", false, 430, 18, "Boiled eggs in onion-tomato masala with rice.", [["eggs", 2], ["rice", 0.12], ["onion", 0.04], ["tomato", 0.04], ["oil", 0.012]]],
  ["friedrice", "Veg Fried Rice & Manchurian", "🍜", true, 450, 9, "Wok-tossed rice with vegetable manchurian.", [["rice", 0.13], ["veg", 0.1], ["oil", 0.02]]],
  ["aloo_gobi", "Roti & Mixed Vegetable Curry", "🥘", true, 390, 11, "Phulkas with a home-style mixed vegetable curry.", [["atta", 0.1], ["potato", 0.06], ["veg", 0.06], ["dal", 0.04], ["oil", 0.012]]],
  ["khichdi", "Dal Khichdi & Kadhi", "🍲", true, 360, 12, "Comforting rice-lentil khichdi with besan kadhi.", [["rice", 0.09], ["dal", 0.05], ["besan", 0.02], ["curd", 0.06], ["oil", 0.01]]],
  ["gulab", "Gulab Jamun (Sweet)", "🍡", true, 280, 5, "Saturday dessert — soft dumplings in cardamom syrup.", [["milk", 0.05], ["sugar", 0.04], ["oil", 0.01]]],
];

export const DISHES: Dish[] = DISH_ROWS.map(toDish);

/** Each seeded dish gets a hand-checked photo; new dishes are matched by name. */
// prettier-ignore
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
// prettier-ignore
export const ROTATION: string[][] = [
  ["poori", "biryani", "chicken65", "paneer"],
  ["idli", "rice_sambar", "samosa", "chapati_dal"],
  ["dosa", "curdrice", "bonda", "paneer"],
  ["upma", "rajma", "pakora", "eggcurry"],
  ["poha", "chickencurry", "sandwich", "aloo_gobi"],
  ["paratha", "chole", "chicken65", "friedrice"],
  ["eggbhurji", "vegbiryani", "samosa", "khichdi"],
];

// prettier-ignore
export const FIRST = ["Aarav", "Priya", "Rohan", "Ananya", "Vikram", "Sneha", "Karthik", "Meera", "Arjun", "Divya", "Rahul", "Ishita", "Nikhil", "Pooja", "Siddharth", "Kavya", "Aditya", "Riya", "Varun", "Neha", "Harsh", "Tanvi", "Manish", "Shreya", "Yash", "Aditi", "Kunal", "Nandini", "Pranav", "Sakshi", "Gautam", "Lakshmi", "Omkar", "Bhavana", "Tejas", "Pallavi", "Abhishek", "Swati", "Rajat", "Kritika"];
// prettier-ignore
export const LAST = ["Sharma", "Iyer", "Reddy", "Nair", "Kulkarni", "Patel", "Gupta", "Menon", "Rao", "Joshi", "Das", "Hegde", "Singh", "Bhat", "Verma"];
