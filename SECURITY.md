# Ruko Saathi Security

No honest software can promise “nobody can ever hack it.” Ruko Saathi is hardened so that websites, other extensions and network attackers have as little surface as possible, and so a compromise of a webpage does not become a compromise of the family.

## Protections in v0.2.2

### Least privilege
- Manifest V3 only; minimum Chrome 116.
- Permissions: `storage`, `activeTab`, `scripting`, `contextMenus` — nothing else.
- Automatic host access only for WhatsApp Web and Gmail. Any other page is checked only when the user explicitly asks.
- No `<all_urls>`, no `tabs` history access, no downloads, cookies, clipboard, camera, microphone or location permission.

### No network, no remote code
- No backend, account, analytics, ads or tracking.
- No `fetch`, WebSocket or external resources in extension code.
- Extension-page Content Security Policy blocks remote scripts, objects, forms, framing and network connections (`connect-src 'none'`).
- All code ships inside the signed extension package. Chrome Web Store builds are signed by Google; never install a random `.crx` from a chat or website.

### Website / hacker-page resistance
- `externally_connectable` is empty: websites cannot message the extension.
- Internal messages are accepted only when `sender.id` is Ruko Saathi's own extension ID.
- Warning UI lives in a **closed Shadow DOM**: page JavaScript cannot read the family word, change the call number, or click Continue.
- Anti-tamper guard restores the warning if page script tries to delete or hide it while it is active.
- Optional **family word**: only the real warning can display it, helping users spot a fake Ruko popup drawn by a scam website.
- Scans are throttled and text is capped, reducing denial-of-service / performance abuse by hostile pages.

### Data protection
- Visible page text is scored in memory only and never stored or sent.
- Typed input values are never read, so OTPs/passwords entered by the user are untouched.
- Stored settings are whitelist-validated and clamped before saving and before use; the family number must match a strict phone pattern before it can become a `tel:` link, and the family word is stripped to letters/numbers/spaces.
- Pattern rules are frozen at runtime so they cannot be quietly weakened in memory.

### Release integrity
- Publish only through the Chrome Web Store (signed updates) and/or the official GitHub repo.
- Release zips are built deterministically (`scripts/build-release.py`): the same source always produces the same zip bytes and SHA-256, so anyone can rebuild and verify a download was not manipulated.
- CI (`.github/workflows/security.yml`) runs pattern + security tests and a double reproducible-build check on every push/PR.
- Account and publishing rules live in `RELEASE_SECURITY.md` (passkeys, branch protection, signed Chrome Web Store updates).

## Honest limits

Ruko cannot protect a device that is already compromised by malware, a malicious extension with broader permissions, someone with physical access to an unlocked computer, or a user who disables/uninstalls it or ignores the warning. Keep Chrome updated, use a screen lock, enable two-step verification, and install extensions only from the Chrome Web Store.

## Reporting

If you find a security issue, do not post private messages or OTPs publicly. Share the Ruko version, Chrome version, the site type (not private chat content), and steps to reproduce with a pretend/demo message.
