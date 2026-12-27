const fs = require("fs");
const path = require("path");

const generateVersion = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  return `v${y}.${m}.${d}.${hh}${mm}`;
};

const swPath = path.join(__dirname, "../public/sw.js");
if (!fs.existsSync(swPath)) {
  process.exit(0);
}

const content = fs.readFileSync(swPath, "utf8");
const updated = content.replace(
  /const CACHE_VERSION = ['"`][^'"`]*['"`];/,
  `const CACHE_VERSION = "${generateVersion()}";`
);
fs.writeFileSync(swPath, updated, "utf8");
