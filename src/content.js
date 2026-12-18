/*
 * Ruko Saathi content script.
 * Privacy rules:
 * - Reads visible page text only, in memory, on this device.
 * - Never reads input/textarea values (so OTPs typed by the user are untouched).
 * - Never stores or sends page text, messages, or matched snippets.
 * - Only settings (language, family number, on/off) live in chrome.storage.local.
 */
(function () {
  "use strict";
  if (window.__rukoSaathiLoaded) return;
  window.__rukoSaathiLoaded = true;

  const COPY = {
    en: {
      title: "RUKO!",
      subtitle: "Pause. Think. Then click.",
      intro: "This page shows signs commonly used in scams:",
      checks: [
        "Never share an OTP, PIN or verification code with anyone.",
        "Before sending money, call the person on their known number.",
        "Do not install apps or scan QR codes sent by strangers.",
      ],
      read: "🔊 Read aloud",
      call: "📞 Call family first",
      callMissing: "Add a family number in Ruko settings",
      continueWait: (s) => `I verified — continue (${s})`,
      continueReady: "I verified — continue",
      safe: "This does not prove a scam. It is a pause so you can verify safely.",
      familyWord: "Your family word",
      speech:
        "Ruko. This page shows scam warning signs. Never share your OTP. Before sending money, call the person on their known number.",
    },
    hi: {
      title: "रुको!",
      subtitle: "रुको। सोचो। फिर click करो।",
      intro: "इस page पर scam में इस्तेमाल होने वाले संकेत दिख रहे हैं:",
      checks: [
        "OTP, PIN या verification code किसी को भी मत बताओ।",
        "पैसे भेजने से पहले उस व्यक्ति को उसके जाने-पहचाने number पर call करो।",
        "अजनबी के भेजे app install मत करो और QR code scan मत करो।",
      ],
      read: "🔊 सुनो",
      call: "📞 पहले परिवार को call करो",
      callMissing: "Ruko settings में परिवार का number जोड़ो",
      continueWait: (s) => `मैंने verify कर लिया — आगे बढ़ो (${s})`,
      continueReady: "मैंने verify कर लिया — आगे बढ़ो",
      safe: "यह scam का सबूत नहीं है। यह सिर्फ सुरक्षित तरीके से verify करने के लिए एक pause है।",
      familyWord: "आपका family word",
      speech:
        "रुको। इस page पर scam के संकेत दिख रहे हैं। अपना OTP किसी को मत बताओ। पैसे भेजने से पहले उस व्यक्ति को उसके जाने पहचाने number पर call करो।",
    },
    hinglish: {
      title: "RUKO!",
      subtitle: "Ruko. Socho. Phir click karo.",
      intro: "Is page par scam wale signs dikh rahe hain:",
      checks: [
        "OTP, PIN ya verification code kisi ko bhi mat batao.",
        "Paise bhejne se pehle us person ko uske known number par call karo.",
        "Stranger ke bheje app install mat karo, QR code scan mat karo.",
      ],
      read: "🔊 Suno",
      call: "📞 Pehle family ko call karo",
      callMissing: "Ruko settings mein family number add karo",
      continueWait: (s) => `Maine verify kar liya — continue (${s})`,
      continueReady: "Maine verify kar liya — continue",
      safe: "Ye scam ka proof nahi hai. Ye sirf safely verify karne ke liye ek pause hai.",
      familyWord: "Aapka family word",
      speech:
        "Ruko. Is page par scam ke signs dikh rahe hain. Apna OTP kisi ko mat batao. Paise bhejne se pehle us person ko uske known number par call karo.",
    },
  };

  const DEFAULTS = {
    enabled: true,
    language: "hinglish",
    familyPhone: "",
    verificationWord: "",
    sensitivity: "normal",
    pauseSeconds: 5,
  };

  let settings = { ...DEFAULTS };
  let bannerHost = null;
  let bannerActive = false;
  let bannerGuardTimer = null;
  let scanTimer = null;
  let lastFingerprint = "";
  let lastShownAt = 0;
  let lastScanAt = 0;
  const COOLDOWN_MS = 10 * 60 * 1000;
  const MIN_SCAN_INTERVAL_MS = 700;

  // Treat stored settings as untrusted input: whitelist and clamp every value
  // before it can reach the DOM, a tel: link, or the speech engine.
  function sanitizeSettings(raw) {
    const input = raw && typeof raw === "object" ? raw : {};
    const phone = String(input.familyPhone || "").replace(/[\s()-]/g, "");
    return {
      enabled: input.enabled !== false,
      language: ["en", "hi", "hinglish"].includes(input.language) ? input.language : "hinglish",
      familyPhone: /^\+?\d{7,15}$/.test(phone) ? phone : "",
      verificationWord: String(input.verificationWord || "")
        .replace(/[^\p{L}\p{N} ]/gu, "")
        .trim()
        .slice(0, 24),
      sensitivity: input.sensitivity === "strict" ? "strict" : "normal",
      pauseSeconds: [3, 5, 10].includes(Number(input.pauseSeconds))
        ? Number(input.pauseSeconds)
        : 5,
    };
  }

  function loadSettings() {
    return new Promise((resolve) => {
      try {
        chrome.storage.local.get(DEFAULTS, (items) => {
          settings = sanitizeSettings(items);
          resolve(settings);
        });
      } catch (_) {
        settings = sanitizeSettings(settings);
        resolve(settings);
      }
    });
  }

  function visibleText() {
    // innerText reflects rendered/visible text and excludes input values.
    const text = document.body ? document.body.innerText || "" : "";
    return text.slice(0, 60000);
  }

  function fingerprint(reasons) {
    return reasons.map((r) => r.id).sort().join("+");
  }

  function closeBanner() {
    bannerActive = false;
    if (bannerGuardTimer) clearInterval(bannerGuardTimer);
    bannerGuardTimer = null;
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    if (bannerHost) bannerHost.remove();
    bannerHost = null;
    document.documentElement.style.overflow = "";
  }

  // A hostile page must not silently delete or hide the warning. While the
  // banner is active, restore its host if page script tampers with it.
  function guardBanner() {
    if (!bannerActive || !bannerHost) return;
    bannerHost.style.setProperty("display", "block", "important");
    bannerHost.style.setProperty("position", "fixed", "important");
    bannerHost.style.setProperty("inset", "0", "important");
    bannerHost.style.setProperty("z-index", "2147483647", "important");
    if (!bannerHost.isConnected) document.documentElement.appendChild(bannerHost);
    document.documentElement.style.overflow = "hidden";
  }

  function speak(copy, language) {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(copy.speech);
    utterance.lang = language === "en" ? "en-IN" : "hi-IN";
    utterance.rate = 0.92;
    window.speechSynthesis.speak(utterance);
  }

  function showBanner(result) {
    if (bannerHost) return;
    const language = COPY[settings.language] ? settings.language : "hinglish";
    const copy = COPY[language];
    const phone = settings.familyPhone;
    const verificationWord = settings.verificationWord;
    const pauseSeconds = settings.pauseSeconds;

    bannerHost = document.createElement("div");
    bannerHost.id =
      "ruko-" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    bannerHost.setAttribute("aria-hidden", "false");
    // Closed shadow root: page JavaScript cannot reach in to read the family
    // word, change the phone number, or click Continue for the user.
    const shadow = bannerHost.attachShadow({ mode: "closed" });
    const reasonsHtml = result.reasons
      .slice(0, 3)
      .map((r) => `<li>${escapeHtml(r.label[language] || r.label.en)}</li>`)
      .join("");
    const checksHtml = copy.checks.map((c) => `<li>${escapeHtml(c)}</li>`).join("");

    shadow.innerHTML = `
      <style>
        :host { all: initial; }
        * { box-sizing: border-box; font-family: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; }
        .overlay {
          position: fixed; inset: 0; z-index: 2147483647;
          background: rgba(0,0,0,.72); backdrop-filter: blur(3px);
          display: flex; align-items: center; justify-content: center; padding: 18px;
          animation: fade .22s ease-out;
        }
        .card {
          width: min(560px, 100%); max-height: calc(100vh - 36px); overflow: auto;
          background: #fff; color: #111; border: 3px solid #111; border-radius: 24px;
          padding: 26px; box-shadow: 10px 10px 0 #111; animation: rise .28s ease-out;
        }
        .badge {
          display: inline-flex; align-items: center; gap: 8px; background: #111; color: #fff;
          border-radius: 999px; padding: 7px 12px; font-size: 13px; font-weight: 800; letter-spacing: .08em;
        }
        .stop {
          width: 74px; height: 74px; margin: 18px 0 10px; display: grid; place-items: center;
          background: #d71920; color: #fff; font-weight: 900; font-size: 15px;
          clip-path: polygon(30% 0,70% 0,100% 30%,100% 70%,70% 100%,30% 100%,0 70%,0 30%);
          animation: pulse 1.4s ease-in-out infinite;
        }
        h1 { margin: 0; font-size: clamp(42px, 9vw, 64px); line-height: .95; letter-spacing: -.04em; }
        .subtitle { margin: 8px 0 18px; font-size: 20px; font-weight: 750; }
        .intro { font-size: 17px; line-height: 1.45; margin: 0 0 10px; }
        ul { margin: 8px 0 16px; padding-left: 22px; font-size: 16.5px; line-height: 1.5; }
        .checks { background: #f3f3f3; border: 1.5px solid #ddd; border-radius: 16px; padding: 14px 14px 6px; }
        .checks ul { margin-top: 0; }
        .actions { display: grid; gap: 10px; margin-top: 18px; }
        button, a.btn {
          appearance: none; border: 2px solid #111; border-radius: 14px; padding: 15px 16px;
          font-size: 17px; font-weight: 850; text-align: center; text-decoration: none; cursor: pointer;
          background: #fff; color: #111; transition: transform .15s ease, background .15s ease;
        }
        button:hover:not(:disabled), a.btn:hover { transform: translateY(-1px); background: #f3f3f3; }
        .primary { background: #111; color: #fff; }
        .primary:hover:not(:disabled) { background: #222; }
        button:disabled { opacity: .45; cursor: not-allowed; }
        .safe { margin: 14px 0 0; color: #555; font-size: 13.5px; line-height: 1.45; text-align: center; }
        .family-word {
          margin-top: 14px; padding: 11px 13px; border: 1.5px dashed #111; border-radius: 13px;
          background: #fafafa; font-size: 15px; text-align: center;
        }
        .family-word strong { font-size: 18px; letter-spacing: .02em; }
        @keyframes fade { from { opacity: 0; } }
        @keyframes rise { from { opacity: 0; transform: translateY(14px) scale(.985); } }
        @keyframes pulse { 0%,100% { transform: scale(1); } 50% { transform: scale(1.055); } }
        @media (prefers-reduced-motion: reduce) { * { animation: none !important; transition: none !important; } }
      </style>
      <div class="overlay" role="alertdialog" aria-modal="true" aria-labelledby="ruko-title">
        <section class="card">
          <span class="badge">🛑 RUKO SAATHI</span>
          <div class="stop" aria-hidden="true">STOP</div>
          <h1 id="ruko-title">${escapeHtml(copy.title)}</h1>
          <p class="subtitle">${escapeHtml(copy.subtitle)}</p>
          <p class="intro">${escapeHtml(copy.intro)}</p>
          <ul>${reasonsHtml}</ul>
          <div class="checks"><ul>${checksHtml}</ul></div>
          <div class="actions">
            <button type="button" id="ruko-read">${escapeHtml(copy.read)}</button>
            ${
              phone
                ? `<a class="btn primary" id="ruko-call" href="tel:${escapeHtml(phone)}">${escapeHtml(copy.call)}</a>`
                : `<button type="button" disabled>${escapeHtml(copy.callMissing)}</button>`
            }
            <button type="button" id="ruko-continue" disabled></button>
          </div>
          ${
            verificationWord
              ? `<p class="family-word">${escapeHtml(copy.familyWord)}: <strong>${escapeHtml(verificationWord)}</strong></p>`
              : ""
          }
          <p class="safe">${escapeHtml(copy.safe)}</p>
        </section>
      </div>`;

    document.documentElement.appendChild(bannerHost);
    bannerActive = true;
    guardBanner();
    bannerGuardTimer = setInterval(guardBanner, 500);

    const continueBtn = shadow.getElementById("ruko-continue");
    const readBtn = shadow.getElementById("ruko-read");
    readBtn.addEventListener("click", () => speak(copy, language));
    continueBtn.addEventListener("click", closeBanner);

    let remaining = pauseSeconds;
    const renderCountdown = () => {
      if (remaining > 0) {
        continueBtn.disabled = true;
        continueBtn.textContent = copy.continueWait(remaining);
      } else {
        continueBtn.disabled = false;
        continueBtn.textContent = copy.continueReady;
        continueBtn.focus();
      }
    };
    renderCountdown();
    if (remaining > 0) {
      const timer = setInterval(() => {
        remaining -= 1;
        renderCountdown();
        if (remaining <= 0) clearInterval(timer);
      }, 1000);
    }
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    })[ch]);
  }

  async function scan(force) {
    const startedAt = Date.now();
    if (!force && startedAt - lastScanAt < MIN_SCAN_INTERVAL_MS) return;
    lastScanAt = startedAt;
    await loadSettings();
    if (!settings.enabled || bannerHost) return;
    if (!window.RukoPatterns) return;
    const result = window.RukoPatterns.analyze(visibleText(), settings.sensitivity);
    if (!result.risky) return;
    const print = fingerprint(result.reasons);
    const now = Date.now();
    if (!force && print === lastFingerprint && now - lastShownAt < COOLDOWN_MS) return;
    lastFingerprint = print;
    lastShownAt = now;
    showBanner(result);
  }

  function scheduleScan() {
    clearTimeout(scanTimer);
    scanTimer = setTimeout(() => scan(false), 1200);
  }

  if (typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.onMessage) {
    chrome.runtime.onMessage.addListener((message, sender) => {
      // Only this extension itself may trigger a check. Websites and other
      // extensions cannot spoof the message (externally_connectable is empty).
      if (!sender || sender.id !== chrome.runtime.id) return;
      if (message && message.type === "RUKO_CHECK_NOW") scan(true);
    });
  }

  const observer = new MutationObserver((mutations) => {
    if (bannerHost) return;
    // Ignore mutations caused by our own host element.
    if (mutations.every((m) => bannerHost && m.target === bannerHost)) return;
    scheduleScan();
  });

  function start() {
    if (!document.body) return;
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    setTimeout(() => scan(false), 900);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
