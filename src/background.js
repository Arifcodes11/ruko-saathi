"use strict";

const DEFAULTS = {
  enabled: true,
  language: "hinglish",
  familyPhone: "",
  verificationWord: "",
  sensitivity: "normal",
  pauseSeconds: 5,
};

chrome.runtime.onInstalled.addListener(async () => {
  const current = await chrome.storage.local.get(Object.keys(DEFAULTS));
  const missing = {};
  for (const [key, value] of Object.entries(DEFAULTS)) {
    if (current[key] === undefined) missing[key] = value;
  }
  if (Object.keys(missing).length) await chrome.storage.local.set(missing);

  await chrome.contextMenus.removeAll();
  chrome.contextMenus.create({
    id: "ruko-check-page",
    title: "Check this page with Ruko Saathi",
    contexts: ["page", "selection"],
  });
});

async function checkTab(tabId) {
  if (!tabId) return;
  const tab = await chrome.tabs.get(tabId);
  if (!tab || !/^https?:\/\//.test(tab.url || "")) return;
  await chrome.scripting.executeScript({
    target: { tabId },
    files: ["src/patterns.js", "src/content.js"],
  });
  await chrome.tabs.sendMessage(tabId, { type: "RUKO_CHECK_NOW" });
}

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "ruko-check-page" && tab && tab.id) {
    checkTab(tab.id).catch(() => {});
  }
});

chrome.commands.onCommand.addListener(async (command) => {
  if (command !== "check-current-page") return;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab && tab.id) checkTab(tab.id).catch(() => {});
});
