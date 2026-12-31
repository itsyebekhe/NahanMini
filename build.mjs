// Builds the minified single-file worker for Cloudflare Pages (pages/_worker.js).
// The dashboard is intentionally NOT bundled: it keeps loading remotely
// from GitHub/jsDelivr at runtime.
import { execSync } from "node:child_process";
execSync("npx -y esbuild src/worker.dev.js --minify --format=esm --outfile=src/worker.js", { stdio: "inherit" });
execSync("npx -y esbuild src/worker.dev.js --minify --format=esm --outfile=pages/_worker.js", { stdio: "inherit" });
console.log("Built pages/_worker.js");
