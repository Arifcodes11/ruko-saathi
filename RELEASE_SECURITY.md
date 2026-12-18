# Ruko Saathi Release Security Checklist

Code hardening stops websites attacking the extension. Release security stops
attackers replacing the extension itself. Both are required; neither alone is
“unhackable”.

## Before publishing

- [ ] Chrome Web Store developer account protected with a passkey / hardware
      security key, not only SMS OTP.
- [ ] GitHub account protected with passkey / hardware key; recovery codes
      stored offline.
- [ ] `main` branch protected: no direct pushes, pull request + passing
      Security checks workflow required, no force-push.
- [ ] No extra collaborators with write access unless truly needed.
- [ ] `npm run check` passes (pattern + security tests).
- [ ] Release built only with `python3 scripts/build-release.py` and the
      SHA-256 published next to the download.
- [ ] Permissions diff reviewed: any new permission needs a written reason in
      `SECURITY.md` before release.
- [ ] No secrets, API keys or private keys in the repo — Ruko needs none.

## Publishing rules

- [ ] Publish through the Chrome Web Store so Google signs the package and
      Chrome verifies every update. Never distribute a random `.crx` file.
- [ ] Users should install only from the official store listing / official
      GitHub repo and verify the SHA-256 for zip test builds.
- [ ] A look-alike extension with the same name/icon is possible; the store
      listing URL and extension ID are the identity, not the name alone.

## What this still cannot stop

- Malware or a malicious extension already on the user's computer.
- Someone using the unlocked computer / Chrome profile.
- The user being socially engineered into disabling Ruko or ignoring it.
- A Chrome/OS zero-day, or compromise of the developer accounts above —
  which is why passkeys, branch protection and signed store updates matter.
- New scam wording that evades current patterns. Detection improves with
  pattern updates; it is a pause-and-verify aid, not a guarantee.
