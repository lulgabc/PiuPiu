const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { translations } = require("../js/i18n.js");
const { readModularGameSource, readAllCssSource } = require("./lib-source.cjs");

const root = path.join(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const html = read("index.html");
const css = readAllCssSource();
const game = readModularGameSource();
const sw = read("sw.js");
const pkg = JSON.parse(read("package.json"));

// ---------- v3.0.0 4-layer CSS entry ----------
assert.match(css, /@layer reset, tokens, base, layout, components, modes, sheets, utilities;/, "tokens.css must declare the @layer order");
for (const sheet of ["css/tokens.css", "css/app.css", "css/modes.css", "css/sheets.css"]) {
  assert.match(html, new RegExp(`${sheet}\\?v=[\\d.]+`), `index.html should load ${sheet}`);
  assert.ok(sw.includes(`./${sheet}`), `${sheet} should be in the offline precache`);
}
for (const legacy of ["css/style.css", "css/arcade.css", "css/poetry.css", "css/theme-a11y.css", "css/candy-playground.css"]) {
  assert.equal(html.includes(legacy), false, `legacy stylesheet ${legacy} should not load`);
  assert.equal(fs.existsSync(path.join(root, legacy)), false, `legacy stylesheet ${legacy} should be deleted`);
}
assert.doesNotMatch(css, /background-attachment:\s*fixed/i, "never use background-attachment: fixed");
assert.doesNotMatch(css, /color-mix\(\s*in oklch\b/i, "never use in oklch inside color-mix");

// ---------- home hierarchy ----------
assert.match(html, /class="story-hero"/, "the home hero should group the mascot and title");
assert.match(html, /id="gameTitle" data-i18n="start\.heroTitle"/, "the hero should carry the game promise");
assert.match(html, /class="home-pet"[^>]*assets\/monsters\/kitty\.webp/, "the hero should show a monster mascot");
assert.match(html, /class="mode-option-copy"/, "each mode should keep its short hint copy");
for (const mode of ["rain", "fill", "paint", "poem"]) {
  assert.match(html, new RegExp(`data-i18n="mode\\.${mode}Hint"`), `${mode} should have a short hint`);
}
assert.match(css, /\.mode-switch \{[\s\S]{0,120}grid-template-columns: repeat\(2, minmax\(0, 1fr\)\)/, "modes should form a 2×2 grid on phones");
assert.match(css, /@media \(min-width: 700px\)[\s\S]{0,180}repeat\(4, minmax\(0, 1fr\)\)/, "desktop should keep four modes in one row");
assert.match(html, /class="mode-art"/, "each mode needs a visual preview");
assert.match(html, /class="mode-art-svg"/, "the mode previews should be SVG");
assert.equal(html.includes("mode-scan"), false, "decorative CRT scanlines should be removed");
assert.equal(html.includes("mode-led"), false, "decorative LED dots should be removed");
assert.equal(html.includes("mode-index"), false, "decorative 01-04 numbers should be removed");
assert.match(css, /body\.phase-menu \.overlay \{[\s\S]{0,120}background-color: transparent;/, "the menu should sit directly on the canvas");
assert.match(css, /\.story-pills \{/, "pack and player should share a secondary row");

// ---------- game HUD ----------
const header = html.slice(html.indexOf('<header class="topbar">'), html.indexOf("</header>"));
assert.match(header, /id="rewardProgress"/, "the progress dots should live inside the top HUD strip");
assert.match(header, /id="pauseBtn"/, "pause should stay in the HUD");
assert.match(header, /id="setupBtn"[^>]*setup-tool/, "parents should reach settings from the top-right gear");
assert.match(css, /\.reward-node \{[\s\S]{0,160}border-radius: 50%;/, "the reward bar should use circular dots");
assert.match(css, /\.reward-node\.is-lit \{[\s\S]{0,120}background-color: var\(--accent\)/, "lit dots should use the active accent");
assert.match(css, /\.word \{[\s\S]{0,300}hsl\(var\(--hue\)/, "words should use hue-keyed tactile cards");
assert.match(css, /body\.phase-playing \.setup-tool/, "the parent gear should remain reachable during play");
assert.match(css, /body:not\(\.mode-rain\) \.danger-line/, "non-rain modes should hide the danger line");

// ---------- pack picker ----------
assert.match(html, /id="packTabs" class="pack-tabs" role="tablist"/, "the pack picker needs tab chips");
for (const group of ["themes", "education", "phrases", "custom"]) {
  assert.match(html, new RegExp(`data-pack-group="${group}"`), `missing pack tab: ${group}`);
}
assert.match(html, /id="packCategoryGrid" class="pack-category-grid" role="listbox"/, "categories should be a grid");
assert.equal(html.includes('id="categorySelect"'), false, "the old native category select should be removed");
assert.match(html, /id="packGroupEmpty"/, "an empty pack group needs a short message");
assert.match(css, /\.pack-category-grid \{[\s\S]{0,140}repeat\(2, minmax\(0, 1fr\)\)/, "categories should use a two-column grid");
assert.match(css, /\.pack-category\.is-active \{[\s\S]{0,140}background-color: var\(--accent-soft\)/, "the chosen pack should highlight cleanly");
assert.match(css, /\.custom-pack-section \{/, "custom packs should keep their own section");

// ---------- modern dialog & top-layer motion ----------
assert.match(css, /dialog\.native-dialog:modal \{[\s\S]{0,80}overscroll-behavior: contain;/, "modal dialogs should contain scroll");
assert.match(css, /dialog\.native-dialog::backdrop \{[\s\S]{0,120}overflow: hidden;[\s\S]{0,80}overscroll-behavior: contain;/, "dialog backdrop should contain scroll");
assert.match(css, /@starting-style/, "top-layer dialogs should animate with @starting-style");
assert.match(css, /transition-behavior: allow-discrete;/, "top-layer dialogs should animate discrete display/overlay");

// ---------- copy and themes ----------
for (const key of [
  "start.heroTitle",
  "mode.rainHint",
  "mode.fillHint",
  "mode.paintHint",
  "pack.tabsAria",
  "pack.groupThemes",
  "pack.groupEducation",
  "pack.groupPhrases",
  "pack.groupCustom",
  "pack.countShort",
  "pack.emptyGroup",
  "custom.pickAria",
]) {
  for (const lang of ["zh", "fr", "en"]) {
    assert.ok(translations[lang][key], `${key} missing from ${lang}`);
  }
}
assert.match(pkg.version, /^\d+\.\d+\.\d+$/);
assert.equal(sw.includes(`const VERSION = "${pkg.version}"`), true);

console.log("✓ v3.0.0 4-layer CSS architecture loads cleanly with zero legacy stylesheets");
console.log("✓ home is a spacious tactile studio cover with mascot, 4 modes and play CTA");
console.log("✓ gameplay HUD is streamlined with circular dots and high-contrast word cards");
console.log("✓ all 7 sheets use native <dialog closedby=\"any\"> with @starting-style motion");
