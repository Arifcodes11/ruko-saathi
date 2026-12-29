# Ruko Saathi 🛑

**Ruko. Socho. Phir click karo.**

Ruko Saathi is a free Chrome extension that pauses risky pages and warns families in **English, Hindi or Hinglish** before common scams: OTP sharing, urgent UPI money pressure, KYC/account-blocked panic, APK downloads, WhatsApp pairing-code tricks and remote-access apps.

It is built for parents and everyday users who need one clear warning at the dangerous moment — not another complicated security dashboard.

## MVP features

- Automatic protection on **WhatsApp Web** and **Gmail**
- **Check this page** button, right-click menu and `Alt + Shift + R` shortcut for other websites
- Big, easy-to-read pause screen with a 3/5/10-second continue delay
- Warning reasons in English, Hindi or Hinglish
- **Read aloud** warning using the browser's built-in voice
- **Call family first** button using a number saved locally by the user
- Normal / Strict sensitivity
- Optional **family word** shown only by the real warning, to spot fake Ruko popups
- Hardened v0.2.2: strict CSP, no website messaging, closed Shadow DOM, anti-tamper warning guard, validated settings (see `SECURITY.md`)
- Built-in safe demo page
- Monochrome UI with a red STOP sign — clear for parents, stylish for a portfolio

## Privacy by design

- **100% local:** no backend, no account, no analytics, no ads, no tracking
- Reads **visible page text only**, in memory, to score scam patterns
- **Never reads input values**, so typed OTPs/passwords are not touched
- **Never stores or sends** messages, page text or matched snippets
- Only settings are stored in `chrome.storage.local`: on/off, language, sensitivity, pause time and the optional family number
- Because there is no server or AI API bill, the extension can stay **free forever**

> Ruko Saathi is a pause-and-verify helper, not proof that something is a scam and not a replacement for bank/police advice. In India, report cyber fraud quickly on **1930** / cybercrime.gov.in.

## Install for testing (Load unpacked)

From a GitHub clone, first generate the icons from source: `python3 scripts/generate-icons.py`.
Release zips already contain them.

1. Unzip `ruko-saathi-mvp.zip`.
2. Open Chrome and go to `chrome://extensions`.
3. Turn on **Developer mode** (top-right).
4. Click **Load unpacked**.
5. Select the unzipped `ruko-saathi` folder (the folder containing `manifest.json`).
6. Pin **Ruko Saathi** from the puzzle-piece menu.
7. Click the Ruko icon → **Try the demo** to see the warning safely.
8. Add a family number and choose Hindi/Hinglish/English in the popup.

## How it works

```text
Visible page text (in memory only)
        ↓
Local pattern engine (src/patterns.js)
        ↓  score reaches threshold?
Pause overlay (src/content.js, Shadow DOM)
        ↓
Read aloud • Call family • Continue after delay
```

Permissions are intentionally narrow:

| Permission | Why |
|---|---|
| `storage` | Save settings locally |
| `activeTab` + `scripting` | Check the current page only when the user asks |
| `contextMenus` | Right-click “Check this page with Ruko Saathi” |
| Host access: WhatsApp Web + Gmail | Automatic protection where scam messages commonly arrive |

## Project structure

```text
ruko-saathi/
├── manifest.json
├── _locales/en/messages.json
├── icons/
├── src/
│   ├── patterns.js    # Local scam-pattern scoring engine
│   ├── content.js     # Pause overlay, read-aloud, call-family
│   ├── popup.html     # Settings UI
│   ├── popup.css
│   ├── popup.js
│   ├── background.js  # Defaults, context menu, shortcut
│   └── demo.html      # Safe pretend-scam demo
├── tests/
│   ├── patterns.test.js
│   └── security.test.js
├── PRIVACY.md
├── SECURITY.md
├── RELEASE_SECURITY.md
└── README.md
```

No build step and no dependencies for the MVP: what you see is exactly what Chrome loads. That makes review, privacy auditing and portfolio explanation simple.

## Test

```bash
npm test
npm run check
```

## Roadmap

- More Hindi/regional-language scam patterns with community examples
- Optional per-site allowlist controls in the popup
- Screenshot-based store listing, privacy policy page and Chrome Web Store submission
- Accessibility pass with real parent users before public launch
- Optional signed pattern updates — only if they can stay private, free and user-controlled

## Frontend stack

Chrome Manifest V3, vanilla JavaScript, HTML/CSS, Shadow DOM, `chrome.storage.local`, SpeechSynthesis API. A React/TypeScript rewrite is possible later, but the MVP deliberately stays dependency-free for trust, speed and easy Chrome Web Store review.
