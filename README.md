# VATEL Robotics website

Website for VATEL Robotics: independent robot repair, diagnosis and support in Singapore.

**Live site:** https://www.vatelrobotics.com

Plain HTML, CSS and JavaScript. There is no build step and nothing to install.

## Files

| File | What it is |
|---|---|
| `index.html` | Home page: scanner intro, leg diagnosis, symptom checker, services, founder story, process, FAQ, enquiry form |
| `privacy.html` | PDPA privacy notice linked from the form |
| `styles.css` | All styles |
| `main.js` | Scroll scenes, hero scanner animation, symptom checker, form checks and sending |
| `config.js` | **The file you edit for settings:** form key, WhatsApp number, email subject |
| `assets/favicon.svg` | Site icon |
| `assets/email-logo.png` | Logo used in our email signatures. Keep the file name, or the signatures lose their logo |
| `assets/bench/` | Real repair photos and the ankle video for the "From the bench" section. Blur asset tags and faces before adding new ones, and strip photo location data |
| `assets/og-image.png` | Preview image shown when the link is shared (WhatsApp, Telegram, LinkedIn) |
| `robots.txt`, `sitemap.xml` | Tell search engines which pages to index |

## Settings (`config.js`)

| Setting | Status | Notes |
|---|---|---|
| `web3formsKey` | Connected | Enquiries are emailed to the company inbox through [Web3Forms](https://web3forms.com). The key is meant to be public; it can only send messages to our inbox. The customer's email is set as reply-to. |
| `whatsappNumber` | Not set yet | Digits only with the country code, e.g. `6591234567`. While it's empty, all WhatsApp buttons stay hidden. Once it's set, they appear and open a chat with a pre-filled message. |

A yellow "Setup needed" reminder shows at the top of the page while a setting is empty. It only appears on your own computer, never on the live site.

## Making changes

1. Edit the files and preview locally (below).
2. **Bump the version tag** on the CSS and JS links in `index.html` and `privacy.html` (e.g. `styles.css?v=17` → `?v=18`, same for `config.js` and `main.js`). Otherwise returning visitors may keep an old copy cached and see a broken page.
3. Commit and push to `main`. Vercel publishes it automatically within a minute or two.

## Preview locally

```bash
python -m http.server 8092 --directory vatel-robotics-site
```

Then open http://127.0.0.1:8092.

## Hosting

- The site is hosted on **Vercel**, connected to this repo. Every push to `main` deploys automatically.
- GitHub Pages is turned off so there is only one copy of the site.
- **Domain:** `www.vatelrobotics.com` is the main address. `vatelrobotics.com` and the old `vatel-robotics-site.vercel.app` address still work. The domain is registered at Namecheap; its DNS has an A record for `@` and a CNAME for `www`, both pointing to Vercel (Project → Settings → Domains shows the exact values). HTTPS is handled by Vercel.
- If a page is added, add it to `sitemap.xml` too.

## Credits

VATEL Robotics is an independent repair business and is not affiliated with any robot manufacturer. Brand and model names mentioned on the site belong to their owners. The drawings and everything else on the site are our own.
