// Photo library for dishes. Pure data + matching (no server imports) so the
// add-dish form can preview the auto-picked photo while the admin types.

export interface Photo {
  url: string;
  label: string;
  /** words/phrases that identify the dish; longer phrases win over shorter ones */
  tags: string[];
  source: "messmap" | "unsplash" | "upload";
}

const P = (file: string, label: string, tags: string[], source: Photo["source"] = "messmap"): Photo => ({
  url: `/images/dishes/${file}.jpg`, label, tags, source,
});
const U = (file: string, label: string, tags: string[]) => P(`u_${file}`, label, tags, "unsplash");

/**
 * Tags describe what each photo actually shows (several MessMap filenames don't
 * match their picture, e.g. their vada.jpg is aloo bonda).
 */
export const PHOTO_LIBRARY: Photo[] = [
  // ── MessMap menu-chart photos ──
  P("idli", "Idli with chutney & sambar", ["idli", "idly", "south indian breakfast"]),
  P("masala_dosa", "Masala dosa", ["masala dosa", "dosa", "dosai"]),
  P("plain_dosa", "Plain dosa", ["plain dosa", "set dosa", "ghee roast", "roast dosa", "neer dosa"]),
  P("poha", "Poha", ["poha", "kanda poha", "aval", "avalakki"]),
  P("upma", "Upma", ["upma", "uppittu", "rava", "sooji"]),
  P("pongal", "Ven pongal", ["pongal", "khichdi", "khichadi", "kichdi", "bisi bele"]),
  P("aloo_paratha", "Aloo paratha", ["paratha", "parotta", "aloo paratha", "gobi paratha", "thepla"]),
  P("poori", "Poori", ["poori", "puri", "bhatura", "bhature", "luchi"]),
  P("rice_sambar", "Steamed rice & sambar", ["sambar", "sambhar", "steamed rice", "plain rice", "rasam rice", "white rice"]),
  P("dal_rice", "Dal rice", ["dal rice", "dal tadka", "dal fry", "dal chawal", "yellow dal", "moong dal", "toor dal"]),
  P("chole", "Chana masala", ["chole", "chana", "chickpea", "kabuli", "rajma", "lobia"]),
  P("chicken_biryani", "Chicken biryani", ["chicken biryani", "biryani", "biriyani", "mutton biryani", "egg biryani"]),
  P("veg_pulav", "Veg pulav", ["pulav", "pulao", "veg biryani", "vegetable biryani", "jeera rice", "peas rice", "tawa pulao", "lemon rice", "tamarind rice", "puliyogare", "coconut rice", "tomato rice", "ghee rice"]),
  P("curd_rice", "Curd rice", ["curd rice", "thayir sadam", "mosaranna", "dahi chawal"]),
  P("chicken_curry", "Chicken curry", ["chicken curry", "chicken masala", "chicken gravy", "kadai chicken", "chettinad"]),
  P("samosa", "Samosa", ["samosa", "samosas"]),
  P("aloo_bonda", "Aloo bonda", ["bonda", "vada", "medu vada", "bajji", "bhajji", "pakoda", "pakora", "bhaji", "fritter", "mangalore buns"]),
  P("corn_chat", "Corn chaat", ["corn", "chaat", "chat", "sundal", "sprouts", "salad", "bhel"]),
  P("veg_cutlet", "Veg cutlet", ["cutlet", "tikki", "aloo tikki", "patty", "kebab", "kabab"]),
  P("chicken_65", "Chicken 65", ["chicken 65", "chilli chicken", "chicken pakoda", "chicken fry", "pepper chicken", "dragon chicken"]),
  P("paneer_naan", "Paneer butter masala with naan", ["paneer butter masala", "butter paneer", "shahi paneer", "paneer masala", "paneer", "malai kofta"]),
  P("chapati_dal", "Chapati with dal", ["chapati", "chapathi", "roti", "phulka", "rotis", "dal makhani", "dal"]),
  P("egg_curry", "Egg curry", ["egg curry", "egg masala", "anda curry", "egg gravy", "boiled egg", "egg"]),
  P("veg_fried_rice", "Veg fried rice", ["fried rice", "schezwan", "chinese", "manchurian", "hakka"]),
  P("aloo_gobhi", "Mixed vegetable curry", ["mixed veg", "mix veg", "vegetable curry", "veg curry", "aloo gobi", "aloo gobhi", "sabzi", "sabji", "palya", "poriyal", "aloo matar"]),
  P("curd", "Curd", ["curd", "dahi", "yogurt", "yoghurt", "raita", "buttermilk", "lassi"]),
  P("egg_roll", "Egg roll", ["roll", "wrap", "kathi", "frankie", "shawarma", "egg roll"]),
  P("masala_tea", "Masala tea", ["masala tea", "masala chai", "tea", "chai", "ginger tea"]),
  // ── Real photos (Unsplash licence) ──
  U("paneer_tikka", "Paneer tikka masala", ["paneer tikka", "kadai paneer", "kadhai paneer", "tikka masala", "chilli paneer", "paneer"]),
  U("dum_biryani", "Dum biryani with raita", ["dum biryani", "hyderabadi biryani", "biryani"]),
  U("cookies", "Cookies & biscuits", ["biscuit", "biscuits", "cookie", "cookies", "rusk"]),
  U("coffee", "Coffee", ["coffee", "filter coffee", "cappuccino", "latte", "espresso"]),
  U("fruit_custard", "Fruit custard / pudding", ["custard", "pudding", "fruit salad", "dessert", "sweet", "kheer", "payasam", "shrikhand", "ice cream", "parfait", "gulab jamun", "jamun", "rava kesari", "kesari", "halwa", "rasgulla", "jalebi", "rasmalai", "sheera"]),
  U("veg_thali", "Veg thali", ["thali", "meals", "full meals", "special meals", "combo", "south indian meals"]),
  U("curry_spread", "Curry, rice & naan spread", ["butter chicken", "chicken tikka masala", "murg makhani", "feast", "spread"]),
  U("masala_dosa", "Masala dosa (photo)", ["masala dosa", "dosa", "mysore masala dosa"]),
  U("keema_naan", "Keema with naan", ["keema", "mutton", "lamb", "kheema", "mutton curry", "rogan josh"]),
  U("idli", "Idli on banana leaf", ["idli", "idly", "rava idli"]),
  U("pav_bhaji", "Pav bhaji", ["pav bhaji", "pav", "vada pav", "misal", "bun", "dabeli"]),
  U("pulao", "Pulao / biryani", ["pulao", "biryani", "tehri", "kabuli pulao"]),
  U("soup", "Soup / rasam", ["soup", "rasam", "shorba", "broth", "sweet corn soup", "tomato soup"]),
  U("naan_curry", "Naan with curry", ["naan", "butter naan", "garlic naan", "kulcha", "tandoori roti", "curry"]),
  U("kurma", "Vegetable kurma", ["kurma", "korma", "stew", "gravy", "kootu", "avial"]),
  U("samosa", "Samosa with chutney", ["samosa", "samosas"]),
  U("chai", "Chai", ["chai", "tea", "cutting chai", "lemon tea"]),
  U("fried_chicken", "Fried chicken", ["fried chicken", "chicken fry", "broasted", "chicken lollipop", "drumstick", "chicken wings"]),
];

function normalise(s: string) {
  return " " + s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim() + " ";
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

export function matchPhoto(name: string, photos: Photo[]): Photo | undefined {
  return rankPhotos(name, photos)[0]?.photo;
}

/** Turns "Paneer Tikka Roll" into tags so an uploaded photo can be matched to future dishes. */
export function tagsFromName(name: string): string[] {
  const words = name.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").split(/\s+/).filter((w) => w.length > 2 && !["with", "and", "the"].includes(w));
  return Array.from(new Set([name.toLowerCase().trim(), ...words]));
}
