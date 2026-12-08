// Photo library for dishes. Pure data + matching (no server imports) so the
// add-dish form can preview the auto-picked photo while the admin types.

export interface Photo {
  url: string;
  label: string;
  /** words/phrases that identify the dish; longer phrases win over shorter ones */
  tags: string[];
  source: "unsplash" | "upload";
}

/**
 * Full-resolution (up to 3840 px, 4K) photos from Unsplash, free to use under the Unsplash licence.
 * next/image fetches them once and serves each device a resized AVIF/WebP copy, so phones never
 * download the 4K original and the repository stays small.
 */
export const unsplash = (photoId: string) => `https://images.unsplash.com/photo-${photoId}?w=3840&q=85&fm=jpg&fit=max`;
const U = (photoId: string, label: string, tags: string[]): Photo => ({ url: unsplash(photoId), label, tags, source: "unsplash" });

/** Every photo was checked by eye against its label; tags describe what the picture actually shows. */
export const PHOTOS = {
  idli: U("1741376509166-cbd74b608f5a", "Idli with sambar & chutney", ["idli", "idly", "south indian breakfast"]),
  podi_idli: U("1788621879512-0aefb7a774ff", "Podi idli on banana leaf", ["podi idli", "rava idli", "mini idli"]),
  masala_dosa: U("1668236543090-82eba5ee5976", "Masala dosa with sambar & chutneys", [
    "masala dosa",
    "dosa",
    "dosai",
    "mysore masala dosa",
  ]),
  dosa_leaf: U("1694849789325-914b71ab4075", "Dosa on a banana leaf", ["set dosa", "neer dosa", "uttapam", "onion dosa"]),
  plain_dosa: U("1791209135209-5fe1e8295b47", "Ghee roast dosa", ["plain dosa", "ghee roast", "roast dosa", "paper dosa"]),
  poha: U("1789991184412-c29c9dfa2b39", "Kanda poha", ["poha", "kanda poha", "aval", "avalakki"]),
  pongal: U("1630409349416-24884761a307", "Ven pongal / upma", ["pongal", "upma", "uppittu", "rava", "sooji"]),
  khichdi: U("1630409351211-d62ab2d24da4", "Dal khichdi", ["khichdi", "khichadi", "kichdi", "bisi bele", "dal khichdi"]),
  aloo_paratha: U("1708782343717-be4ea260249a", "Aloo paratha with curd", ["paratha", "aloo paratha", "gobi paratha", "paneer paratha"]),
  tawa_paratha: U("1754394483922-4d3a10cc6187", "Paratha on the tawa", ["parotta", "malabar parotta", "lachha paratha", "thepla"]),
  poori: U("1789990642036-e10c2df4fc81", "Poori with potato sagu", ["poori", "puri", "sagu", "poori bhaji", "luchi"]),
  dal: U("1755090154817-58d9d36ec988", "Dal tadka", [
    "dal tadka",
    "dal fry",
    "yellow dal",
    "moong dal",
    "toor dal",
    "dal",
    "sambar",
    "sambhar",
  ]),
  dal_rice: U("1788603092417-a01e665e0ab2", "Dal with steamed rice", [
    "dal rice",
    "dal chawal",
    "steamed rice",
    "plain rice",
    "white rice",
    "rasam rice",
  ]),
  dal_makhani: U("1788601988466-9f361c34c6cb", "Dal makhani with rice & roti", ["dal makhani", "rajma", "kali dal", "maa ki dal"]),
  chole: U("1788602564560-9bcbf0f9acb6", "Chole bhature", ["chole", "chana", "chickpea", "bhatura", "bhature", "kabuli", "lobia"]),
  chicken_biryani: U("1589302168068-964664d93dc0", "Chicken dum biryani", [
    "chicken biryani",
    "dum biryani",
    "hyderabadi biryani",
    "biryani",
    "biriyani",
    "mutton biryani",
    "egg biryani",
  ]),
  veg_biryani: U("1789990653630-921eda98b866", "Vegetable biryani", [
    "veg biryani",
    "vegetable biryani",
    "tomato rice",
    "tawa pulao",
    "masala rice",
  ]),
  pulav: U("1789992252165-28c05878c442", "Vegetable pulav", [
    "pulav",
    "pulao",
    "jeera rice",
    "peas rice",
    "lemon rice",
    "ghee rice",
    "coconut rice",
    "tamarind rice",
    "puliyogare",
  ]),
  curd: U("1633383718081-22ac93e3db65", "Curd / raita", [
    "curd rice",
    "curd",
    "dahi",
    "raita",
    "yogurt",
    "yoghurt",
    "thayir sadam",
    "mosaranna",
    "buttermilk",
    "lassi",
  ]),
  chicken_curry: U("1708782344490-9026aaa5eec7", "Chicken curry with rice", [
    "chicken curry",
    "chicken masala",
    "chicken gravy",
    "kadai chicken",
    "chettinad",
  ]),
  butter_chicken: U("1603894584373-5ac82b2ae398", "Butter chicken", ["butter chicken", "murg makhani", "chicken tikka masala"]),
  curries: U("1585937421612-70a008356fbe", "Curries & rice", ["curry", "gravy", "feast", "spread"]),
  samosa: U("1601050690597-df0568f70950", "Samosa", ["samosa", "samosas"]),
  pakora: U("1765360024331-25b63e85272e", "Pakora / bonda", [
    "pakora",
    "pakoda",
    "bajji",
    "bhajji",
    "bonda",
    "aloo bonda",
    "vada",
    "medu vada",
    "fritter",
    "bhaji",
    "mangalore buns",
  ]),
  papdi_chaat: U("1788602563638-840d0d1d3ad2", "Papdi chaat", [
    "papdi chaat",
    "chaat",
    "chat",
    "bhel",
    "sev puri",
    "dahi puri",
    "pani puri",
  ]),
  chana_chaat: U("1789990664839-8dbbb04521fc", "Chana / corn chaat", ["corn", "corn chaat", "sundal", "sprouts", "salad", "chana chaat"]),
  tikki: U("1708782340351-25feb5640076", "Aloo tikki / veg cutlet", ["cutlet", "tikki", "aloo tikki", "patty", "kebab", "kabab"]),
  chicken_fry: U("1603496987351-f84a3ba5ec85", "Chicken 65 / chilli chicken", [
    "chicken 65",
    "chilli chicken",
    "pepper chicken",
    "chicken fry",
    "dragon chicken",
    "chicken pakoda",
    "fried chicken",
    "chicken lollipop",
  ]),
  paneer_masala: U("1631452180519-c014fe946bc7", "Paneer butter masala", [
    "paneer butter masala",
    "butter paneer",
    "shahi paneer",
    "paneer masala",
    "paneer",
    "kadai paneer",
    "malai kofta",
    "matar paneer",
  ]),
  paneer_tikka: U("1793093399980-78c115de8377", "Paneer tikka", ["paneer tikka", "chilli paneer", "tandoori"]),
  roti: U("1576846806147-8065a16f89b0", "Roti / chapati", [
    "chapati",
    "chapathi",
    "roti",
    "phulka",
    "rotis",
    "naan",
    "butter naan",
    "kulcha",
    "tandoori roti",
  ]),
  egg_curry: U("1764315197254-94385571df22", "Egg curry", [
    "egg curry",
    "egg masala",
    "anda curry",
    "egg gravy",
    "boiled egg",
    "egg",
    "eggs",
  ]),
  fried_rice: U("1603133872878-684f208fb84b", "Veg fried rice", ["fried rice", "schezwan", "chinese", "manchurian", "hakka", "noodles"]),
  mixed_veg: U("1652545296893-ff9227b3512e", "Mixed vegetable curry", [
    "mixed veg",
    "mix veg",
    "vegetable curry",
    "veg curry",
    "aloo gobi",
    "aloo gobhi",
    "sabzi",
    "sabji",
    "palya",
    "poriyal",
    "aloo matar",
  ]),
  korma: U("1755090154755-006e02ea26b9", "Vegetable korma", ["kurma", "korma", "stew", "kootu", "avial", "kadhi"]),
  wrap: U("1626700051175-6818013e1d4f", "Kathi roll / wrap", ["roll", "wrap", "kathi", "frankie", "shawarma", "egg roll"]),
  thali: U("1742281257687-092746ad6021", "South Indian meals thali", [
    "thali",
    "meals",
    "full meals",
    "special meals",
    "combo",
    "south indian meals",
  ]),
  north_thali: U("1589778655375-3e622a9fc91c", "North Indian thali", ["north indian thali", "mini meals"]),
  gulab_jamun: U("1593701461250-d7b22dfd3a77", "Gulab jamun", ["gulab jamun", "jamun", "kala jamun", "sweet", "dessert"]),
  sweets: U("1758910536889-43ce7b3199fd", "Indian sweets", [
    "mithai",
    "barfi",
    "ladoo",
    "laddu",
    "kaju katli",
    "sweets",
    "halwa",
    "kesari",
    "rava kesari",
    "rasgulla",
    "jalebi",
    "rasmalai",
    "kheer",
    "payasam",
    "custard",
    "pudding",
    "ice cream",
    "shrikhand",
    "sheera",
  ]),
  pav_bhaji: U("1606491956689-2ea866880c84", "Pav bhaji", ["pav bhaji", "pav", "vada pav", "misal", "bun", "dabeli"]),
  mutton: U("1545247181-516773cae754", "Mutton curry", ["mutton", "mutton curry", "keema", "kheema", "lamb", "rogan josh"]),
  soup: U("1629978444632-9f63ba0eff47", "Soup / rasam", ["soup", "rasam", "shorba", "broth", "sweet corn soup"]),
  tomato_soup: U("1673021889619-0677506b56ac", "Tomato soup", ["tomato soup", "tomato shorba"]),
  coffee: U("1587955245893-389f2215c6eb", "Filter coffee", ["coffee", "filter coffee", "cappuccino", "latte", "espresso"]),
  chai: U("1761483281417-778013dc0177", "Masala chai in kulhads", [
    "masala chai",
    "chai",
    "tea",
    "cutting chai",
    "ginger tea",
    "lemon tea",
  ]),
  cookies: U("1544787219-7f47ccb76574", "Tea & biscuits", ["biscuit", "biscuits", "cookie", "cookies", "rusk"]),
} satisfies Record<string, Photo>;

/** Every bundled dish photo. */
export const PHOTO_LIBRARY: Photo[] = Object.values(PHOTOS);

function normalise(s: string) {
  return (
    " " +
    s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim() +
    " "
  );
}

/** Score = total length of tags found as whole words in the name. Ties go to the earlier photo. */
export function rankPhotos(name: string, photos: Photo[]): { photo: Photo; score: number }[] {
  const n = normalise(name);
  return photos
    .map((photo) => ({
      photo,
      score: photo.tags.reduce((s, t) => (n.includes(normalise(t)) ? s + t.length : s), 0),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
}

/** Best bundled photo for a dish name, or undefined if none of them match. */
export function matchPhoto(name: string, photos: Photo[]): Photo | undefined {
  return rankPhotos(name, photos)[0]?.photo;
}

/** Turns "Paneer Tikka Roll" into tags so an uploaded photo can be matched to future dishes. */
export function tagsFromName(name: string): string[] {
  const words = name
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !["with", "and", "the"].includes(w));
  return Array.from(new Set([name.toLowerCase().trim(), ...words]));
}
