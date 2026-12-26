// Checks every extension. With --write it also rebuilds index.json.
// Extension code is only parsed here, never run.
import { readdirSync, readFileSync, writeFileSync, existsSync } from "fs";
import { createHash } from "crypto"; import vm from "vm";
import { parseMeta, checkMeta } from "./meta.mjs";
const old = existsSync("index.json") ? JSON.parse(readFileSync("index.json", "utf8")).extensions : [];
const newer = (a, b) => { const [x, y] = [a, b].map((v) => v.split(".").map(Number)); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; };
let bad = 0; const out = [];
for (const file of readdirSync("extensions").sort()) {
  const fail = (m) => { bad++; console.log(`::error file=extensions/${file}::${m}`); }, warn = (m) => console.log(`::warning file=extensions/${file}::${m}`);
  if (!file.endsWith(".js")) { fail("Only .js files belong in extensions/."); continue; }
  const buf = readFileSync("extensions/" + file), code = buf.toString("utf8"), m = parseMeta(code), errors = checkMeta(m, file);
  if (buf.length > 200_000) errors.push("The file is over 200 KB.");
  try { new vm.Script(code, { filename: file }); } catch (e) { errors.push("Syntax error: " + e.message); }
  errors.forEach(fail); if (errors.length) continue;
  const sha256 = createHash("sha256").update(buf).digest("hex"), was = old.find((x) => x.id === m.id);
  if (was && was.sha256 !== sha256 && !newer(m.version, was.version)) fail(`The code changed, so @version must be higher than ${was.version}.`);
  if (was && was.author !== m.author) warn(`Author changed from ${was.author} to ${m.author}. Make sure this is really them.`);
  if (m.hosts.length && String(was?.hosts) !== String(m.hosts)) warn(`Wants to connect to: ${m.hosts.join(", ")}`);
  if (/\beval\b|new Function|atob\(|\\x[0-9a-f]{2}\\x|_0x[0-9a-f]+/i.test(code)) warn("Has code that can hide what it does. Read it closely.");
  out.push({ id: m.id, name: m.name, version: m.version, author: m.author, description: m.description, hosts: m.hosts, sha256 });
}
if (process.argv.includes("--write") && !bad) writeFileSync("index.json", JSON.stringify({ extensions: out }, null, 2) + "\n");
console.log(`${out.length} extensions checked, ${bad} problems.`); process.exit(bad ? 1 : 0);
