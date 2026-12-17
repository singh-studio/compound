// Browser checks for the template (NOT part of the buyer package).
//   node templates/scripts/qa-browser.mjs <tools-dir> <screenshot-dir> [template-dir]
// Needs puppeteer-core and axe-core installed in QA_TOOLS, and Google Chrome.
import { createRequire } from "node:module";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const tools = process.argv[2];
const out = process.argv[3] || "/tmp/qa";
const root = process.argv[4] || path.join(here, "../personal-trainer");
const req = createRequire(path.join(tools, "x.js"));
const puppeteer = req("puppeteer-core");
const axeSource = fs.readFileSync(req.resolve("axe-core/axe.min.js"), "utf8");
fs.mkdirSync(out, { recursive: true });
const url = pathToFileURL(path.join(root, "index.html")).href;

const results = [];
const check = (name, ok, detail = "") => { results.push({ name, ok, detail }); console.log((ok ? "PASS " : "FAIL ") + name + (detail ? "  [" + detail + "]" : "")); };

const browser = await puppeteer.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true, args: ["--no-sandbox"] });

async function open(width, height, extra = {}) {
  const page = await browser.newPage();
  await page.setViewport({ width, height, deviceScaleFactor: 1, isMobile: width < 600, hasTouch: width < 600, ...extra });
  const requests = [], errors = [];
  page.on("request", (r) => requests.push(r.url()));
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error" || /Content Security Policy/i.test(m.text())) errors.push(m.text()); });
  await page.goto(url, { waitUntil: "load" });
  await page.evaluate(() => { document.documentElement.style.scrollBehavior = "auto"; });
  return { page, requests, errors };
}
const text = (page, sel) => page.$eval(sel, (e) => e.textContent.trim());

// ---------- desktop ----------
{
  const { page, requests, errors } = await open(1440, 900);
  await page.evaluate(() => document.querySelectorAll(".rv").forEach((n) => n.classList.add("in")));
  await page.screenshot({ path: path.join(out, "01_home_desktop.png") });
  await page.screenshot({ path: path.join(out, "02_full_page_desktop.png"), fullPage: true });
  check("desktop: no page or CSP errors", errors.length === 0, errors.join(" | "));
  check("desktop: no horizontal scroll", await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

  // planner
  const sel = { once: "#t-once", week: "#t-week", term: "#t-term" };
  const read = async () => ({ once: await text(page, sel.once), week: await text(page, sel.week), term: await text(page, sel.term), label: await text(page, "#t-term-label") });
  const first = await read();
  check("planner default: $0 one-off, $36.10 weekly (5% off $38), 12 weeks", first.once === "$0" && first.week === "$36.10" && first.label === "Over 12 weeks" && first.term === "$433.20", JSON.stringify(first));
  await page.click("label[for=pl-assessment]");
  let r = await read();
  check("planner: assessment adds $90 one-off, not discounted", r.once === "$90" && r.term === "$523.20", JSON.stringify(r));
  await page.click("label[for=pl-checkins]");
  const disabled = await page.$eval("#pl-checkins", (e) => e.disabled && e.checked);
  check("planner: check-ins shown as included and locked while programme is on", disabled && (await text(page, "[data-item=checkins] .item-flag")).startsWith("Included"));
  r = await read();
  check("planner: included check-ins add nothing", r.week === "$36.10", r.week);
  await page.click("label[for=pl-programme]");
  r = await read();
  check("planner: programme off -> check-ins unlock and are charged", (await page.$eval("#pl-checkins", (e) => !e.disabled)) && r.week === "$11.40" && !(await page.$eval("#pl-checkins", (e) => e.checked)) === false, JSON.stringify(r));
  await page.click("label[for=pl-programme]"); // back on
  await page.click("[data-item=sessions] .step:last-of-type");
  await page.click("[data-item=sessions] .step:last-of-type");
  r = await read();
  // 38 + 2*65 = 168, less 5% = 159.60 ; 159.60*12 + 90
  check("planner: two sessions -> $159.60/wk, $2,005.20 over 12 weeks", r.week === "$159.60" && r.term === "$2,005.20", JSON.stringify(r));
  await page.click("label[for=term-2]");
  r = await read();
  // 168 less 10% = 151.20; *24 = 3628.80 + 90
  check("planner: 24 weeks -> $151.20/wk, $3,718.80", r.week === "$151.20" && r.term === "$3,718.80" && r.label === "Over 24 weeks", JSON.stringify(r));
  await page.click("label[for=term-0]");
  r = await read();
  check("planner: 4 weeks has no discount ($168/wk)", r.week === "$168" && r.term === "$762", JSON.stringify(r));
  // type quantity directly, over max
  await page.$eval("#pl-classes", (e) => e.focus());
  await page.keyboard.type("9");
  await page.keyboard.press("Tab");
  check("planner: typed quantity above the maximum is capped at 3", (await page.$eval("#pl-classes", (e) => e.value)) === "3" && (await text(page, "#t-week")) === "$216");
  await page.focus("#pl-classes");
  await page.$eval("#pl-classes", (e) => { e.value = ""; e.dispatchEvent(new Event("input", { bubbles: true })); });
  await page.$eval("#pl-classes", (e) => e.blur());
  check("planner: empty quantity treated as 0", (await page.$eval("#pl-classes", (e) => e.value)) === "0" && (await text(page, "#t-week")) === "$168");
  check("planner: live region is polite status", await page.$eval("#summary-live", (e) => e.getAttribute("role") === "status" && e.getAttribute("aria-live") === "polite"));

  // plan -> enquiry text; nothing sent
  const before = requests.length;
  await page.click("#plan-to-enquiry");
  const msg = await page.$eval("#f-msg", (e) => e.value);
  check("planner: 'add to enquiry' fills the message locally", /My plan \(4 weeks\)/.test(msg) && /Each week: \$168/.test(msg), msg.split("\n")[0]);

  // form: invalid then valid
  await page.click("#send-btn");
  check("form: empty submit shows errors and moves focus to the first bad field", (await page.$eval("#e-name", (e) => !e.hidden)) && (await page.evaluate(() => document.activeElement.id)) === "f-name" && (await page.$eval("#f-name", (e) => e.getAttribute("aria-invalid"))) === "true");
  await page.type("#f-name", "Test Person");
  await page.type("#f-email", "not-an-email");
  await page.click("#send-btn");
  check("form: bad email is rejected", await page.$eval("#e-email", (e) => !e.hidden));
  await page.$eval("#f-email", (e) => (e.value = ""));
  await page.type("#f-email", "demo@example.com");
  await page.click("#send-btn");
  const st = await text(page, "#form-status");
  check("form: default mode says nothing was sent", /Preview only: nothing was sent/.test(st), st);
  await new Promise((r2) => setTimeout(r2, 400));
  const outgoing = requests.filter((u) => !/^(file:|data:|about:|blob:)/.test(u));
  check("no network requests of any kind (only local files)", outgoing.length === 0, outgoing.join(", "));
  check("no new requests during planner/form use", requests.length === before);

  // CSP actively blocks a send attempt
  const blocked = await page.evaluate(() => fetch("https://example.org/collect", { method: "POST", body: "x" }).then(() => "sent", () => "blocked"));
  check("privacy lock: a fetch to another site is blocked by the page itself", blocked === "blocked", blocked);

  // axe
  await page.evaluate(axeSource);
  const axe = await page.evaluate(() => axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] }));
  check("axe (WCAG 2.2 AA + best practice), desktop: no violations", axe.violations.length === 0, axe.violations.map((v) => v.id + " x" + v.nodes.length + " " + v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(";")).join(" | "));

  // keyboard order and visible focus
  await page.reload({ waitUntil: "load" });
  const stops = [];
  for (let i = 0; i < 80; i++) {
    await page.keyboard.press("Tab");
    const s = await page.evaluate(() => {
      const e = document.activeElement; if (!e || e === document.body) return null;
      const cs = getComputedStyle(e);
      const tick = e.type === "checkbox" ? getComputedStyle(e.nextElementSibling.querySelector(".tick")) : null;
      const lab = e.type === "radio" ? getComputedStyle(e.nextElementSibling) : null;
      const target = tick || lab || cs;
      const visible = parseFloat(target.outlineWidth) >= 2 && target.outlineStyle !== "none";
      return { tag: e.tagName, id: e.id, text: (e.getAttribute("aria-label") || e.textContent || e.id).trim().slice(0, 30), visible, type: e.type || "" };
    });
    if (!s) break;
    stops.push(s);
    if (s.id === "send-btn") break;
  }
  const noFocusRing = stops.filter((s) => !s.visible);
  check("keyboard: every stop up to the Send button shows a visible focus ring", noFocusRing.length === 0, noFocusRing.map((s) => s.tag + ":" + s.text).join(", "));
  check("keyboard: first tab stop is the skip link", stops[0] && /Skip/.test(stops[0].text), stops[0] && stops[0].text);
  check("keyboard: reaches planner, FAQ and form controls", ["pl-programme", "term-1", "f-name", "send-btn"].every((id) => stops.some((s) => s.id === id)), stops.length + " stops");
  // keyboard planner use
  await page.focus("#pl-assessment");
  await page.keyboard.press("Space");
  check("keyboard: Space toggles a planner option", (await text(page, "#t-once")) === "$90");
  await page.focus("#term-0");
  await page.keyboard.press("ArrowRight");
  check("keyboard: arrow keys change commitment length", (await text(page, "#t-term-label")) === "Over 12 weeks");
  // faq
  await page.focus(".faq summary");
  await page.keyboard.press("Enter");
  check("keyboard: FAQ opens with Enter", await page.$eval(".faq details", (e) => e.open));
  await page.evaluate(() => document.querySelectorAll(".rv").forEach((n) => n.classList.add("in")));
  await page.screenshot({ path: path.join(out, "03_planner_desktop.png"), clip: await page.$eval("#plans", (e) => { e.scrollIntoView(); const b = e.getBoundingClientRect(); return { x: 0, y: b.top + scrollY, width: 1440, height: b.height }; }), captureBeyondViewport: true });
  await page.close();
}

// ---------- mobile ----------
{
  const { page, requests, errors } = await open(390, 844);
  await page.evaluate(() => document.querySelectorAll(".rv").forEach((n) => n.classList.add("in")));
  await page.screenshot({ path: path.join(out, "04_home_mobile.png") });
  await page.screenshot({ path: path.join(out, "05_full_page_mobile.png"), fullPage: true });
  check("mobile: no page or CSP errors", errors.length === 0, errors.join(" | "));
  check("mobile: no horizontal scroll", await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), String(await page.evaluate(() => document.documentElement.scrollWidth)));
  check("mobile: menu hidden until opened", await page.$eval("#site-nav", (e) => getComputedStyle(e).display === "none"));
  await page.click(".menu-btn");
  check("mobile: menu opens, aria-expanded true", (await page.$eval(".menu-btn", (e) => e.getAttribute("aria-expanded"))) === "true" && (await page.$eval("#site-nav", (e) => getComputedStyle(e).display !== "none")));
  await page.screenshot({ path: path.join(out, "06_menu_mobile.png") });
  await page.keyboard.press("Escape");
  check("mobile: Escape closes menu and returns focus", (await page.$eval(".menu-btn", (e) => e.getAttribute("aria-expanded"))) === "false" && (await page.evaluate(() => document.activeElement.className)) === "menu-btn");
  // touch target sizes of interactive controls in planner
  await page.evaluate(() => document.querySelector("#plans").scrollIntoView());
  const small = await page.evaluate(() => [...document.querySelectorAll("#planner button, #planner input[type=number], .btn, .menu-btn, .item-toggle .item-name, .term label")].map((e) => { const b = e.getBoundingClientRect(); return { n: (e.getAttribute("aria-label") || e.textContent || e.id).trim().slice(0, 24), w: b.width, h: b.height }; }).filter((x) => x.w && (x.h < 44 || x.w < 44) && x.w < 44));
  check("mobile: buttons and controls are at least 44px tall/wide", small.length === 0, JSON.stringify(small));
  await page.evaluate(() => document.querySelector("#plans").scrollIntoView());
  await new Promise((r) => setTimeout(r, 500));
  await page.screenshot({ path: path.join(out, "07_planner_mobile.png") });
  await page.click("[data-item=sessions] .step:last-of-type");
  check("mobile: planner updates on touch", (await text(page, "#t-week")).startsWith("$"), await text(page, "#t-week"));
  await page.evaluate(axeSource);
  const axe = await page.evaluate(() => axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] }));
  check("axe, mobile: no violations", axe.violations.length === 0, axe.violations.map((v) => v.id).join(","));
  await page.evaluate(() => document.querySelector("#enquire").scrollIntoView());
  await new Promise((r) => setTimeout(r, 500));
  await page.screenshot({ path: path.join(out, "08_enquire_mobile.png") });
  const outgoing = requests.filter((u) => !/^(file:|data:|about:|blob:)/.test(u));
  check("mobile: no outgoing requests", outgoing.length === 0, outgoing.join(", "));
  await page.close();
}

// ---------- small laptop, 200% zoom equivalent, reduced motion, no JS ----------
{
  const { page, errors } = await open(320, 640);
  check("320px wide (200% zoom equivalent): no horizontal scroll", await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), String(await page.evaluate(() => document.documentElement.scrollWidth)));
  await page.close();
}
{
  const page = await browser.newPage();
  await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  await page.setViewport({ width: 1280, height: 800 });
  await page.goto(url);
  const hidden = await page.evaluate(() => [...document.querySelectorAll(".rv")].filter((n) => getComputedStyle(n).opacity === "0").length);
  check("reduced motion: nothing is left hidden", hidden === 0, String(hidden));
  await page.close();
}
{
  const page = await browser.newPage();
  await page.setJavaScriptEnabled(false);
  await page.setViewport({ width: 1280, height: 800 });
  await page.goto(url);
  const hidden = await page.evaluate(() => [...document.querySelectorAll(".rv")].filter((n) => getComputedStyle(n).opacity === "0").length);
  check("no scripts: content still visible and a message explains the planner", hidden === 0 && (await page.$eval("noscript", (e) => e.textContent.length > 0)), String(hidden));
  await page.close();
}

await browser.close();
const failed = results.filter((r) => !r.ok);
fs.writeFileSync(path.join(out, "qa-results.txt"), results.map((r) => (r.ok ? "PASS " : "FAIL ") + r.name + (r.detail ? "  [" + r.detail + "]" : "")).join("\n") + "\n");
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length ? 1 : 0);
