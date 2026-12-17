# Yoshon Tracker

A small site for the 5787 chodosh / yoshon season in the United States and Canada. It stores product lines from public kashrut lists, a news feed, a timeline, a halacha reader with Sefaria links, and a barcode / lot-code scanner.

It is not a hechsher. It follows the strict position: chodosh is forbidden everywhere, for grain of Jews and non-Jews, as stated in Mishnah Orlah 3:9, Rambam, Forbidden Foods 10:2, and Shulchan Aruch, Yoreh Deah 293. A row that is unknown, or whose sources disagree, is shown as “Not confirmed yoshon — treat as chodosh / avoid.” The stored source quotation is not rewritten. Leniencies stay off the main pages. They are only inside the closed “Ask about a specific leniency” control on the halacha page.

## Run it

```bash
npm install
npm run dev
```

Open http://127.0.0.1:38421

## Vercel

Upload this project without `node_modules` or `.next`. No environment variables are required.

- Framework preset: Next.js
- Install command: `npm ci`
- Build command: `next build`
- Output directory: leave empty (Next.js default)
- Node.js: 22.x

`vercel.json` sets the same install and build commands. Camera scanning needs HTTPS, which the Vercel URL provides. The news, product, lookup, and location routes stay server-side under `/api`. Barcode reading, photo text recognition, and the halacha pages run in the browser. Hebrew dates are computed on each request with `@hebcal/core`.

Rebuild the product file after a list changes:

```bash
python3 scripts/scrape.py
```

`pdftotext` (poppler) is required for the PDF lists. No API key is used.

## What the database is

`data/products.json` is the database. `scripts/scrape.py` rebuilds it.

- https://yashan.com is tried first. On 18 Nov 2026 the name resolved, and the TLS handshake timed out. It is not the source of any row.
- https://yoshon.com is the working primary. Its robots.txt allows fetching except `/cgi-bin/`, `/wp-admin/`, and one plugin file. The script uses the public WordPress product API.
- A catalog row is marked current only when yoshon.com’s own rule says so: modified on or after 1 September 2026 (homepage and the 11 Nov 2026 newsletter).
- Beers for 5787 come from the Yoshon Beers List dated 4 November 2026, not from older catalog pages.
- COR (30 Oct 2026) and MK (4 Nov 2026) PDFs linked from yoshon.com supply the Canada rows.
- OU, Star-K, and cRc PDFs linked from the same page are cross-checks. OK and Kof-K had no product list retrieved. See `data/scrape-log.json`.

Hebrew dates in the interface are computed with `@hebcal/core` when the page renders.

## Schedule

`.github/workflows/scrape.yml` runs the scraper daily at 13:00 UTC and will commit `data/` if something changed. From Pesach until autumn, run it more often with `workflow_dispatch` or `npm run scrape`. The app shows status changes from `data/changes.json`.

## Scanner

1. The camera uses the browser `BarcodeDetector` when it exists, otherwise `html5-qrcode` (ZXing) for UPC-A/E, EAN-8/13, Code 128, Code 39, QR, and Data Matrix.
2. A photo of a lot code is read in the browser with Tesseract.js. Correct the text before lookup.
3. A barcode is sent to Open Food Facts, then matched against this database. The production code is compared only when that product’s source printed a format.
4. History stays in `localStorage`. If the code cannot be compared, or no product matches, the result says “Not confirmed yoshon — treat as chodosh / avoid.”

Yoshon.com’s 11 November 2026 newsletter asks people not to rely on automated date reading as a halachic answer. An unconfirmed code is treated as chodosh.
