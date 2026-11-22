// Run the portable PHP with the local data folder: node scripts/php.mjs <file.php> [args]
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const php = path.join(root, ".tools", "php", process.platform === "win32" ? "php.exe" : "php");
const env = { ...process.env, TMASI_QR_DATA: process.env.TMASI_QR_DATA || path.join(root, "server", ".data") };
const r = spawnSync(php, process.argv.slice(2), { cwd: root, env, stdio: "inherit" });
process.exit(r.status ?? 1);
