# Lighthouse

Lighthouse 12.8.2 in Google Chrome (headless), on the production image of the web client
(nginx with gzip, `docker compose up --build web`) on 2026-12-01. The two pages that open without
signing in were measured; the other screens need a session from the phone.

| Page                             | Device                                | Performance | Accessibility | Best practices | SEO | Largest paint |
| -------------------------------- | ------------------------------------- | ----------- | ------------- | -------------- | --- | ------------- |
| [/login](mobile-login.html)      | Phone (Moto G Power, slow 4G, CPU ×4) | 94          | 100           | 96             | 100 | 2.1 s         |
| [/privacy](mobile-privacy.html)  | Phone                                 | 99          | 100           | 96             | 100 | 1.8 s         |
| [/login](desktop-login.html)     | Computer                              | 100         | 100           | 96             | 100 | 0.5 s         |
| [/privacy](desktop-privacy.html) | Computer                              | 100         | 100           | 96             | 100 | 0.4 s         |

The one remaining item in Best practices is "Browser errors were logged to the console": a
browser without a session asks `GET /api/session` and gets 401, which is how the sign-in page
learns that it has to show the QR code.

Reproduce:

```bash
CHROME_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
  npx lighthouse@12.8.2 http://localhost:8000/login --chrome-flags="--headless=new" --view
# add --preset=desktop for the computer
```
