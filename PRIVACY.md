# Ruko Saathi Privacy

Ruko Saathi is designed to work entirely on the user's device.

## What Ruko reads

- On WhatsApp Web and Gmail, and on other pages only when the user chooses “Check this page”, Ruko reads visible page text in memory to look for common scam patterns.
- Ruko does **not** read the values typed into input fields, password fields, OTP fields or text areas.

## What Ruko stores

Only these settings, in `chrome.storage.local` on the user's browser:

- Protection on/off
- Warning language
- Sensitivity
- Pause duration
- Optional family phone number entered by the user
- Optional family word entered by the user, shown only inside the real warning to help spot fake popups

## What Ruko never does

- No server, account, analytics, advertising or tracking
- No storing or sending of messages, page text, OTPs or matched snippets
- No selling or sharing of user data

Removing the extension removes its locally stored settings from that Chrome profile.
