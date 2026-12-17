// Prints WCAG contrast ratios for the colour pairs used in the template (not part of the buyer package).
const lum = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const pairs = [
  ["body text on dark", "#F2EEE4", "#0E1511", 4.5],
  ["muted text on dark", "#AEBBB1", "#0E1511", 4.5],
  ["muted text on dark card", "#AEBBB1", "#1F2C24", 4.5],
  ["muted text on dark band", "#AEBBB1", "#16201A", 4.5],
  ["accent (volt) on dark", "#CFF03A", "#0E1511", 4.5],
  ["accent (volt) on dark card selected", "#CFF03A", "#22332A", 4.5],
  ["dark text on accent button", "#0E1511", "#CFF03A", 4.5],
  ["body text on bone", "#0E1511", "#F2EEE4", 4.5],
  ["muted text on bone", "#475247", "#F2EEE4", 4.5],
  ["muted text on white quote card", "#475247", "#FFFFFF", 4.5],
  ["green label/link on bone", "#1F4A30", "#F2EEE4", 4.5],
  ["accent text on dark summary button", "#CFF03A", "#0E1511", 4.5],
  ["muted text on summary (bone)", "#475247", "#F2EEE4", 4.5],
  ["error text on dark form", "#FFB4A3", "#1F2C24", 4.5],
  ["disabled button text (not required, shown)", "#5B6258", "#D4CDBC", 3],
  ["checkbox/input border on dark (needs 3:1)", "#8FA397", "#0E1511", 3],
  ["checkbox border on dark card (needs 3:1)", "#8FA397", "#1F2C24", 3],
  ["focus ring on dark (needs 3:1)", "#CFF03A", "#0E1511", 3],
  ["focus ring on bone (needs 3:1)", "#1F4A30", "#F2EEE4", 3]
];
let bad = 0;
for (const [n, f, b, min] of pairs) {
  const r = ratio(f, b);
  if (r < min) bad++;
  console.log(`${r >= min ? "ok  " : "LOW "} ${r.toFixed(2)}:1  (needs ${min}:1)  ${n}  ${f} on ${b}`);
}
process.exit(bad ? 1 : 0);
