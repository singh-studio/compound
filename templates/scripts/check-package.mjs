// Checks a template folder (or an unzipped package) for anything that must not ship.
//   node templates/scripts/check-package.mjs <package-dir> <original-pitch-dir>
// NOT part of the buyer package: it names the things that must stay out.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const pkg = path.resolve(process.argv[2] || "");
const orig = path.resolve(process.argv[3] || "");
if (!process.argv[2] || !process.argv[3]) { console.error("usage: check-package.mjs <package-dir> <original-pitch-dir>"); process.exit(2); }

const results = [];
const check = (name, ok, detail = "") => { results.push(ok); console.log((ok ? "PASS " : "FAIL ") + name + (detail ? "  [" + detail + "]" : "")); };

const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
  const p = path.join(dir, d.name);
  return d.isDirectory() ? walk(p) : [p];
});
const files = walk(pkg);
const rel = (f) => path.relative(pkg, f);

// 1. file types: text and SVG only, no photos, no fonts, no hidden files
const okExt = new Set([".html", ".css", ".js", ".mjs", ".svg", ".md", ".txt"]);
const badType = files.filter((f) => !okExt.has(path.extname(f).toLowerCase()) || path.basename(f).startsWith("."));
check("only text and SVG files (no photos, fonts or hidden files)", badType.length === 0, badType.map(rel).join(", "));

// 2. no pitch folders
const banned = ["before", "after", "reveal"].filter((d) => fs.existsSync(path.join(pkg, d)));
check("no before/after/reveal pages or folders", banned.length === 0, banned.join(", "));

// 3. forbidden words anywhere in any file name or text
const terms = ["lauren", "carruthers", "laurencarruthers", "glute", "auckland", "singh-studio.github.io", "github.com/singh-studio/compound", "compound", "reveal", "nutrition coach", "tracking ring", "violet", "lilac"];
const hits = [];
for (const f of files) {
  const text = (rel(f) + "\n" + fs.readFileSync(f, "utf8")).toLowerCase();
  for (const t of terms) if (text.includes(t)) hits.push(rel(f) + " -> " + t);
}
check("no pitch names, places, urls or brand words in any file", hits.length === 0, hits.join("; "));

// 4. no embedded images or fonts
const embedded = files.filter((f) => /data:(image\/(?!svg)|font\/|application\/font)/i.test(fs.readFileSync(f, "utf8")) || /base64,/i.test(fs.readFileSync(f, "utf8")));
check("no embedded base64 images or fonts", embedded.length === 0, embedded.map(rel).join(", "));

// 5. no addresses outside the allowed list (SVG namespace and example domains only)
const allowedHost = (h) => h === "www.w3.org" || /(^|\.)example\.(com|org|net)$/.test(h) || h === "localhost";
const urls = [];
for (const f of files) {
  for (const m of fs.readFileSync(f, "utf8").matchAll(/https?:\/\/([^\s"'`)<>\/:\\]+)/gi)) if (!allowedHost(m[1].toLowerCase())) urls.push(rel(f) + " -> " + m[0]);
}
check("no web addresses except the SVG namespace and example domains", urls.length === 0, urls.join("; "));

// 6. no phone numbers / emails that are not obviously fake
const contact = [];
for (const f of files) {
  const t = fs.readFileSync(f, "utf8");
  for (const m of t.matchAll(/[A-Za-z0-9._%+-]+@([A-Za-z0-9.-]+\.[A-Za-z]{2,})/g)) if (!/^(example\.(com|org|net)|yourdomain\.com)$/i.test(m[1])) contact.push(rel(f) + " -> " + m[0]);
  if (!f.endsWith(".svg")) for (const m of t.matchAll(/\+?\d[\d\s().-]{8,}\d/g)) if (!/555/.test(m[0]) && !/^\d{1,4}$/.test(m[0].trim()) && /\d{3}[\s.-]\d{3}/.test(m[0])) contact.push(rel(f) + " -> " + m[0]);
}
check("only fake contact details (example.com, 555 numbers)", contact.length === 0, contact.join("; "));

// 7. no file is byte-identical to anything in the original pitch folder
const hash = (f) => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");
const origFiles = walk(orig).filter((f) => !f.includes(path.sep + ".git" + path.sep) && !f.includes(path.sep + "templates" + path.sep) && !f.includes(path.sep + ".tools" + path.sep));
const origHashes = new Map(origFiles.map((f) => [hash(f), path.relative(orig, f)]));
const same = files.filter((f) => origHashes.has(hash(f)));
check(`no file is identical to any of the ${origFiles.length} original pitch files`, same.length === 0, same.map(rel).join(", "));

// 8. no copied wording: no run of 7 consecutive words from the pitch's page text appears in the package
const words = (s) => s.toLowerCase().replace(/<(script|style)[\s\S]*?<\/\1>/g, " ").replace(/<[^>]+>/g, " ").replace(/data:[^"')\s]+/g, " ").replace(/&[a-z#0-9]+;/g, " ").replace(/[^a-z0-9$ ]+/g, " ").split(/\s+/).filter(Boolean);
const shingles = new Set();
for (const f of origFiles.filter((x) => /\.(html|md)$/i.test(x))) {
  const w = words(fs.readFileSync(f, "utf8"));
  for (let i = 0; i + 7 <= w.length; i++) shingles.add(w.slice(i, i + 7).join(" "));
}
const copied = [];
for (const f of files.filter((x) => /\.(html|md|js|txt)$/i.test(x))) {
  const w = words(fs.readFileSync(f, "utf8"));
  for (let i = 0; i + 7 <= w.length; i++) { const s = w.slice(i, i + 7).join(" "); if (shingles.has(s)) copied.push(rel(f) + ': "' + s + '"'); }
}
check("no 7-word run of copy matches the original pitch text", copied.length === 0, copied.slice(0, 5).join("; "));

// 9. every shipped asset is listed in ASSETS.md
const assetsDoc = fs.existsSync(path.join(pkg, "ASSETS.md")) ? fs.readFileSync(path.join(pkg, "ASSETS.md"), "utf8") : "";
const unlisted = files.filter((f) => /[\\/]assets[\\/]/.test(f)).filter((f) => !assetsDoc.includes(path.basename(f)));
check("every file in assets/ is listed in ASSETS.md", assetsDoc.length > 0 && unlisted.length === 0, unlisted.map(rel).join(", "));

// 10. stand-in art is named placeholder_
const art = files.filter((f) => /[\\/]assets[\\/]/.test(f) && path.basename(f) !== "favicon.svg");
const unnamed = art.filter((f) => !path.basename(f).startsWith("placeholder_"));
check("stand-in artwork files start with placeholder_", unnamed.length === 0, unnamed.map(rel).join(", "));

// 11. nothing sends by default
const cfg = fs.readFileSync(path.join(pkg, "js/config.js"), "utf8");
check('enquiry mode is "off" by default', /mode:\s*"off"/.test(cfg));
const html = fs.readFileSync(path.join(pkg, "index.html"), "utf8");
check("page has a lock that blocks connections to other sites", /connect-src 'none'/.test(html) && /form-action 'none'/.test(html));
check("no analytics, tracking or remote scripts/fonts/iframes", !/(<iframe|<script[^>]+src="https?:|<link[^>]+href="https?:|gtag|analytics|fbq\(|googletagmanager|fonts\.googleapis)/i.test(files.map((f) => fs.readFileSync(f, "utf8")).join("\n")));

console.log(`\n${results.filter(Boolean).length}/${results.length} package checks passed (${files.length} files)`);
process.exit(results.every(Boolean) ? 0 : 1);
