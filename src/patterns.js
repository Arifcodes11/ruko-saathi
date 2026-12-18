/*
 * Ruko Saathi — local scam-pattern engine.
 * No network. No storage of page text. This file only scores visible text
 * that the content script passes to it, in memory, on the user's device.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.RukoPatterns = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const RULES = [
    {
      id: "otp",
      score: 3,
      label: {
        en: "Someone may be asking for an OTP or verification code",
        hi: "कोई OTP या verification code मांग सकता है",
        hinglish: "Koi OTP ya verification code maang sakta hai",
      },
      patterns: [
        /\botp\b/i,
        /one[\s-]?time password/i,
        /verification code/i,
        /share (the |your )?(code|otp|pin)/i,
        /otp (batao|bhejo|share karo|send karo)/i,
        /(code|otp) (bata|bhej|share)/i,
      ],
    },
    {
      id: "pairing",
      score: 3,
      label: {
        en: "This may be a WhatsApp linked-device / pairing-code trick",
        hi: "यह WhatsApp linked-device या pairing-code की चाल हो सकती है",
        hinglish: "Ye WhatsApp linked-device ya pairing-code ki trick ho sakti hai",
      },
      patterns: [
        /pairing code/i,
        /link(ed)? device/i,
        /scan (this |the )?qr.*(receive|unlock|verify|reward|prize|paise|money)/i,
        /(qr|code) scan karo.*(paise|money|receive|unlock)/i,
        /whatsapp.*(verify|unlock).*(code|qr)/i,
      ],
    },
    {
      id: "remote",
      score: 3,
      label: {
        en: "Remote-access apps can give a stranger control of this device",
        hi: "Remote-access app से कोई अजनबी इस device को control कर सकता है",
        hinglish: "Remote-access app se koi stranger is device ko control kar sakta hai",
      },
      patterns: [
        /\banydesk\b/i,
        /\bteamviewer\b/i,
        /quick ?support/i,
        /rustdesk/i,
        /screen share.*(install|download|app)/i,
        /remote access/i,
      ],
    },
    {
      id: "urgent-money",
      score: 2,
      label: {
        en: "Urgent money / UPI pressure is a common scam sign",
        hi: "जल्दी पैसे या UPI भेजने का दबाव scam का आम संकेत है",
        hinglish: "Jaldi paise ya UPI bhejne ka pressure scam ka common sign hai",
      },
      patterns: [
        /(urgent|turant|jaldi|immediately|abhi).{0,60}(₹|rs\.?|inr|upi|paise|money|bhejo|send|transfer)/i,
        /(₹|rs\.?|inr)\s?[\d,]+.{0,60}(urgent|turant|jaldi|abhi|bhejo|send)/i,
        /(paise|money|amount).{0,40}(bhejo|bhej do|send karo|transfer karo)/i,
        /hospital.{0,60}(paise|money|₹|upi|bhejo)/i,
        /upi id.{0,40}(bhejo|send|pay|payment)/i,
      ],
    },
    {
      id: "kyc-blocked",
      score: 2,
      label: {
        en: "KYC / account-blocked threats are used to create panic",
        hi: "KYC या account-blocked की धमकी डर पैदा करने के लिए इस्तेमाल होती है",
        hinglish: "KYC ya account-blocked ki dhamki dar paida karne ke liye use hoti hai",
      },
      patterns: [
        /\bkyc\b.{0,60}(update|verify|expire|pending|complete|turant|urgent)/i,
        /account.{0,40}(blocked|frozen|suspended|band ho|block ho)/i,
        /(bank|account|sim|number).{0,40}(band|block|deactivate).{0,40}(jayega|hoga|today|aaj)/i,
        /verify now.{0,40}(account|bank|kyc)/i,
      ],
    },
    {
      id: "apk-download",
      score: 2,
      label: {
        en: "Downloading an APK or unknown app outside the Play Store is risky",
        hi: "Play Store के बाहर APK या unknown app download करना risky है",
        hinglish: "Play Store ke bahar APK ya unknown app download karna risky hai",
      },
      patterns: [
        /\.apk\b/i,
        /download (this |the )?app.{0,50}(verify|kyc|bank|reward|paise|money|unlock)/i,
        /app install karo.{0,50}(verify|kyc|paise|money|bank)/i,
      ],
    },
    {
      id: "prize-fee",
      score: 2,
      label: {
        en: "Prize / lottery messages that ask for a fee are usually fraud",
        hi: "Prize या lottery के नाम पर fee मांगना आमतौर पर fraud होता है",
        hinglish: "Prize ya lottery ke naam par fee maangna usually fraud hota hai",
      },
      patterns: [
        /(won|winner|lottery|prize|inaam).{0,70}(fee|charge|pay|bhejo|deposit)/i,
        /(processing|delivery|claim) fee/i,
        /gift card.{0,50}(code|bhejo|send)/i,
      ],
    },
    {
      id: "short-link",
      score: 1,
      label: {
        en: "A shortened link hides the real website address",
        hi: "Shortened link असली website address छिपाता है",
        hinglish: "Shortened link asli website address chhupata hai",
      },
      patterns: [
        /\b(bit\.ly|tinyurl\.com|t\.co|cutt\.ly|rb\.gy|shorturl\.at)\//i,
      ],
    },
  ];

  // Freeze the rule set so page-adjacent code cannot quietly weaken it.
  for (const rule of RULES) {
    Object.freeze(rule.label);
    Object.freeze(rule.patterns);
    Object.freeze(rule);
  }
  Object.freeze(RULES);

  function normalize(text) {
    return String(text || "")
      .replace(/\s+/g, " ")
      .slice(0, 60000)
      .trim();
  }

  /**
   * Score visible page text.
   * Returns only category ids + labels. Never returns the matched text,
   * so callers cannot accidentally store private message content.
   */
  function analyze(text, sensitivity) {
    const clean = normalize(text);
    const threshold = sensitivity === "strict" ? 2 : 3;
    if (!clean) return { score: 0, threshold, risky: false, reasons: [] };

    const reasons = [];
    let score = 0;
    for (const rule of RULES) {
      if (rule.patterns.some((pattern) => pattern.test(clean))) {
        score += rule.score;
        reasons.push({ id: rule.id, score: rule.score, label: rule.label });
      }
    }
    reasons.sort((a, b) => b.score - a.score);
    return { score, threshold, risky: score >= threshold, reasons };
  }

  return Object.freeze({ RULES, analyze, normalize });
});
