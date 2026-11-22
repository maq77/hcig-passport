// Assemble the tmasi.net upload for the Partner QR Maker (tasks T037, T038).
//   node deploy/assemble.mjs <outDir>                 stage 1 files (invisible: /qr/ app + ~/tmasi-qr/ code)
//   node deploy/assemble.mjs <outDir> --patch-htaccess   after backup.sftp: writes out/htaccess.new with the /p/ rule
// Upload with: sftp -b <file>.sftp tmasi   (one connection: GoDaddy resets parallel sessions)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const out = path.resolve(process.argv[2] || path.join(root, "..", "tmasi-live", "qr-" + new Date().toISOString().slice(0, 10)));
const P = (...p) => p.join("/");

const RULE = [
  "# TMASI Partner QR smart link (spec 018, 2026-11-22): tmasi.net/p/P001 and /p/P001/web",
  "RewriteRule ^p/([A-Za-z0-9-]{1,20})(/web)?/?$ /qr/go.php?c=$1&w=$2 [L,QSA,NC]",
];

if (process.argv.includes("--patch-htaccess")) {
  const live = path.join(out, "backup", "htaccess.live");
  if (!fs.existsSync(live)) throw new Error("Run backup.sftp first: " + live);
  const src = fs.readFileSync(live, "utf8");
  if (src.includes("/qr/go.php")) throw new Error("The live .htaccess already has the rule.");
  const nl = src.includes("\r\n") ? "\r\n" : "\n";
  const lines = src.split(/\r?\n/);
  // After the last host/https normalisation (www -> apex, http -> https), so every scan arrives on https://tmasi.net.
  let i = -1;
  lines.forEach((l, n) => { if (/^\s*RewriteRule\s+\^\(\.\*\)\$\s+https:\/\/tmasi\.net\/\$1\s+\[L,R=301\]\s*$/i.test(l)) i = n; });
  if (i < 0) throw new Error("No https://tmasi.net redirect rule found: patch by hand.");
  lines.splice(i + 1, 0, ...RULE);
  fs.writeFileSync(path.join(out, "htaccess.new"), lines.join(nl));
  console.log("Wrote", path.join(out, "htaccess.new"), "(rule after line", i + 1 + ")");
  process.exit(0);
}

const dist = path.join(root, "dist");
if (!fs.existsSync(path.join(dist, "index.html"))) throw new Error("Run npm run build first.");
const secrets = path.join(root, "server", ".data", "secrets.php");
if (!fs.existsSync(secrets)) throw new Error("No admin password set (server/.data/secrets.php).");

const files = []; // [local, remote]
const dirs = new Set(["tmasi-qr", "tmasi-qr/lib", "tmasi-qr/data", "public_html/qr"]);
const walk = (dir, remote) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const l = path.join(dir, e.name), r = P(remote, e.name);
    if (e.isDirectory()) { dirs.add(r); walk(l, r); }
    else {
      if (/\.pl\./i.test(e.name)) throw new Error("File name with .pl. runs as Perl on GoDaddy: " + e.name);
      files.push([l, r]);
    }
  }
};
walk(dist, "public_html/qr");
for (const f of ["go.php", "api.php", ".htaccess"]) files.push([path.join(root, "server", "public", "qr", f), P("public_html/qr", f)]);
for (const f of fs.readdirSync(path.join(root, "server", "lib"))) files.push([path.join(root, "server", "lib", f), P("tmasi-qr/lib", f)]);
files.push([secrets, "tmasi-qr/data/secrets.php"]);

fs.mkdirSync(path.join(out, "backup"), { recursive: true });
const q = (s) => `"${s.replace(/\\/g, "/")}"`;
const stage1 = [...[...dirs].sort().map((d) => `-mkdir ${q(d)}`), ...files.map(([l, r]) => `put ${q(l)} ${q(r)}`), `chmod 700 tmasi-qr/data`, `chmod 600 tmasi-qr/data/secrets.php`];
fs.writeFileSync(path.join(out, "stage1.sftp"), stage1.join("\n") + "\n");
fs.writeFileSync(path.join(out, "backup.sftp"), [
  `get public_html/.htaccess ${q(path.join(out, "backup", "htaccess.live"))}`,
  `get public_html/send.php ${q(path.join(out, "backup", "send.php.live"))}`,
].join("\n") + "\n");
fs.writeFileSync(path.join(out, "golive.sftp"), [
  `put ${q(path.join(out, "htaccess.new"))} public_html/.htaccess`,
  `put ${q(path.join(out, "send.php"))} public_html/send.php`,
].join("\n") + "\n");
fs.writeFileSync(path.join(out, "rollback.sftp"), [
  `put ${q(path.join(out, "backup", "htaccess.live"))} public_html/.htaccess`,
  `put ${q(path.join(out, "backup", "send.php.live"))} public_html/send.php`,
].join("\n") + "\n");
fs.writeFileSync(path.join(out, "verify.sh"), `#!/usr/bin/env bash
# Live checks (contracts/smart-link.md). Usage: bash verify.sh [CODE]   (CODE = an active partner, default P001)
C=\${1:-P001}; lc=$(echo "$C" | tr 'A-Z' 'a-z'); ok=0; bad=0
t(){ if eval "$2"; then echo "  ok   $1"; ok=$((ok+1)); else echo "  FAIL $1"; bad=$((bad+1)); fi; }
H=$(curl -s -o /dev/null -D - "https://tmasi.net/p/$C")
t "/p/$C -> 302 WhatsApp +382 with REF" '[[ "$H" == *"302"* && "$H" == *"api.whatsapp.com/send/?phone=38268939565&text=TMASI%20MEDICAL%20ASSISTANCE%20REQUEST%0AREF%3A%20$C"* ]]'
t "/p/$C sets tm_ref" '[[ "$H" == *"tm_ref=$lc"* ]]'
W=$(curl -s -o /dev/null -D - "https://tmasi.net/p/$C/web")
t "/p/$C/web -> site with utm" '[[ "$W" == *"Location: https://tmasi.net/?utm_source=$lc&utm_medium=partner&utm_campaign=qr"* ]]'
U=$(curl -s -o /dev/null -D - "https://tmasi.net/p/NOPE-NOPE")
t "unknown code -> home, no cookie" '[[ "$U" == *"Location: https://tmasi.net/"* && "$U" != *"tm_ref"* ]]'
A=$(curl -s -o /dev/null -D - "https://tmasi.net/qr/")
t "/qr/ answers 200 + noindex" '[[ "$A" == *" 200"* && "$A" == *"noindex"* ]]'
J=$(curl -s "https://tmasi.net/qr/api.php?a=me")
t "API needs login" '[[ "$J" == *"auth"* ]]'
D=$(curl -s -o /dev/null -w "%{http_code}" "https://tmasi.net/qr/../tmasi-qr/data/secrets.php")
t "data not reachable" '[[ "$D" != "200" ]]'
for p in / /about/ /de/ /pl/ /es/; do s=$(curl -s -o /dev/null -w "%{http_code}" "https://tmasi.net$p"); t "page $p = 200" '[[ "$s" == "200" ]]'; done
echo; echo "$ok passed, $bad failed"; [[ $bad -eq 0 ]]
`);
fs.writeFileSync(path.join(out, "README.md"), `# Partner QR deploy (${path.basename(out)})

1. Stage 1 (invisible, needs his go): \`sftp -b stage1.sftp tmasi\` puts the app in public_html/qr/ and the code in ~/tmasi-qr/.
   Test on phones with https://tmasi.net/qr/go.php?c=P001 (works before the /p/ rule exists).
2. Backup: \`sftp -b backup.sftp tmasi\`, then \`node ../../tmasi-partners/deploy/assemble.mjs . --patch-htaccess\`.
3. Go-live (his go): \`sftp -b golive.sftp tmasi\` (root .htaccess with the /p/ rule + send.php with the Sofia hook),
   then the tmasi-next live build with the Sofia change, then \`bash verify.sh\`.
4. Rollback: \`sftp -b rollback.sftp tmasi\` (restores .htaccess and send.php; the app folders are harmless without the rule).
`);
console.log(`Assembled ${files.length} files in ${dirs.size} folders -> ${out}`);
