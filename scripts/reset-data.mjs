// Deletes the local JSON data store; it is re-seeded with 35 days of demo history on the next request.
import fs from "fs";
import path from "path";
const file = path.join(process.env.DATA_DIR || path.join(process.cwd(), "data"), "db.json");
if (fs.existsSync(file)) fs.rmSync(file);
console.warn("Demo data cleared — restart `npm run dev` to re-seed.");
