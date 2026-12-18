"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const manifest = JSON.parse(read("manifest.json"));

let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  console.log(`ok ${passed} - ${name}`);
}

check("manifest is MV3 with least-privilege permissions", () => {
  assert.equal(manifest.manifest_version, 3);
  assert.deepEqual(
    [...manifest.permissions].sort(),
    ["activeTab", "contextMenus", "scripting", "storage"]
  );
  assert.deepEqual(manifest.host_permissions, [
    "https://web.whatsapp.com/*",
    "https://mail.google.com/*",
  ]);
});

check("websites cannot message the extension", () => {
  assert.deepEqual(manifest.externally_connectable, { matches: [] });
});

check("extension pages have a strict CSP with no network", () => {
  const csp = manifest.content_security_policy.extension_pages;
  assert.match(csp, /script-src 'self'/);
  assert.match(csp, /object-src 'self'/);
  assert.match(csp, /connect-src 'none'/);
  assert.match(csp, /frame-ancestors 'none'/);
  assert.doesNotMatch(csp, /unsafe-eval|unsafe-inline|https?:/);
});

check("no remote code, eval, or network calls in extension JS", () => {
  for (const file of ["src/patterns.js", "src/content.js", "src/popup.js", "src/background.js", "src/demo.js"]) {
    const code = read(file);
    assert.doesNotMatch(code, /\beval\s*\(/, file);
    assert.doesNotMatch(code, /new Function\s*\(/, file);
    assert.doesNotMatch(code, /\bfetch\s*\(/, file);
    assert.doesNotMatch(code, /XMLHttpRequest|WebSocket/, file);
    assert.doesNotMatch(code, /https?:\/\//, file);
  }
});

check("extension HTML has no inline scripts or handlers", () => {
  for (const file of ["src/popup.html", "src/demo.html"]) {
    const html = read(file);
    assert.doesNotMatch(html, /\son\w+\s*=/i, file);
    assert.doesNotMatch(html, /<script(?![^>]+src=)/i, file);
    assert.doesNotMatch(html, /https?:\/\//, file);
  }
});

check("content script verifies message sender and uses closed shadow DOM", () => {
  const code = read("src/content.js");
  assert.match(code, /sender\.id !== chrome\.runtime\.id/);
  assert.match(code, /attachShadow\(\{ mode: "closed" \}\)/);
  assert.doesNotMatch(code, /ruko:check-now/);
});

check("content script never reads typed input values", () => {
  const code = read("src/content.js");
  assert.doesNotMatch(code, /\.value\b/);
  assert.match(code, /innerText/);
});

check("settings are whitelist-validated before use", () => {
  const content = read("src/content.js");
  const popup = read("src/popup.js");
  assert.match(content, /function sanitizeSettings/);
  assert.match(popup, /function cleanSettings/);
  assert.ok(content.includes("{7,15}"));
});

console.log(`\n${passed} security tests passed`);
