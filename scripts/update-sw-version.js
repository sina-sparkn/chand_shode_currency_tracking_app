const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const generateVersion = () => {
  try {
    const sha = execFileSync("git", ["rev-parse", "--short", "HEAD"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
    if (/^[0-9a-f]{7,12}$/i.test(sha)) {
      return `git-${sha}`;
    }
  } catch {
    // Fall back to timestamp when building outside a git checkout.
  }
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  const d = String(now.getUTCDate()).padStart(2, "0");
  const hh = String(now.getUTCHours()).padStart(2, "0");
  const mm = String(now.getUTCMinutes()).padStart(2, "0");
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
