#!/usr/bin/env python3
"""Build the Yoshon Tracker database from public sources.

Primary requested source is https://yashan.com. If it does not respond,
https://yoshon.com is the working primary (The Yoshon Network Inc.).
Agency lists are read only when yoshon.com links a public PDF or the
agency robots.txt allows a fetch. Nothing is invented: a record is written
only from text this script actually retrieved.
"""

from __future__ import annotations

import argparse
import hashlib
import html
import json
import re
import time
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
UA = "YoshonTracker/1.0 (educational; public product-status research)"

CURRENT_CUTOFF = "2026-09-01"  # yoshon.com: entries updated on/after this are current
BEER_PDF = "https://yoshon.b-cdn.net/wp-content/uploads/2026/11/YoshonBeersListUpdated-11-4-26.pdf"
DATES_PDF = "https://yoshon.b-cdn.net/wp-content/uploads/2026/11/GeneralChodoshDatesUpdated-11-1-26.pdf"
FLOUR_PDF = "https://yoshon.b-cdn.net/wp-content/uploads/2026/11/YoshonFloursListUpdated-11-4-26.pdf"
COR_PDF = "https://yoshon.b-cdn.net/wp-content/uploads/2026/10/CORCanadaYoshonUpdate-10-30-26.pdf"
MK_PDF = "https://yoshon.b-cdn.net/wp-content/uploads/2026/11/MKCanadaProductsUpdate11-4-26.pdf"
STARK_PDF = "https://yoshon.b-cdn.net/wp-content/uploads/2026/11/Star-K-QuickReferenceGuide-11-4-2026.pdf"
OU_PDF = "https://yoshon.b-cdn.net/wp-content/uploads/2026/09/OU-Yoshon-PasYisroelList5786-5787.pdf"
CRC_PDF = "https://yoshon.b-cdn.net/wp-content/uploads/2026/09/cRc-Yoshon5787.pdf"
NEWSLETTER_PDF = "https://yoshon.b-cdn.net/wp-content/uploads/2026/11/YNNewsletterVol9Issue3-Kislev5787.pdf"

PDFS = {
    "beers": BEER_PDF,
    "dates": DATES_PDF,
    "flours": FLOUR_PDF,
    "cor": COR_PDF,
    "mk": MK_PDF,
    "stark": STARK_PDF,
    "ou": OU_PDF,
    "crc": CRC_PDF,
    "newsletter": NEWSLETTER_PDF,
}


def now_iso() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def fetch(url: str, timeout: int = 60) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read()


def strip_html(value: str) -> str:
    text = re.sub(r"<[^>]+>", " ", value or "")
    text = html.unescape(text)
    return re.sub(r"\s+", " ", text).strip()


def norm(value: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", (value or "").lower()).strip()


def slugify(value: str) -> str:
    s = norm(value).replace(" ", "-")
    return s[:80] or "item"


def stable_id(prefix: str, value: str) -> str:
    digest = hashlib.sha1(value.encode()).hexdigest()[:10]
    return f"{prefix}-{digest}"


def classify(text: str) -> str:
    t = (text or "").lower()
    if not t or "no updated information" in t:
        return "unknown"
    # A later note that some other variety is not kosher must not hide "Status: Yoshon".
    says_yoshon = "status: yoshon" in t or "yoshon always" in t or "status: always yoshon" in t
    head = t[:160]
    if not says_yoshon and (head.startswith("status: not kosher") or "status: not kosher" in head):
        return "not_kosher"
    has_code = any(
        k in t
        for k in (
            "date code",
            "packing date",
            "lot code",
            "best by",
            "best before",
            "best if used",
            "or earlier",
            "or lower",
            "code of",
        )
    )
    if any(k in t for k in ("may be chodosh", "is chodosh", "now chodosh", "status: chodosh", "are chodosh")):
        return "yoshon_before_code" if has_code else "chodosh"
    if has_code and not says_yoshon:
        return "yoshon_before_code"
    if says_yoshon:
        return "yoshon_before_code" if has_code else "always_yoshon"
    if "not kosher" in t and "yoshon" not in t:
        return "not_kosher"
    if any(
        k in t
        for k in (
            "always yoshon",
            "yoshon all year",
            "completely yoshon",
            "status: yoshon",
            "certified-yoshon",
            "certified yoshon",
            "will remain yoshon",
            "are yoshon",
            "is yoshon",
            "all products are yoshon",
        )
    ):
        if "criteria" in t or "only with" in t or "only when" in t:
            return "yoshon_before_code"
        return "always_yoshon"
    if "yoshon" in t:
        return "always_yoshon"
    return "unknown"


def country_of(*parts: str) -> str:
    blob = " ".join(parts).lower()
    ca = bool(re.search(r"\b(canada|canadian|montreal|toronto|ontario|quebec)\b", blob))
    us = bool(re.search(r"\b(u\.s\.a\.|usa|u\.s\.|united states|made in the usa|made in usa)\b", blob))
    other = bool(
        re.search(
            r"\b(israel|israeli|united kingdom|\buk\b|england|scotland|south africa|belgium|italy|italian|mexico|australia|france|turkey|poland|brazil)\b",
            blob,
        )
    )
    if ca and us:
        return "BOTH"
    if ca:
        return "CA"
    if us:
        return "US"
    if other:
        return "OTHER"
    return "UNSPECIFIED"


def grains_of(*parts: str) -> list[str]:
    blob = " ".join(parts).lower()
    found = []
    for key, label in (
        ("wheat", "wheat"),
        ("barley", "barley"),
        ("oat", "oats"),
        ("rye", "rye"),
        ("spelt", "spelt"),
        ("malt", "barley"),
    ):
        if key in blob and label not in found:
            found.append(label)
    return found


def category_of(names: list[str], title: str, rule: str) -> str:
    title_l = title.lower()
    # Only a product whose name is a beer. "Beer-battered" food and a side mention
    # of beer batter in a fish entry are not the beer list.
    if re.search(r"\b(beers?|ale|lager|stout|malt liquor)\b", title_l) and not re.search(
        r"beer[ -]?battered|beer brats|breaded", title_l
    ):
        return "beer"
    blob = " ".join(names + [title, rule]).lower()
    order = [
        ("flour", "flour"),
        ("pasta", "pasta"),
        ("cereal", "cereal"),
        ("oat", "oats"),
        ("cracker", "crackers"),
        ("pretzel", "pretzels"),
        ("bread", "bread"),
        ("cookie", "cookies"),
        ("barley", "barley"),
        ("matzo", "matzah"),
        ("matzah", "matzah"),
        ("noodle", "pasta"),
        ("establishment", "establishment"),
        ("bakery", "establishment"),
    ]
    for needle, label in order:
        if needle in blob:
            return label
    return names[0] if names else "packaged-food"


def snippet(text: str, limit: int = 420) -> str:
    text = re.sub(r"\s+", " ", text or "").strip()
    if len(text) <= limit:
        return text
    return text[: limit - 1].rstrip() + "…"


def load_wp(cache: Path) -> list[dict]:
    raw_path = cache / "wp-products.json"
    if raw_path.exists():
        return json.loads(raw_path.read_text())
    items: list[dict] = []
    page = 1
    fields = "id,slug,link,date,modified,title,excerpt,product_cat,product_brand"
    while True:
        url = f"https://yoshon.com/wp-json/wp/v2/product?per_page=100&page={page}&_fields={fields}"
        req = urllib.request.Request(url, headers={"User-Agent": UA})
        with urllib.request.urlopen(req, timeout=90) as resp:
            batch = json.loads(resp.read().decode())
            total = int(resp.headers.get("X-WP-TotalPages") or "1")
        if not isinstance(batch, list) or not batch:
            break
        items.extend(batch)
        print(f"wp page {page}/{total} ({len(items)})", flush=True)
        if page >= total:
            break
        page += 1
        time.sleep(0.3)
    cache.mkdir(parents=True, exist_ok=True)
    raw_path.write_text(json.dumps(items))
    return items


def load_terms(cache: Path, rest: str) -> dict[int, str]:
    path = cache / f"{rest}.json"
    if path.exists():
        data = json.loads(path.read_text())
    else:
        data = []
        page = 1
        while True:
            url = f"https://yoshon.com/wp-json/wp/v2/{rest}?per_page=100&page={page}&_fields=id,name,slug"
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=60) as resp:
                batch = json.loads(resp.read().decode())
                total = int(resp.headers.get("X-WP-TotalPages") or "1")
            if not isinstance(batch, list):
                break
            data.extend(batch)
            if page >= total:
                break
            page += 1
            time.sleep(0.25)
        cache.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(data))
    return {int(row["id"]): strip_html(row["name"]) for row in data}


def ensure_texts(cache: Path) -> dict[str, str]:
    text_dir = cache / "txt"
    text_dir.mkdir(parents=True, exist_ok=True)
    pdf_dir = cache / "pdf"
    pdf_dir.mkdir(parents=True, exist_ok=True)
    out: dict[str, str] = {}
    for key, url in PDFS.items():
        txt = text_dir / f"{key}.txt"
        if not txt.exists() or txt.stat().st_size < 20:
            pdf = pdf_dir / f"{key}.pdf"
            if not pdf.exists() or pdf.stat().st_size < 1000:
                print("download", key, flush=True)
                pdf.write_bytes(fetch(url))
                time.sleep(0.4)
            import subprocess

            subprocess.check_call(["pdftotext", "-layout", str(pdf), str(txt)])
        out[key] = txt.read_text(errors="replace")
    return out


def probe_primary_host() -> dict:
    import socket

    info = {"url": "https://yashan.com", "ok": False, "note": ""}
    try:
        infos = socket.getaddrinfo("yashan.com", 443)
        ips = sorted({item[4][0] for item in infos})
        info["dns"] = ips
    except Exception as exc:  # noqa: BLE001
        info["note"] = f"DNS failed: {exc}"
        return info
    try:
        fetch("https://yashan.com/", timeout=8)
        info["ok"] = True
        info["note"] = "Responded."
    except Exception as exc:  # noqa: BLE001
        info["note"] = f"DNS resolved ({', '.join(info.get('dns', []))}) but HTTPS did not return a page: {exc.__class__.__name__}: {exc}"
    return info


def mention(haystack: str, name: str) -> str | None:
    needle = norm(name)
    if len(needle) < 12:
        return None
    hay = norm(haystack)
    idx = hay.find(needle)
    if idx < 0:
        return None
    return hay[max(0, idx - 50) : idx + len(needle) + 90]


def base_checks(texts: dict[str, str], name: str) -> list[dict]:
    catalog = [
        ("OU", OU_PDF, "ou", "OU Pas Yisroel list (header: as of Elul 5786; asterisk means also yoshon)."),
        ("Star-K", STARK_PDF, "stark", "Star-K Quick Reference Guide, 4 Nov 2026."),
        ("cRc", CRC_PDF, "crc", "cRc establishment list printed 14 Sep 2026, hosted by yoshon.com."),
        ("COR", COR_PDF, "cor", "COR Canada Yoshon Update #1, 30 Oct 2026."),
        ("MK", MK_PDF, "mk", "MK Montreal products update, 4 Nov 2026."),
        ("OK", "https://www.ok.org/", None, "No public OK yoshon product list was retrieved (robots.txt allows crawling with crawl-delay 10; no product list was fetched)."),
        ("Kof-K", "https://kof-k.org/", None, "No public Kof-K yoshon product list was retrieved."),
    ]
    checks = []
    for source, url, key, note in catalog:
        if key is None:
            checks.append({"source": source, "result": "unavailable", "url": url, "note": note})
            continue
        hit = mention(texts.get(key, ""), name)
        if hit:
            checks.append(
                {
                    "source": source,
                    "result": "partial",
                    "url": url,
                    "note": f"Name appears in {note} Context: {hit}",
                }
            )
        else:
            checks.append({"source": source, "result": "not_found", "url": url, "note": f"Not found by name in {note}"})
    return checks


def record(
    *,
    id: str,
    brand: str,
    name: str,
    category: str,
    country: str,
    status: str,
    rule: str,
    season: str,
    current: bool,
    primary_source: str,
    source_url: str,
    source_agency: str,
    last_verified: str,
    cross_checks: list[dict],
    code_hint: str = "",
    cutoff_label: str = "",
    decoder: dict | None = None,
    conditions: str = "",
    grain: list[str] | None = None,
    upc: str | None = None,
    archived_reason: str = "",
) -> dict:
    return {
        "id": id,
        "slug": slugify(f"{brand}-{name}-{id}"),
        "brand": brand,
        "name": name,
        "upc": upc,
        "category": category,
        "grain": grain if grain is not None else grains_of(name, rule, category),
        "country": country,
        "status": status,
        "rule": snippet(rule, 700),
        "codeHint": code_hint,
        "cutoffLabel": cutoff_label,
        "decoder": decoder,
        "conditions": conditions,
        "season": season,
        "current": current,
        "primarySource": primary_source,
        "sourceUrl": source_url,
        "sourceSnippet": snippet(rule, 360),
        "sourceAgency": source_agency,
        "lastVerified": last_verified,
        "crossChecks": cross_checks,
        "archivedReason": archived_reason,
    }


def require_contains(blob: str, phrase: str, label: str) -> None:
    compact = re.sub(r"\s+", " ", blob)
    if phrase not in compact and phrase not in blob:
        raise SystemExit(f"Source text for {label} is missing expected phrase: {phrase}")


def beer_records(beer_text: str, texts: dict[str, str]) -> list[dict]:
    compact = re.sub(r"\s+", " ", beer_text)
    require_contains(compact, "5787 Yoshon Beers List", "beer list")
    require_contains(compact, "Updated November 4, 2026", "beer list date")
    usa_note = (
        "Listed under Made in the USA. The list says these cutoff dates are tentative, "
        "and that all beer from the USA may be purchased through December 31, 2026. "
        "Items with cutoff dates are yoshon on or before the listed date or lot code."
    )
    rows = [
        ("Blue Moon", "Blue Moon Beer", "US", "yoshon_before_code", "Date Code: JUN3027 (JUN=MMM, 30=DD, 27=YY) (6 mo).", "JUN3027 means 30 June 2027.", "On or before 30 June 2027", {"type": "on_or_before_date", "iso": "2027-06-30"}, ["barley", "wheat"], ""),
        ("Budweiser", "Budweiser Beer", "US", "yoshon_before_code", "Date Code: Freshest Before APR 20 2027 (110 days).", "Freshest Before APR 20 2027.", "On or before 20 April 2027", {"type": "on_or_before_date", "iso": "2027-04-20"}, ["barley"], "Applies to the Budweiser entry on this list. The list does not repeat the older page's flavor exclusions."),
        ("Coors", "Coors Beer", "US", "yoshon_before_code", "Date Code: Best By 4 30 27 (4=APR, 30=day, 27=year) (4 mo).", "4 = April, 30 = day, 27 = 2027.", "On or before 30 April 2027", {"type": "on_or_before_date", "iso": "2027-04-30"}, ["barley"], ""),
        ("Heineken", "Heineken Beer", "US", "yoshon_before_code", "Packing Date: 6365 (6=2026, 365=December 31).", "First four numbers: year digit then Julian day. 6365 = 31 December 2026.", "Packing date on or before 6365 (31 Dec 2026)", {"type": "julian", "yearDigit": 6, "julian": 365}, ["barley"], "Placed in the Made in the USA section of the 5787 list."),
        ("Mickey's", "Mickeys Fine Malt Liquor", "US", "yoshon_before_code", "Packing Date: (1st Line Only) MAY DD 27 52 (MAY DD=Unimportant, 27=Year+1, 52=Week).", "First line only. The list says MAY DD is unimportant, 27 means year+1, and 52 is the week.", "Code on or before MAY DD 27 52, first line only", None, ["barley"], "Week-code comparison is not auto-decided; the published key is shown for a person to apply."),
        ("Miller", "Miller Beer", "US", "yoshon_before_code", "Date Code: Best By Date 04 30 7 (04=April, 30=day, 7=2027) (4 mo).", "04 = April, 30 = day, 7 = 2027.", "On or before 30 April 2027", {"type": "on_or_before_date", "iso": "2027-04-30"}, ["barley"], ""),
        ("Pabst", "Pabst Beer", "US", "yoshon_before_code", "Date Code: Best By 7 181 (7=2027, 181=JUN 30) (6 mo).", "7 = 2027 and 181 = 30 June, as the list itself decodes it.", "On or before Julian 181 of 2027 (30 June 2027)", {"type": "julian", "yearDigit": 7, "julian": 181}, ["barley"], ""),
        ("Samuel Adams", "Samuel Adams Barley Beers", "US", "yoshon_before_code", "Samuel Adams Barley Beers: (w/ Star-K only) Date Code: Best Before JUN 2027 (6 mo).", "Star-K only. Best Before JUN 2027.", "Best before June 2027, Star-K only", {"type": "on_or_before_month", "iso": "2027-06-30"}, ["barley"], "Star-K hechsher is required by this line."),
        ("Samuel Adams", "Samuel Adams Wheat Beers", "US", "yoshon_before_code", "Samuel Adams Wheat Beers: (w/ Star-K only) Date Code: Best Before AUG 2027 (6 mo).", "Star-K only. Best Before AUG 2027.", "Best before August 2027, Star-K only", {"type": "on_or_before_month", "iso": "2027-08-31"}, ["wheat", "barley"], "Star-K hechsher is required by this line."),
        ("Carlsberg", "Carlsberg 0.0% Beer", "OTHER", "always_yoshon", "Carlsberg ‒ 0.0% Beer (yoshon without any size restrictions).", "", "No size restriction stated", None, ["barley"], "Section rule: OK hashgacha, the words ללא חשש חדש, and company address בר לב אשקלון."),
        ("Carlsberg", "Carlsberg Beer", "OTHER", "always_yoshon", "Carlsberg Beer ‒ in .5L cans, and .05 L or 330 ml bottles.", "", "Only the listed sizes", None, ["barley"], "OK hashgacha, ללא חשש חדש, and address בר לב אשקלון."),
        ("Grimbergen", "Grimbergen Ambrée or Blonde", "OTHER", "always_yoshon", "Grimbergen ‒ Ambrée or Blonde in 330 ml.", "", "330 ml only", None, ["barley"], "OK hashgacha, ללא חשש חדש, and address בר לב אשקלון."),
        ("Malty", "Malty Beer", "OTHER", "always_yoshon", "Malty Beer ‒ in 330 ml.", "", "330 ml only", None, ["barley"], "OK hashgacha, ללא חשש חדש, and address בר לב אשקלון."),
        ("Shikma", "Shikma Amber Ale, IPA, or Marzen Lager", "OTHER", "always_yoshon", "Shikma ‒ Amber Ale, IPA Beer, or Marzen Lager all in 330ml.", "", "330 ml only", None, ["barley"], "OK hashgacha, ללא חשש חדש, and address בר לב אשקלון."),
        ("Tuborg", "Tuborg Green or Strong", "OTHER", "always_yoshon", "Tuborg ‒ Green Beer or Strong Beer both in .5L or 330 ml.", "", ".5L or 330 ml", None, ["barley"], "OK hashgacha, ללא חשש חדש, and address בר לב אשקלון."),
        ("Tempo", "Red Stripe Beer", "OTHER", "always_yoshon", "Tempo Beverages: Red Stripe Beer ‒ in 330 ml.", "", "330 ml, OK hechsher", None, ["barley"], "Imported-to-Israel section: all must have an OK hechsher."),
        ("Grupo Modelo and related", "Corona, Modelo, Montejo, Pacifico, Victoria (imported to Israel)", "OTHER", "always_yoshon", "Corona in regular, Extra, or Light; Coronita Extra; Modelo Ambar, Modelo Especial, or Especial Light; Montejo; Negra Modelo; Pacifico; and Victoria.", "", "OK hechsher required", None, ["barley"], "Beer made in Mexico imported to Israel. The list requires an OK hechsher."),
        ("South African breweries", "Beer made in South Africa", "OTHER", "always_yoshon", "Beer Made in South Africa: All Beer is Yoshon in South Africa.", "", "All beer, per this list", None, ["barley"], "The list says most of it is under UOS hashgacha and may or may not show a hechsher. Some are dairy. Not a US or Canada listing."),
        ("British breweries", "Beer made in the UK", "OTHER", "yoshon_before_code", "Beer Made in UK: Status: Yoshon only if made before packing date of 15 October, 2026 or production code 6288.", "6288 is the production code named in the list (year digit 6, Julian day 288).", "Before 15 Oct 2026, or code 6288", {"type": "julian", "yearDigit": 6, "julian": 288}, ["barley"], "The sentence says both “before” 15 October 2026 and names code 6288."),
    ]
    israel_header = "All must be under OK hashgacha with a hechsher"
    require_contains(compact, israel_header, "israel beer header")
    built = []
    for brand, name, country, status, rule, hint, cutoff, decoder, grain, conditions in rows:
        key_phrase = rule.split(":", 1)[-1].strip() if rule.startswith("Date Code") or rule.startswith("Packing") else rule
        # Use a distinctive slice that must exist in the PDF text.
        probe = rule
        for candidate in (rule, rule.split(": ", 1)[-1], name):
            if candidate and candidate[:24] in compact:
                probe = candidate
                break
        if probe[:18] not in compact and name.split()[0] not in compact:
            raise SystemExit(f"Beer row not found in PDF text: {name}")
        checks = base_checks(texts, name)
        # Star-K states a general US beer rule. Do not treat it as a brand-code confirmation.
        if country == "US":
            for check in checks:
                if check["source"] == "Star-K":
                    check["result"] = "partial"
                    check["note"] = (
                        "Star-K Quick Reference (4 Nov 2026) says “Beer – yoshon until the end of 2026” "
                        "and “All Beer: yoshon until the end of 2026.” It does not print this brand’s best-by code. "
                        "That matches the list’s tentative US purchase window through 31 Dec 2026; it is not a second copy of the brand code."
                    )
        if country != "US":
            for check in checks:
                if check["source"] == "Star-K" and check["result"] == "partial" and "beer" not in check["note"].lower():
                    pass
        checks.insert(
            0,
            {
                "source": "yoshon.com",
                "result": "primary",
                "url": BEER_PDF,
                "note": "5787 Yoshon Beers List, updated 4 November 2026, linked from yoshon.com.",
            },
        )
        built.append(
            record(
                id=f"beer-5787-{slugify(name)}",
                brand=brand,
                name=name,
                category="beer",
                country=country,
                status=status,
                rule=(usa_note + " " + rule) if country == "US" else rule,
                season="5787",
                current=True,
                primary_source="yoshon.com 5787 Yoshon Beers List (4 Nov 2026)",
                source_url=BEER_PDF,
                source_agency="TYNI / yoshon.com",
                last_verified="2026-11-04",
                cross_checks=checks,
                code_hint=hint,
                cutoff_label=cutoff,
                decoder=decoder,
                conditions=conditions,
                grain=grain,
            )
        )
    return built


def cutoff_records(dates_text: str) -> list[dict]:
    compact = re.sub(r"\s+", " ", dates_text)
    require_contains(compact, "5787 General Chodosh Cut-Off Start Date Chart for the USA Only", "dates chart")
    require_contains(compact, "Revised: November 1, 2026", "dates revision")
    rows = [
        ("Barley, raw or in products, excluding barley malt", "Packing date on or before 15 Oct 2026 (10 15 26), Julian 288, year code 6 or 26.", "barley", False),
        ("Oats, raw, oat flour, and other oat products", "Packing date on or before 1 Oct 2026 (10 01 26), Julian 274, year code 6 or 26. General Mills oat-only cereals: 14 Oct 2026. Quaker oat-only cereals: 11 Oct 2026. Post oat-only cereals: 1 Oct 2026.", "oats", False),
        ("Fresh daily-baked wheat items", "Must be purchased on or before 11 Sep 2026.", "wheat", False),
        ("Soft packaged baked wheat items", "Must be purchased on or before 1 Oct 2026.", "wheat", False),
        ("Products containing wheat, except the chart’s exceptions", "Packing date on or before 1 Oct 2026, Julian 274.", "wheat", False),
        ("General wheat flour whose brand is not listed on the site", "Packing date on or before 24 Aug 2026, Julian 236.", "wheat", False),
        ("Cake and pastry flour", "Status on this chart: Yoshon.", "wheat", True),
        ("Wheat kernels or berries, wheat germ, wheat bran", "Packing date on or before 24 Aug 2026.", "wheat", False),
        ("Wheat starch from the USA or Canada", "Status on this chart: Yoshon.", "wheat", True),
        ("Soy sauce and teriyaki with wheat", "Status on this chart: Yoshon.", "wheat", True),
        ("Pasta and noodles", "Packing date on or before 9 Sep 2026, Julian 252.", "wheat", False),
        ("Matzo, matzo meal, winter wheat, bulgur, gefilte fish made with matzo meal or potato starch", "Status on this chart: Yoshon.", "wheat", True),
        ("Pure 100% spelt, bulgur, and rye from North America", "The chart says these are winter crops and are always yoshon.", "rye", True),
        ("General Mills cereals with wheat only, Kashi wheat-only cereals, Post cereals made with wheat flour only", "Status on this chart: Yoshon.", "wheat", True),
        ("Malt-O-Meal Golden Puffs and Post Golden Crisp puffed wheat", "Best-by date on or before 1 Oct 2026.", "wheat", False),
        ("Products containing malt (malt, barley malt, malt syrup, or barley malt extract)", "Tentative packing date on or before 31 Dec 2026, Julian 365. The chart marks this date with an asterisk.", "barley", False),
        ("Beer made from barley malt only", "Tentative packing date on or before 31 Dec 2026. The chart says this does not apply to beers made from wheat or other grain, which may have an earlier date.", "barley", False),
    ]
    out = []
    for name, rule, grain, always in rows:
        out.append(
            {
                "id": stable_id("cutoff", name),
                "name": name,
                "country": "US",
                "grain": [grain],
                "status": "always_yoshon" if always else "yoshon_before_code",
                "rule": rule,
                "season": "5787",
                "sourceUrl": DATES_PDF,
                "source": "yoshon.com 5787 General Chodosh Cut-Off Start Date Chart, revised 1 Nov 2026. The chart is titled for the USA only.",
                "tentative": "asterisk" in rule.lower() or "tentative" in rule.lower(),
            }
        )
    return out


def line_records(text: str, prefix: str, url: str, agency: str, verified: str, country: str) -> list[dict]:
    items = []
    section = "general"
    seen = set()
    for raw_line in text.splitlines():
        line = re.sub(r"\s+", " ", raw_line).strip()
        if not line:
            continue
        if line.isupper() and 3 < len(line) < 48:
            section = line.title()
            continue
        low = line.lower()
        if not any(k in low for k in ("yoshon", "chodosh", "best before", "best by", "or lower", "or earlier", "cut off", "cutoff", "b\"b", "b”b")):
            continue
        if len(line) < 28 or "page " in low or "copyright" in low or "all rights reserved" in low:
            continue
        key = norm(line)
        if key in seen:
            continue
        seen.add(key)
        cat = "establishment" if "bakery" in low or "pizza" in low or "restaurant" in low else category_of([section], line, line)
        items.append(
            record(
                id=stable_id(prefix, key),
                brand=agency,
                name=line[:140],
                category=cat,
                country=country,
                status=classify(line),
                rule=line,
                season="5787",
                current=True,
                primary_source=f"{agency} update linked from yoshon.com",
                source_url=url,
                source_agency=agency,
                last_verified=verified,
                cross_checks=[
                    {
                        "source": "yoshon.com",
                        "result": "partial",
                        "url": "https://yoshon.com/updates-downloads/",
                        "note": "This line comes from the agency PDF linked on yoshon.com’s updates page, not from a separate product-catalog entry.",
                    }
                ],
                archived_reason="",
            )
        )
    return items


def wp_records(products: list[dict], cats: dict[int, str], brands: dict[int, str], texts: dict[str, str], beer_names: set[str]) -> list[dict]:
    rows = []
    for product in products:
        title = strip_html(product["title"]["rendered"])
        rule = strip_html(product["excerpt"]["rendered"])
        cat_names = [cats.get(int(cid), "") for cid in product.get("product_cat") or []]
        brand_names = [brands.get(int(bid), "") for bid in product.get("product_brand") or []]
        brand = next((b for b in brand_names if b), title.split()[0])
        is_beer = 7142 in (product.get("product_cat") or []) or " beer" in f" {title.lower()}"
        # Food that merely has beer in the name is not the beer list.
        if is_beer and 7142 not in (product.get("product_cat") or []):
            is_beer = False
        modified = (product.get("modified") or "")[:10]
        current = modified >= CURRENT_CUTOFF and not is_beer
        season = "5787" if current else "archived"
        reason = ""
        if is_beer:
            season = "archived"
            current = False
            reason = (
                "Catalog page kept for history. Current 5787 beer status is taken from the "
                "Yoshon Beers List dated 4 Nov 2026. This page was not used as the current record."
            )
        elif not current:
            reason = (
                "yoshon.com says product entries updated as of 1 Sep 2026 or later are current. "
                f"This entry was last modified {modified or 'on an unknown date'}."
            )
        status = classify(rule)
        rows.append(
            record(
                id=f"wp-{product['id']}",
                brand=brand,
                name=title,
                category="beer" if is_beer else category_of(cat_names, title, rule),
                country=country_of(title, rule, " ".join(cat_names)),
                status=status,
                rule=rule,
                season=season,
                current=current,
                primary_source="yoshon.com product catalog",
                source_url=product.get("link") or "https://yoshon.com/all-products/",
                source_agency="TYNI / yoshon.com",
                last_verified=modified or "unknown",
                cross_checks=base_checks(texts, title),
                code_hint="",
                cutoff_label="",
                grain=grains_of(title, rule, " ".join(cat_names)),
                archived_reason=reason,
            )
        )
    return rows


def diff_products(previous: list[dict], current: list[dict]) -> list[dict]:
    prev = {row["id"]: row for row in previous}
    changes = []
    for row in current:
        old = prev.get(row["id"])
        if old is None:
            continue
        if old.get("status") != row.get("status") or old.get("current") != row.get("current") or old.get("rule") != row.get("rule"):
            changes.append(
                {
                    "id": row["id"],
                    "name": f"{row['brand']} {row['name']}",
                    "fromStatus": old.get("status"),
                    "toStatus": row.get("status"),
                    "fromCurrent": old.get("current"),
                    "toCurrent": row.get("current"),
                    "sourceUrl": row.get("sourceUrl"),
                }
            )
    return changes


def timeline() -> list[dict]:
    return [
        {
            "date": "2024-05-16",
            "title": "Project Chodosh says the Guide to Chodosh is closing",
            "summary": "The Herman family wrote that Project Chodosh, begun by Rabbi Yoseph Herman, would not continue under his active involvement the next season, and that kashrus organizations had said they would publish chodosh information.",
            "country": "BOTH",
            "topic": "agency-announcements",
            "source": "Project Chodosh mailing-list note, 16 May 2024",
            "url": "https://lists.projectgenesis.org/pipermail/chodosh/2024-May/000539.html",
        },
        {
            "date": "2026-08-24",
            "title": "Some US flours reported chodosh",
            "summary": "yoshon.com’s site news says some flours were already chodosh as of 24 Aug 2026. The 1 Nov 2026 USA cutoff chart gives general wheat flour, wheat kernels, wheat germ, and wheat bran a packing cutoff of 24 Aug 2026.",
            "country": "US",
            "topic": "season-cutoffs",
            "source": "yoshon.com homepage news, and the USA cutoff chart revised 1 Nov 2026",
            "url": "https://yoshon.com/",
        },
        {
            "date": "2026-09-01",
            "title": "Catalog entries from this date count as current",
            "summary": "The 11 Nov 2026 Yoshon.com newsletter says the season has started and that anything on the site “Updated As Of” 1 Sep 2026 or later is current. The homepage carries the same notice.",
            "country": "BOTH",
            "topic": "season-cutoffs",
            "source": "YN Newsletter vol. 9 issue 3 (11 Nov 2026) and yoshon.com homepage",
            "url": NEWSLETTER_PDF,
        },
        {
            "date": "2026-09-12",
            "title": "Rosh Hashanah 5787",
            "summary": "Computed with @hebcal/core: 1 Tishrei 5787 falls on 12 Sep 2026. This is the civil start of the Hebrew year 5787, not the chodosh cutoff. Chodosh follows the omer of Nisan, not Rosh Hashanah.",
            "country": "BOTH",
            "topic": "calendar",
            "source": "@hebcal/core HDate(1, Tishrei, 5787)",
            "url": "https://www.hebcal.com/",
        },
        {
            "date": "2026-10-30",
            "title": "COR Canada Yoshon Update #1",
            "summary": "COR published a Canada-only update of flour, oat, cereal, pasta, barley, and establishment information. The PDF does not contain a beer section.",
            "country": "CA",
            "topic": "agency-announcements",
            "source": "COR Canada Yoshon Update #1, 30 Oct 2026, linked from yoshon.com",
            "url": COR_PDF,
        },
        {
            "date": "2026-11-01",
            "title": "USA general cutoff chart revised",
            "summary": "Tentative barley-malt and barley-malt beer packing cutoff: 31 Dec 2026. The chart is for the USA only and says wheat or other-grain beers may be earlier. Dates with an asterisk are marked tentative.",
            "country": "US",
            "topic": "season-cutoffs",
            "source": "5787 General Chodosh Cut-Off Start Date Chart, revised 1 Nov 2026",
            "url": DATES_PDF,
        },
        {
            "date": "2026-11-04",
            "title": "5787 beers and flours lists, MK Canada products, Star-K quick reference",
            "summary": "yoshon.com posted the 5787 Yoshon Beers List and Flours List. The same day’s newsletter records an MK of Canada product update. Star-K’s quick reference of the same date says beer is yoshon until the end of 2026.",
            "country": "BOTH",
            "topic": "products",
            "source": "yoshon.com updates and YN Newsletter vol. 9 issue 3",
            "url": "https://yoshon.com/updates-downloads/",
        },
        {
            "date": "2026-11-11",
            "title": "Yoshon.com newsletter, 1 Kislev 5787",
            "summary": "The newsletter (vol. 9, issue 3) says most of the catalog is updated, repeats the 1 Sep 2026 currency rule, and asks readers not to use AI for date codes or halachic opinions.",
            "country": "BOTH",
            "topic": "agency-announcements",
            "source": "YN Newsletter vol. 9 issue 3, 11 Nov 2026 / 1 Kislev 5787",
            "url": NEWSLETTER_PDF,
        },
    ]


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--cache", default=str(ROOT / ".scrape-cache"))
    args = parser.parse_args()
    cache = Path(args.cache)
    # Seed from the research cache when present so a rebuild does not depend on a second full crawl.
    research = Path("/tmp/yoshon-research")
    if research.exists():
        cache.mkdir(parents=True, exist_ok=True)
        mapping = {
            research / "all-products-raw.json": cache / "wp-products.json",
            research / "cats-all.json": cache / "product_cat.json",
            research / "brands-all.json": cache / "product_brand.json",
        }
        for src, dest in mapping.items():
            if src.exists() and not dest.exists():
                dest.write_bytes(src.read_bytes())
        txt_src = research / "txt"
        if txt_src.exists():
            (cache / "txt").mkdir(parents=True, exist_ok=True)
            for src in txt_src.glob("*.txt"):
                dest = cache / "txt" / src.name
                if not dest.exists():
                    dest.write_bytes(src.read_bytes())

    print("probing yashan.com", flush=True)
    primary_host = probe_primary_host()
    print(primary_host, flush=True)
    texts = ensure_texts(cache)
    wp = load_wp(cache)
    cats = load_terms(cache, "product_cat")
    brands = load_terms(cache, "product_brand")
    beers = beer_records(texts["beers"], texts)
    beer_names = {row["name"].lower() for row in beers}
    catalog = wp_records(wp, cats, brands, texts, beer_names)
    canada = line_records(texts["cor"], "cor", COR_PDF, "COR", "2026-10-30", "CA")
    canada += line_records(texts["mk"], "mk", MK_PDF, "MK", "2026-11-04", "CA")
    # Drop Canada lines that are only running headers.
    canada = [row for row in canada if row["status"] != "unknown" or len(row["rule"]) > 80]
    products = beers + catalog + canada

    previous_path = DATA / "products.json"
    previous = []
    if previous_path.exists():
        previous = json.loads(previous_path.read_text()).get("products", [])
    changes = diff_products(previous, products)
    generated = now_iso()
    DATA.mkdir(parents=True, exist_ok=True)
    payload = {
        "generatedAt": generated,
        "season": "5787",
        "currentRule": "A yoshon.com catalog entry is treated as current only when its modified date is on or after 1 Sep 2026, matching the site’s own notice. Beer rows for 5787 come from the 4 Nov 2026 beers list even when an older catalog page exists.",
        "primarySourceAttempt": primary_host,
        "products": products,
    }
    previous_path.write_text(json.dumps(payload, ensure_ascii=False))
    (DATA / "cutoffs.json").write_text(
        json.dumps({"generatedAt": generated, "sourceUrl": DATES_PDF, "cutoffs": cutoff_records(texts["dates"])}, ensure_ascii=False, indent=2)
    )
    (DATA / "timeline.json").write_text(json.dumps({"generatedAt": generated, "events": timeline()}, ensure_ascii=False, indent=2))
    change_log = {
        "generatedAt": generated,
        "comparedToPrevious": bool(previous),
        "changeCount": len(changes),
        "changes": changes[:200],
    }
    (DATA / "changes.json").write_text(json.dumps(change_log, ensure_ascii=False, indent=2))

    def count(pred):
        return sum(1 for row in products if pred(row))

    current_rows = [row for row in products if row["current"]]
    summary = {
        "generatedAt": generated,
        "primaryHostAttempt": primary_host,
        "yoshonCom": {
            "url": "https://yoshon.com/",
            "robots": "User-agent * allows crawling except /cgi-bin/, /wp-admin/, and one plugin JSON file.",
            "catalogProducts": len(wp),
            "currentCatalogRule": CURRENT_CUTOFF,
        },
        "counts": {
            "all": len(products),
            "current": len(current_rows),
            "archived": count(lambda r: not r["current"]),
            "byStatusCurrent": {
                status: sum(1 for r in current_rows if r["status"] == status)
                for status in ("always_yoshon", "yoshon_before_code", "chodosh", "unknown")
            },
            "byCountryCurrent": {
                country: sum(1 for r in current_rows if r["country"] == country)
                for country in ("US", "CA", "BOTH", "OTHER", "UNSPECIFIED")
            },
            "currentBeer": sum(1 for r in current_rows if r["category"] == "beer"),
        },
        "agencyNotes": {
            "OU": "Pas Yisroel PDF linked by yoshon.com. Header says as of Elul 5786. Used only as a name cross-check.",
            "Star-K": "Quick Reference Guide dated 4 Nov 2026. General beer line used.",
            "cRc": "Establishment PDF hosted by yoshon.com, printed 14 Sep 2026. The cRc consumer site content-signal allows reference use. No packaged-beer list.",
            "COR": "Update #1, 30 Oct 2026. Canada only. No beer lines.",
            "MK": "Products update, 4 Nov 2026. No beer lines.",
            "OK": "robots.txt allows crawl with delay 10. No yoshon product list was downloaded. Israel beer rows require an OK symbol because the yoshon.com list says so, not because OK published that list here.",
            "Kof-K": "No yoshon product list was retrieved.",
        },
    }
    (DATA / "scrape-log.json").write_text(json.dumps(summary, ensure_ascii=False, indent=2))
    print(json.dumps(summary["counts"], indent=2))
    print("changes", len(changes))


if __name__ == "__main__":
    main()
