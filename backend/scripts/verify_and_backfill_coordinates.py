"""Verify and backfill destination coordinates from OpenStreetMap Nominatim and Wikipedia GeoData.

Never generates coordinates via AI or overwrites existing coordinates/content.
"""

from __future__ import annotations

import json
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from database import SessionLocal  # noqa: E402
from models import Destination  # noqa: E402

DATA_PATH = BACKEND_DIR / "data" / "verified_coordinates.json"
USER_AGENT = "KeralaExplorerPhase8Geocoder/1.0 (https://kerala-explorer.local)"

# Strict Kerala geographical bounding box
KERALA_LAT_MIN, KERALA_LAT_MAX = 8.15, 12.90
KERALA_LON_MIN, KERALA_LON_MAX = 74.80, 77.65


def _in_kerala_bounds(lat: float, lon: float) -> bool:
    return (
        KERALA_LAT_MIN <= lat <= KERALA_LAT_MAX
        and KERALA_LON_MIN <= lon <= KERALA_LON_MAX
    )


def _fetch_json(url: str) -> object:
    req = urllib.request.Request(
        url,
        headers={"User-Agent": USER_AGENT, "Accept": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=15) as resp:
        return json.loads(resp.read().decode("utf-8"))


def _query_nominatim(name: str, district: str | None) -> dict | None:
    queries = [f"{name}, Kerala, India"]
    if district:
        queries.insert(0, f"{name}, {district}, Kerala, India")

    for q in queries:
        encoded = urllib.parse.urlencode({"q": q, "format": "jsonv2", "limit": 5, "addressdetails": 1})
        url = f"https://nominatim.openstreetmap.org/search?{encoded}"
        try:
            results = _fetch_json(url)
        except Exception:
            results = []
        time.sleep(1.05)

        if not isinstance(results, list):
            continue
        for item in results:
            try:
                lat = float(item["lat"])
                lon = float(item["lon"])
            except (KeyError, TypeError, ValueError):
                continue
            display = str(item.get("display_name") or "")
            addr = item.get("address") or {}
            state = str(addr.get("state") or "")
            if _in_kerala_bounds(lat, lon) and (
                "kerala" in display.lower() or state.lower() == "kerala"
            ):
                return {
                    "source": "OpenStreetMap Nominatim",
                    "query": q,
                    "matchedLabel": display,
                    "latitude": round(lat, 6),
                    "longitude": round(lon, 6),
                }
    return None


def _query_wikipedia_geodata(name: str) -> dict | None:
    for search_title in (f"{name}, Kerala", name):
        params = urllib.parse.urlencode(
            {
                "action": "query",
                "generator": "search",
                "gsrsearch": f"{search_title} Kerala",
                "gsrlimit": 3,
                "prop": "coordinates|extracts",
                "exintro": 1,
                "explaintext": 1,
                "exsentences": 2,
                "format": "json",
            }
        )
        url = f"https://en.wikipedia.org/w/api.php?{params}"
        try:
            data = _fetch_json(url)
        except Exception:
            continue

        pages = (data.get("query") or {}).get("pages") if isinstance(data, dict) else None
        if not isinstance(pages, dict):
            continue

        for page in sorted(pages.values(), key=lambda p: p.get("index", 99)):
            coords = page.get("coordinates") or []
            extract = str(page.get("extract") or "")
            title = str(page.get("title") or "")
            if not coords:
                continue
            try:
                lat = float(coords[0]["lat"])
                lon = float(coords[0]["lon"])
            except (KeyError, TypeError, ValueError):
                continue
            if _in_kerala_bounds(lat, lon) and (
                "kerala" in extract.lower() or "kerala" in title.lower() or name.lower() in title.lower()
            ):
                return {
                    "source": "Wikipedia GeoData API",
                    "query": search_title,
                    "matchedLabel": title,
                    "latitude": round(lat, 6),
                    "longitude": round(lon, 6),
                }
    return None


def main() -> int:
    existing_cache: dict[str, dict] = {}
    if DATA_PATH.exists():
        try:
            loaded = json.loads(DATA_PATH.read_text(encoding="utf-8"))
            if isinstance(loaded, dict):
                existing_cache = loaded
        except Exception:
            existing_cache = {}

    verified_count = 0
    unverified: list[str] = []
    updated_rows = 0

    with SessionLocal() as db:
        rows = db.query(Destination).order_by(Destination.id.asc()).all()
        for row in rows:
            cached = existing_cache.get(row.slug)
            if cached and cached.get("status") == "verified":
                match = cached
            else:
                found = _query_nominatim(row.name, row.district) or _query_wikipedia_geodata(row.name)
                if found:
                    match = {"status": "verified", "name": row.name, **found}
                else:
                    match = {"status": "unverified", "name": row.name}
                existing_cache[row.slug] = match

            if match.get("status") == "verified":
                verified_count += 1
                if row.latitude is None and row.longitude is None:
                    row.latitude = float(match["latitude"])
                    row.longitude = float(match["longitude"])
                    updated_rows += 1
            else:
                unverified.append(f"{row.id}: {row.name} ({row.slug})")

        db.commit()

    DATA_PATH.parent.mkdir(parents=True, exist_ok=True)
    DATA_PATH.write_text(json.dumps(existing_cache, indent=2, ensure_ascii=False), encoding="utf-8")

    print(f"VERIFIED_COUNT={verified_count}")
    print(f"UPDATED_DB_ROWS={updated_rows}")
    print(f"UNVERIFIED_COUNT={len(unverified)}")
    for item in unverified:
        print("UNVERIFIED:", item)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
