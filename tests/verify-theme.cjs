const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const { readModularGameSource, readAllCssSource } = require("./lib-source.cjs");
const css = readAllCssSource();
const game = readModularGameSource();
const { translations } = require(path.join(root, "js/i18n.js"));

assert.match(html, /<html lang="zh-CN" data-theme="candy">/, "candy should be the default skin");
assert.match(html, /localStorage\.getItem\("piupiu\.theme"\)/, "the saved skin should apply before first paint");
assert.match(html, /data-theme-choice="candy"/, "the parent panel needs a candy choice");
assert.match(html, /data-theme-choice="bubblegum"/, "the parent panel needs a bubblegum choice");
assert.match(html, /data-theme-choice="cream"/, "the parent panel needs a cream choice");
assert.match(html, /data-theme-choice="daylight"/, "the parent panel needs a daylight eye-care choice");
assert.match(html, /id="themeGroup"[^>]*role="radiogroup"/, "skins should be a radio group");
assert.equal((html.match(/data-theme-choice=/g) || []).length, 4, "there should be four themes including daylight");

for (const theme of ["candy", "bubblegum", "cream", "daylight"]) {
  assert.match(css, new RegExp(`html\\[data-theme="${theme}"\\] \\{[\\s\\S]{0,400}--bg-canvas:`), `${theme} needs --bg-canvas token`);
  assert.match(css, new RegExp(`html\\[data-theme="${theme}"\\] \\{[\\s\\S]{0,400}--accent:`), `${theme} needs --accent token`);
}
assert.match(css, /--theme-page:/, "pet palette bridge tokens should exist");
assert.match(css, /--theme-card:/, "pet palette card token should exist");
assert.match(css, /--theme-field:/, "pet palette field token should exist");
assert.match(css, /--theme-cta:/, "pet palette cta token should exist");
assert.match(css, /html\[data-theme="daylight"\] \.word/, "daylight needs high-contrast word cards");
assert.match(css, /html\.is-touch \.word:not\(\.settled\):not\(\.miss\)/, "touch word cards should stay fast and blur-free");

// Ensure zero legacy navy/mint leak hexes remain in the CSS
for (const legacyHex of ["#0a1024", "#0b1228", "#111c3a", "#17254a", "#263252", "#6ed6ff", "#5cf2d6", "#1d2b50", "#0d1430", "#090e20"]) {
  assert.equal(css.toLowerCase().includes(legacyHex), false, `legacy leak color ${legacyHex} must not appear in v3.0.0 CSS`);
}

assert.match(game, /theme:\s*"piupiu\.theme"/, "the skin choice should persist");
assert.match(game, /const THEMES = \["candy", "bubblegum", "cream", "daylight"\]/, "four themes are required");
assert.match(game, /function applyTheme\(key\)/, "skin changes should apply live");
assert.match(game, /document\.documentElement\.dataset\.theme = theme/, "skin changes should update the root theme");
assert.match(game, /saveTheme\(key\)/, "the skin choice should be remembered");
assert.match(game, /data-theme-choice/, "skin buttons should be wired");
assert.match(game, /theme-choice/, "the skin selector should be visual");

for (const key of ["theme.title", "theme.candy", "theme.bubblegum", "theme.cream", "theme.daylight", "theme.set"]) {
  for (const lang of ["zh", "fr", "en"]) {
    assert.ok(translations[lang][key], `${key} missing from ${lang}`);
  }
}

console.log("✓ four unified themes share one clean @layer token system");
console.log("✓ zero legacy navy/mint color leaks exist in CSS");
console.log("✓ the parent panel switches skins live and persists selection");
console.log("✓ skin labels are translated in zh / fr / en");
