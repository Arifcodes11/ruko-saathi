<div align="center">

# 🛑 Ruko Saathi

### Ruko. Socho. Phir click karo.

**A free, private Chrome extension that pauses scams before your family clicks.**
Warnings in **English, Hindi or Hinglish** at the dangerous moment — not another
complicated security dashboard.

[![Manifest V3](https://img.shields.io/badge/Chrome-Manifest_V3-4285F4?style=for-the-badge&logo=googlechrome&logoColor=white)](#install-for-testing)
[![Local only](https://img.shields.io/badge/100%25-Local_·_No_server-2FD16B?style=for-the-badge)](#privacy-by-design)
[![Version](https://img.shields.io/badge/v0.2.2-Hardened-111111?style=flat-square)](RELEASE_SECURITY.md)

[Privacy](PRIVACY.md) · [Security](SECURITY.md) · [Release security](RELEASE_SECURITY.md)

</div>

> **Status:** v0.2.2, hardened and tested. Not on the Chrome Web Store yet —
> install by loading unpacked (below). Free forever: no server, no AI bill.

## 🚨 What it pauses

OTP-sharing pressure · urgent UPI money demands · KYC / account-blocked panic ·
APK downloads · WhatsApp pairing-code tricks · remote-access apps.

- Automatic protection on **WhatsApp Web** and **Gmail**
- **Check this page** button, right-click menu and `Alt + Shift + R` elsewhere
- Big, easy-to-read pause screen with a 3/5/10-second continue delay
- **Read aloud** warning, **Call family first** button, Normal/Strict sensitivity
- Optional **family word** only the real warning shows — to spot fake popups
- Built-in safe demo page, so family can practise without risk

## 🔒 Privacy by design

- **100% local:** no backend, account, analytics, ads or tracking
- Reads **visible page text only**, in memory, to score scam patterns
- **Never reads input values** — typed OTPs/passwords are not touched
- **Never stores or sends** messages, page text or matched snippets
- Only settings live in `chrome.storage.local` (on/off, language, sensitivity,
  pause time, optional family number)
- Narrow permissions: `storage`, `activeTab` + `scripting` (on request only),
  `contextMenus`, host access to WhatsApp Web + Gmail only

> A pause-and-verify helper, not proof of a scam and not a replacement for
> bank/police advice. In India, report cyber fraud quickly on **1930** /
> cybercrime.gov.in.

## 🧩 Install for testing

```bash
git clone https://github.com/Arifcodes11/ruko-saathi.git
cd ruko-saathi && python3 scripts/generate-icons.py   # release zips include icons
```

1. Open `chrome://extensions`, turn on **Developer mode**
2. **Load unpacked** → select the folder containing `manifest.json`
3. Pin Ruko Saathi, click it → **Try the demo**
4. Add a family number; choose Hindi / Hinglish / English

## 🛠️ Stack & test

Chrome Manifest V3 · vanilla JavaScript/HTML/CSS · Shadow DOM ·
`chrome.storage.local` · SpeechSynthesis. No build step, no dependencies —
what you see is exactly what Chrome loads. Strict CSP (`connect-src 'none'`),
closed Shadow DOM and an anti-tamper guard; see [SECURITY.md](SECURITY.md).

```bash
npm test        # pattern + security tests
npm run check   # syntax checks + tests
```

---

Built by **[Mohammed Arif](https://github.com/Arifcodes11)** — Software Engineer, for families everywhere. 🇮🇳
