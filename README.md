# ✈️ Hajar Tours — Hardened AI-Powered Travel & Global Aviation Portal

**Northland Hajar Tours for Travel & Tourism** — Karameh Street, Tripoli, Lebanon.  
WhatsApp Desk: `+961 76 445 440` | Office: `06 445 490` | Instagram: `@hajartours.1`

## Features
- **Connected to 24+ Global Airlines** (MEA, Turkish Airlines, Emirates, Qatar Airways, Etihad, Pegasus, AJet, flydubai, Air Arabia, Royal Jordanian, EgyptAir, Air France, Lufthansa, Aegean, Cyprus Airways, Transavia, Saudia, Kuwait Airways, Jazeera, Gulf Air, ITA Airways, British Airways, SunExpress, Royal Air Maroc) with allowlisted official airline portals & live Google Flights / Skyscanner links.
- **AI Natural-Language Trip Finder & Smart Filtering** (destination, budget ceiling, direct-only, visa-free for Lebanese passports, cabin class, airline multi-select, and AI Best Match scoring).
- **Multi-Currency Live Pricing** (`USD`, `EUR`, `AED`, `GBP`) & **English / Arabic (RTL)** toggle.
- **Instant Lebanese Passport Visa Checker** (visa-free, e-Visa, and Schengen/embassy file checklist).
- **Saved Trip Shortlist** with schema-validated local persistence and 1-click WhatsApp export to the Tripoli office.
- **Interactive Hajar AI Travel Concierge Drawer** + **1-Click Office WhatsApp Ticketing**.

## Security Architecture (A+ OWASP Static Hardening)
- **Zero Backend / Zero Database Attack Surface:** Pure static front-end — no SQLi, no RCE, no stored customer card or passport data.
- **Strict Content Security Policy (`vercel.json`):** `script-src 'self'`, `style-src 'self' https://fonts.googleapis.com`, `object-src 'none'`, `frame-ancestors 'none'`, `upgrade-insecure-requests` — zero `'unsafe-inline'`, zero `'unsafe-eval'`, zero inline scripts/styles/event handlers.
- **Full OWASP HTTP Headers:** HSTS (`max-age=63072000; includeSubDomains; preload`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `COOP`, and `CORP`.
- **Zero-XSS DOM Construction (`app.js`):** 100% pure `createElement` + `textContent` rendering (zero `innerHTML`, zero `eval`), strict input sanitization, and explicit HTTPS allowlisting (`ALLOWED_EXTERNAL_HOSTS`) preventing open redirects and `javascript:` URIs.
- **Anti-Bot & Abuse Protection:** Hidden honeypot fields, phone format validation, date sanity bounds, and client-side rate limiting.
