const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const { readModularGameSource, readAllCssSource } = require("./lib-source.cjs");
const css = readAllCssSource();
const game = readModularGameSource();
const i18n = fs.readFileSync(path.join(root, "js/i18n.js"), "utf8");

// ---------- child-first home ----------
assert.match(html, /id="startPanel" class="panel start-panel"/);
assert.match(html, /class="start-mascot"/, "the home screen should have a mascot");
assert.match(html, /class="story-hero"/, "the home should group the mascot and question into a clean hero");
assert.match(html, /class="home-pet"[^>]*assets\/monsters\/kitty\.webp/, "the hero should show a monster mascot");
assert.match(html, /id="gameTitle" data-i18n="start\.heroTitle"/, "the hero should ask what to play");
assert.match(html, /class="mode-option-copy"/, "each mode should carry a short hint");
for (const mode of ["rain", "fill", "paint", "poem"]) {
  assert.match(html, new RegExp(`data-i18n="mode\\.${mode}Hint"`), `${mode} needs a short hint`);
}
assert.equal(html.includes('id="playSteps"'), false, "the old step strip should be removed");
assert.match(html, /id="packBtn" class="pack-pill"/, "the word pack should be a compact pill");
assert.match(html, /id="packSummary"/, "the pack pill should summarise the current selection");
assert.match(html, /id="setupBtn"[^>]*class="[^"]*home-settings/, "parents should have a compact settings entry");
assert.match(html, /id="installBtn" class="home-install/, "install should remain a compact home shortcut");
assert.match(html, /id="bestLine" class="best home-best"/, "the best score should be compact");

// ---------- settings & native dialogs ----------
for (const sheetId of ["installSheet", "playerSheet", "boardSheet", "packSheet", "poetrySheet", "petSheet", "setupSheet"]) {
  assert.match(html, new RegExp(`<dialog id="${sheetId}"[^>]*closedby="any"`), `${sheetId} should be a light-dismiss native <dialog>`);
}
assert.doesNotMatch(html, /<dialog[^>]*role="dialog"/, "native <dialog> must not carry redundant role=dialog");
assert.doesNotMatch(html, /<dialog[^>]*aria-modal=/, "native <dialog> must not carry redundant aria-modal");
assert.match(html, /id="packPreviewIcon"/, "the picker should preview the chosen pack");
assert.match(html, /id="packDone"/, "the picker needs a done control");
assert.ok(!html.includes('id="setupPackSection"'), "the parent sheet should not mix in word packs");
assert.match(html, /id="setupVoiceSection"/, "voice selection belongs in settings");
assert.match(html, /id="setupParentSection"/, "parent notes belong in settings");
assert.match(html, /id="setupClose"/, "the settings drawer needs a close control");
assert.match(html, /id="setupDone"/, "the settings drawer needs a done control");
assert.match(html, /id="voiceSelect"/, "voice selection should still exist");
assert.match(html, /id="voicePreview"/, "voice preview should still exist");
assert.doesNotMatch(html, /id="voicePopover"/, "the old voice popover should be gone");
assert.match(game, /function syncPhaseClass\(/, "the page should track game phase");
assert.match(game, /function openSetup\(/, "settings should open from the home shortcuts");
assert.match(game, /function closeSetup\(/, "settings should close cleanly");
assert.match(css, /\.mode-switch \{[\s\S]{0,120}grid-template-columns: repeat\(2, minmax\(0, 1fr\)\)/, "four modes should form a 2×2 grid on phones");
assert.match(css, /@media \(min-width: 700px\)[\s\S]{0,180}repeat\(4, minmax\(0, 1fr\)\)/, "desktop should keep four modes in one row");
assert.match(css, /\.mode-option\.is-active \{/, "the selected mode should have a clear active state");
assert.match(css, /\.mode-art \{[\s\S]{0,160}block-size: 74px/, "each mode needs a mini screen");
assert.match(css, /\.story-hero \{/, "the home hero needs its own layout");
assert.match(css, /\.story-pills \{/, "pack and player should share a quiet meta row");
assert.match(game, /renderVoiceOptions\(\);/, "voice labels should refresh with the language");

// ---------- quiet menu ----------
assert.match(css, /body\.phase-menu \.hud,/, "menu mode should hide the HUD");
assert.match(css, /body\.phase-menu \.reward-progress,/, "menu mode should hide the star beam");
assert.match(css, /body\.phase-menu \.controls,/, "menu mode should hide the input footer");
assert.match(css, /body\.phase-menu #pauseBtn/, "menu mode should hide pause");
assert.match(css, /\.start-mascot \{/, "the mascot should be styled");
assert.match(css, /\.pack-pill,[\s\S]{0,40}\.player-pill \{/, "the pack and player pills should be styled");
assert.match(html, /id="speedBtn"/, "the falling-speed control belongs in the gameplay HUD");
assert.ok(
  html.indexOf('id="speedBtn"') < html.indexOf('id="startPanel"'),
  "the speed control must sit outside the home panel",
);
assert.match(css, /\.speed-tool \{/, "the speed control should be styled");
assert.ok(!html.includes('class="key-hint"'), "home buttons should not carry decorative arrows");
assert.ok(!html.includes('pack-pill-chevron'), "the pack button should not carry an arrow");
assert.ok(!html.includes('player-pill-chevron'), "the player button should not carry an arrow");
assert.equal(html.includes('id="correctStat"'), false, "redundant #correctStat dead DOM should be removed");
assert.equal(html.includes('id="pileStat"'), false, "redundant #pileStat dead DOM should be removed");
assert.match(css, /\.score-stat strong \{[\s\S]{0,100}font-size: 1\.35rem/, "the score should dominate the HUD");
assert.match(css, /@media \(max-width: 350px\)[\s\S]{0,100}\.stat-label \{\s*display: none;/, "ultra-narrow phones should keep the HUD compact");
assert.match(css, /body\.phase-playing \.lang-select/, "language should leave the play HUD");
assert.match(css, /dialog\.native-dialog/, "sheets should share native dialog styling");
assert.match(css, /\.pack-preview,[\s\S]{0,40}\.poetry-preview \{/, "the chosen pack should have a visual preview");

// ---------- translations ----------
for (const key of ["setup.title", "setup.done", "setup.parent", "setup.parentButton", "install.short"]) {
  const matches = i18n.match(new RegExp(`"${key.replace(/\./g, "\\.")}"`, "g")) || [];
  assert.equal(matches.length, 3, `${key} should be translated in zh / fr / en`);
}

console.log("✓ home screen leads with a clean hero, four modes and one tactile play CTA");
console.log("✓ word packs, voice, install and parent notes use native light-dismiss dialogs");
console.log("✓ menu mode hides the HUD, star dots and input footer");
