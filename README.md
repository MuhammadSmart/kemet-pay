# KEMET Pay (كيميت)

A small, static payment landing page. A customer scans one printed QR code, picks **InstaPay** or **Vodafone Cash**, and finishes the transfer inside the official app. No account, no backend, no database, no paid services.

- React + TypeScript + Vite, Tailwind CSS v4, Lucide icons, `qrcode` for QR generation
- Arabic-first (RTL) with English, light and dark mode, IBM Plex Sans Arabic (self-hosted, no Google Fonts request)
- Owner page at `#/owner`: QR generator (PNG 2048px and SVG), colours, optional centred logo, and printable posters (A4, A5, countertop card) in three templates
- Arabic setup guide: [docs/SETUP-AR.md](docs/SETUP-AR.md)

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check + production build into dist/
npm run test     # 45 tests (vitest)
npm run preview  # serve dist/
node scripts/screenshots.mjs screenshots   # (puppeteer-core, needs Chrome; also checks no horizontal overflow at 320 to 1440 px
```

## Pages

| Address | What |
| --- | --- |
| `/` | Customer payment page |
| `/?amount=250` | Ignored. The page shows no amount. |
| `/?method=instapay` or `vodafone` | That method is listed first and outlined |
| `/?lang=en` | English |
| `/#/owner` | Owner tools (QR generator and posters). Contains no secrets |

## Configure payment details (one file)

Edit **`src/config.ts`**. Nothing else holds payment data.

```ts
instapay: {
  enabled: true,
  recipientName: 'Name as shown in InstaPay',
  paymentAddress: '01012345678',   // registered mobile number OR name@instapay
  paymentLink: '',                 // optional official link, https://ipn.eg/S/...
},
vodafoneCash: {
  enabled: true,
  recipientName: 'Name on the wallet',
  walletNumber: '01012345678',
  merchantPaymentLink: '',         // optional, only if Vodafone gave you one
},
demoMode: false,                   // turn the "test details" banner off
```

Rules the app enforces:

- A method with no valid address, wallet number or link is **hidden**, not shown half-empty. If all are hidden the page says payment is unavailable.
- Payment links must be `https`, carry no credentials, and be on an allow-listed host (`ipn.eg`, `instapay.eg`, `vodafone.com.eg` and subdomains). Anything else is dropped and flagged on the owner page.
- InstaPay address: a mobile number (`010`, `011`, `012`, `015` + 8 digits, `+20` accepted) or `name@instapay`. The mobile-number form works only if that number is linked to the receiving InstaPay account (default account set in the app). Source: InstaPay's own FAQ at instapay.eg.
- While `demoMode` is `true`, a visible banner tells customers not to transfer. **Set it to `false` before printing posters.**

## What is and is not supported (documented, not faked)

| Capability | Status |
| --- | --- |
| Open an official InstaPay payment link | Supported when you paste one (`paymentLink`). Opens in a new tab with `noopener,noreferrer`. |
| Pre-fill the amount inside InstaPay or Vodafone Cash | **Not supported.** No public documentation for passing an amount, and the page has no amount field: the customer types the amount in the official app. |
| Vodafone Cash direct payment from the web page | **Not supported.** Vodafone Cash has no public web payment API for personal wallets. The page shows the number, a copy button and the transfer steps (dial `*9*7#` or use the Ana Vodafone app). A merchant link is shown only if you configure one. |
| InstaPay deep links / invented URL schemes | **Not used.** Only the official `https` payment link you paste is opened. |
| Confirming that a payment arrived | **Not possible** without a backend and an official verification API. The page never says a payment succeeded. Check your InstaPay / wallet notifications. |
| Official InstaPay and Vodafone logos | **Bundled unmodified** in `public/brands/`, with sources listed under Brand marks below. If an image fails to load, a coloured text badge shows instead. |

## QR codes and printing

1. Open `https://<your-site>/#/owner`.
2. Pick what the code opens (payment page, InstaPay, Vodafone Cash, or your official InstaPay link), colours and an optional centre logo. The preview updates live.
3. Download PNG (2048 px) or SVG (vector, best for print shops).
4. For a poster, choose style and size and press **Print / Save as PDF**. Set margins to "None" and enable background graphics. Posters keep a 7 mm margin at every size.

Codes use error correction level H, a 4-module quiet zone and a contrast check (dark on light, 4.5:1 minimum). Always scan a printed proof with two phones before printing in bulk.

The QR code only contains your page address (plus `method`), so you can change payment details later without reprinting. Keep the address permanent: use a custom domain if you can.

## Deploy (GitHub Pages)

The workflow `.github/workflows/deploy.yml` tests, builds and publishes on every push to `main`.

1. Repository Settings, Pages, Source: **GitHub Actions**.
2. Push to `main`. The site is at `https://<user>.github.io/<repo>/`.
3. Custom domain (optional): Settings, Pages, Custom domain. Add a DNS `CNAME` to `<user>.github.io`. Then set `siteUrl` in `src/config.ts` so QR codes use it.

Note: GitHub's Pages terms restrict use as a free host for commercial transactions or online businesses. This page only shows payment details and does not process payments, but if that is a concern, the `dist/` folder deploys unchanged to Cloudflare Pages or Netlify.

## Security and privacy

- No card data, PINs, passwords or OTPs are requested, processed or stored. No analytics, cookies or trackers. Only language and theme are saved in `localStorage`.
- URL parameters: only `method` and `lang` act on the page (`amount` is parsed but not displayed), each validated. No URL parameter is ever used as a redirect target.
- A Content-Security-Policy meta tag blocks third-party scripts, and `no-referrer` is set.
- The repository and site are public. Anything in `src/config.ts` is visible to everyone: use only details you are happy to show customers.

## Testing notes

`npm run test` covers link validation, amount validation, URL parameters, clipboard (API and fallback), QR generation and colour checks, RTL and language switching, missing configuration, external navigation, and the owner page. Responsive layout is checked by `scripts/screenshots.mjs` in real Chrome. Not covered by automation: real Android and iOS Safari devices, and scanning with every phone camera.


## Header logo

The customer page ships text-only (no image mark). To add one later, put the file in `public/` and set `logo` in `src/config.ts`.

## Brand marks

The InstaPay and Vodafone marks are used as published, with no recolouring or effects, on a white pad for clear space, with the text name beside each. Both belong to their owners and are shown only to identify the payment method.
- `public/brands/instapay.png`: from the InstaPay website, https://www.instapay.eg/wp-content/uploads/2022/03/logo.png (only the empty white margin was trimmed).
- `public/brands/vodafone.svg`: the Vodafone logo symbol (`icon-vodafone-logo`) from Vodafone Egypt's own site, https://web.vodafone.com.eg/en/newsroom (same shapes and colours, copied from the page's inline SVG).
To use other files, replace them and keep the names, or change `logo` under `instapay` and `vodafoneCash` in `src/config.ts`.
