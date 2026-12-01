# Lighthouse

Lighthouse 12.8.2 in Google Chrome (headless), on the live site
https://nvc-maps.polandcentral.cloudapp.azure.com (Azure VM, Caddy with HTTPS in front of the web
client's nginx) on 2026-12-01. The two pages that open without signing in were measured; the
other screens need a session from the phone.

| Page                             | Device                                | Performance | Accessibility | Best practices | SEO | Largest paint |
| -------------------------------- | ------------------------------------- | ----------- | ------------- | -------------- | --- | ------------- |
| [/login](mobile-login.html)      | Phone (Moto G Power, slow 4G, CPU ×4) | 96          | 100           | 96             | 100 | 1.4 s         |
| [/privacy](mobile-privacy.html)  | Phone                                 | 100         | 100           | 96             | 100 | 1.4 s         |
| [/login](desktop-login.html)     | Computer                              | 100         | 100           | 96             | 100 | 0.4 s         |
| [/privacy](desktop-privacy.html) | Computer                              | 100         | 100           | 96             | 100 | 0.4 s         |

The one remaining item in Best practices is "Browser errors were logged to the console": a
browser without a session asks `GET /api/session` and gets 401, which is how the sign-in page
learns that it has to show the QR code.

Reproduce:

```bash
CHROME_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
  npx lighthouse@12.8.2 https://nvc-maps.polandcentral.cloudapp.azure.com/login --chrome-flags="--headless=new" --view
# add --preset=desktop for the computer; http://localhost:8000/login for the local stack
```
