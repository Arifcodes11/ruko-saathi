"use strict";

const assert = require("node:assert/strict");
const { analyze } = require("../src/patterns.js");

let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  console.log(`ok ${passed} - ${name}`);
}

check("flags urgent UPI + OTP hospital scam", () => {
  const result = analyze(
    "Mummy, main hospital mein hoon. Urgent ₹15,000 UPI par bhejo. OTP bhi batao."
  );
  assert.equal(result.risky, true);
  assert.ok(result.reasons.some((r) => r.id === "otp"));
  assert.ok(result.reasons.some((r) => r.id === "urgent-money"));
});

check("flags KYC account-blocked panic", () => {
  const result = analyze("Your account will be blocked today. Complete KYC update urgently and share the verification code.");
  assert.equal(result.risky, true);
});

check("flags AnyDesk remote-access trick", () => {
  const result = analyze("Install AnyDesk so our bank officer can verify your account.");
  assert.equal(result.risky, true);
  assert.ok(result.reasons.some((r) => r.id === "remote"));
});

check("flags WhatsApp pairing-code trick", () => {
  const result = analyze("Enter this pairing code to link device and receive your reward.");
  assert.equal(result.risky, true);
});

check("does not flag a normal family message", () => {
  const result = analyze("Mummy, main ghar aa raha hoon. Khana bana lena, 8 baje milte hain.");
  assert.equal(result.risky, false);
});

check("does not flag a normal order update in normal mode", () => {
  const result = analyze("Your order has been delivered. Thank you for shopping with us.");
  assert.equal(result.risky, false);
});

check("strict mode flags APK download alone", () => {
  const result = analyze("Download this app file: bank-verify.apk", "strict");
  assert.equal(result.risky, true);
});

check("never returns matched private text", () => {
  const result = analyze("Share OTP 123456 immediately");
  assert.equal(JSON.stringify(result).includes("123456"), false);
});

console.log(`\n${passed} tests passed`);
