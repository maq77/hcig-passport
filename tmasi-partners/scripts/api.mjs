// Local API + smart link + built app on http://127.0.0.1:3019 (mirrors tmasi.net/qr/ and /p/).
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const php = path.join(root, ".tools", "php", process.platform === "win32" ? "php.exe" : "php");
const port = process.env.TQ_API_PORT || "3019";
const env = { ...process.env, TMASI_QR_DATA: process.env.TMASI_QR_DATA || path.join(root, "server", ".data") };
const child = spawn(php, ["-S", `127.0.0.1:${port}`, path.join("server", "router.php")], { cwd: root, env, stdio: "inherit" });
const stop = () => child.kill();
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
child.on("exit", (code) => process.exit(code ?? 0));
