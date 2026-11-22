import { spawnSync } from "node:child_process";

export const PASSWORD = "e2e-password-123";

export default function globalSetup() {
  const r = spawnSync("node", ["scripts/php.mjs", "server/tools/set-password.php"], {
    input: PASSWORD + "\n",
    env: { ...process.env, TMASI_QR_DATA: process.env.TMASI_QR_DATA },
    encoding: "utf8",
  });
  if (r.status !== 0) throw new Error(`set-password failed: ${r.stderr || r.stdout}`);
}
