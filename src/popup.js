"use strict";

const DEFAULTS = {
  enabled: true,
  language: "hinglish",
  familyPhone: "",
  verificationWord: "",
  sensitivity: "normal",
  pauseSeconds: 5,
};

const els = {
  enabled: document.getElementById("enabled"),
  language: document.getElementById("language"),
  familyPhone: document.getElementById("familyPhone"),
  verificationWord: document.getElementById("verificationWord"),
  sensitivity: document.getElementById("sensitivity"),
  pauseSeconds: document.getElementById("pauseSeconds"),
  status: document.getElementById("status"),
  checkPage: document.getElementById("checkPage"),
  openDemo: document.getElementById("openDemo"),
};

// Settings are validated before saving and again before use in the content
// script, so corrupted or tampered storage cannot inject markup or links.
function cleanPhone(value) {
  const phone = String(value || "").replace(/[\s()-]/g, "");
  return /^\+?\d{7,15}$/.test(phone) ? phone : "";
}
function cleanWord(value) {
  return String(value || "").replace(/[^\p{L}\p{N} ]/gu, "").trim().slice(0, 24);
}
function cleanSettings(raw) {
  const input = raw && typeof raw === "object" ? raw : {};
  return {
    enabled: input.enabled !== false,
    language: ["en", "hi", "hinglish"].includes(input.language) ? input.language : "hinglish",
    familyPhone: cleanPhone(input.familyPhone),
    verificationWord: cleanWord(input.verificationWord),
    sensitivity: input.sensitivity === "strict" ? "strict" : "normal",
    pauseSeconds: [3, 5, 10].includes(Number(input.pauseSeconds)) ? Number(input.pauseSeconds) : 5,
  };
}

function setStatus(message, isError) {
  els.status.textContent = message;
  els.status.classList.toggle("error", Boolean(isError));
}

function renderStatus(enabled) {
  setStatus(
    enabled
      ? "Protection is on for WhatsApp Web and Gmail. Use “Check this page” anywhere else."
      : "Protection is off. Turn it on to guard WhatsApp Web and Gmail.",
    false
  );
}

async function save(patch) {
  await chrome.storage.local.set(patch);
}

async function init() {
  const settings = cleanSettings(await chrome.storage.local.get(DEFAULTS));
  await chrome.storage.local.set(settings);
  els.enabled.checked = Boolean(settings.enabled);
  els.language.value = settings.language;
  els.familyPhone.value = settings.familyPhone;
  els.verificationWord.value = settings.verificationWord;
  els.sensitivity.value = settings.sensitivity;
  els.pauseSeconds.value = String(settings.pauseSeconds);
  renderStatus(els.enabled.checked);
}

els.enabled.addEventListener("change", async () => {
  await save({ enabled: els.enabled.checked });
  renderStatus(els.enabled.checked);
});
els.language.addEventListener("change", () =>
  save({ language: ["en", "hi", "hinglish"].includes(els.language.value) ? els.language.value : "hinglish" })
);
els.sensitivity.addEventListener("change", () =>
  save({ sensitivity: els.sensitivity.value === "strict" ? "strict" : "normal" })
);
els.pauseSeconds.addEventListener("change", () =>
  save({ pauseSeconds: [3, 5, 10].includes(Number(els.pauseSeconds.value)) ? Number(els.pauseSeconds.value) : 5 })
);

let phoneTimer;
els.familyPhone.addEventListener("input", () => {
  clearTimeout(phoneTimer);
  phoneTimer = setTimeout(() => save({ familyPhone: cleanPhone(els.familyPhone.value) }), 350);
});
els.familyPhone.addEventListener("blur", () => {
  els.familyPhone.value = cleanPhone(els.familyPhone.value);
  save({ familyPhone: els.familyPhone.value });
});

let wordTimer;
els.verificationWord.addEventListener("input", () => {
  clearTimeout(wordTimer);
  wordTimer = setTimeout(() => save({ verificationWord: cleanWord(els.verificationWord.value) }), 350);
});
els.verificationWord.addEventListener("blur", () => {
  els.verificationWord.value = cleanWord(els.verificationWord.value);
  save({ verificationWord: els.verificationWord.value });
});

els.openDemo.addEventListener("click", async () => {
  await chrome.tabs.create({ url: chrome.runtime.getURL("src/demo.html") });
  window.close();
});

els.checkPage.addEventListener("click", async () => {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.id || !/^https?:/.test(tab.url || "")) {
      setStatus("Open a normal website first, then tap “Check this page now”. Chrome pages cannot be checked.", true);
      return;
    }
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["src/patterns.js", "src/content.js"],
    });
    await chrome.tabs.sendMessage(tab.id, { type: "RUKO_CHECK_NOW" });
    setStatus("Checked. If scam signs are found, Ruko will pause the page.", false);
    setTimeout(() => window.close(), 650);
  } catch (_) {
    setStatus("Chrome blocked checking this page. Try a normal website, WhatsApp Web, or Gmail.", true);
  }
});

init().catch(() => setStatus("Settings could not be loaded. Please reopen Ruko Saathi.", true));
