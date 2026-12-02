"""SQLite-backed destination retrieval and verified map reference grounding for Kera Buddy."""

from __future__ import annotations

import re
from typing import Iterable

from sqlalchemy.orm import Session

try:
    from ..models import Destination
    from ..schemas import AIDestinationMapRefOut
    from .ai_providers.base import AIProviderMessage
except ImportError:
    from models import Destination
    from schemas import AIDestinationMapRefOut
    from services.ai_providers.base import AIProviderMessage

MAX_RAG_DESTINATIONS = 6

# Query translation hints for Malayalam place/district/category terms -> English DB lookup terms.
# Destination facts themselves are never hardcoded here; all output comes from SQLite rows.
MALAYALAM_QUERY_TERMS: dict[str, tuple[str, ...]] = {
    "മൂന്നാർ": ("munnar", "idukki", "hill stations"),
    "മൂന്നാറിലെ": ("munnar",),
    "മൂന്നാറിൽ": ("munnar",),
    "വയനാട്": ("wayanad",),
    "വയനാട്ടിലെ": ("wayanad",),
    "വയനാട്ടിൽ": ("wayanad",),
    "വാഗമൺ": ("vagamon",),
    "പൊന്മുടി": ("ponmudi",),
    "നെല്ലിയാമ്പതി": ("nelliampathy",),
    "രാമക്കൽമേട്": ("ramakkalmedu",),
    "ആലപ്പുഴ": ("alappuzha", "backwaters"),
    "കുമരകം": ("kumarakom", "backwaters"),
    "അഷ്ടമുടി": ("ashtamudi",),
    "മൺറോ": ("munroe-island",),
    "കുട്ടനാട്": ("kuttanad",),
    "വർക്കല": ("varkala", "beaches"),
    "കോവളം": ("kovalam", "beaches"),
    "ചെറായി": ("cherai",),
    "മാരാരി": ("marari",),
    "ബേക്കൽ": ("bekal",),
    "മുഴപ്പിലങ്ങാട്": ("muzhappilangad",),
    "അതിരപ്പിള്ളി": ("athirappilly", "waterfalls"),
    "വാഴച്ചാൽ": ("vazhachal",),
    "മീൻമുട്ടി": ("meenmutty",),
    "സൂചിപ്പാറ": ("soochipara",),
    "തൊമ്മൻകുത്ത്": ("thommankuthu",),
    "കൊച്ചി": ("fort kochi", "mattancherry"),
    "ഫോർട്ട് കൊച്ചി": ("fort kochi",),
    "മട്ടാഞ്ചേരി": ("mattancherry",),
    "തൃശ്ശൂർ": ("thrissur", "cheppara"),
    "ചെപ്പാറ": ("cheppara",),
    "പാലക്കാട്": ("palakkad",),
    "തേക്കടി": ("thekkady", "wildlife"),
    "സൈലന്റ് വാലി": ("silent valley",),
    "പറമ്പിക്കുളം": ("parambikulam",),
    "ഇരവികുളം": ("eravikulam",),
    "തട്ടേക്കാട്": ("thattekad",),
    "ഇടുക്കി": ("idukki", "munnar", "vagamon", "thekkady"),
    "ഹിൽ സ്റ്റേഷൻ": ("hill stations",),
    "ഹിൽ": ("hill stations",),
    "മലയോര": ("hill stations",),
    "കായൽ": ("backwaters",),
    "ഹൗസ്ബോട്ട്": ("backwaters",),
    "ബീച്ച്": ("beaches",),
    "കടൽത്തീരം": ("beaches",),
    "വെള്ളച്ചാട്ടം": ("waterfalls",),
    "വന്യജീവി": ("wildlife",),
    "പൈതൃക": ("heritage",),
    "വിനോദസഞ്ചാര": ("tourist", "kerala"),
    "യാത്ര": ("trip", "itinerary"),
}

CATEGORY_KEYWORDS: dict[str, tuple[str, ...]] = {
    "hill stations": ("hill", "hills", "mountain", "mist", "tea", "cool", "plantation"),
    "backwaters": ("backwater", "backwaters", "houseboat", "lagoon", "canal", "lake"),
    "beaches": ("beach", "beaches", "coast", "coastal", "sea", "sunset", "cliff"),
    "waterfalls": ("waterfall", "waterfalls", "falls", "cascade"),
    "heritage": ("heritage", "fort", "palace", "history", "historic", "temple", "culture", "colonial"),
    "wildlife": ("wildlife", "forest", "safari", "national park", "sanctuary", "bird", "elephant", "tiger"),
}

STOP_WORDS = {
    "the", "and", "for", "with", "show", "plan", "best", "top", "good", "in",
    "on", "to", "of", "a", "an", "my", "me", "kerala", "map", "trip", "days",
    "day", "place", "places", "destinations", "destination", "visit", "what",
    "where", "which", "are", "is", "can", "you", "suggest", "tell", "about",
    "three", "two", "four", "five", "budget", "itinerary", "india", "please",
    "guide", "travel", "from", "near", "how",
}

DISTRICT_DESTINATION_HINTS: dict[str, tuple[str, ...]] = {
    "wayanad": ("wayanad", "meenmutty-falls", "soochipara-falls"),
    "idukki": ("munnar", "vagamon", "thekkady", "ramakkalmedu", "eravikulam", "thommankuthu"),
    "alappuzha": ("alappuzha", "kuttanad", "marari-beach"),
    "ernakulam": ("fort-kochi", "mattancherry", "cherai-beach", "thattekad"),
    "kochi": ("fort-kochi", "mattancherry", "cherai-beach"),
    "thiruvananthapuram": ("kovalam", "varkala", "ponmudi"),
    "trivandrum": ("kovalam", "varkala", "ponmudi"),
    "thrissur": ("thrissur", "athirappilly", "vazhachal", "cheppara"),
    "palakkad": ("palakkad-fort", "nelliampathy", "silent-valley", "parambikulam"),
    "kollam": ("ashtamudi", "munroe-island"),
    "kasaragod": ("bekal-fort", "bekal-beach"),
    "kannur": ("muzhappilangad",),
    "kottayam": ("kumarakom",),
}


def _has_valid_coords(dest: Destination) -> bool:
    if dest.latitude is None or dest.longitude is None:
        return False
    return -90.0 <= float(dest.latitude) <= 90.0 and -180.0 <= float(dest.longitude) <= 180.0


def _expand_query_terms(raw_text: str) -> tuple[list[str], set[str]]:
    """Extract normalized English tokens + Malayalam translated tokens and matched categories."""
    lowered = raw_text.lower()
    terms: list[str] = []

    for ml_word, eq_terms in MALAYALAM_QUERY_TERMS.items():
        if ml_word in raw_text:
            terms.extend(eq_terms)

    ascii_words = re.findall(r"[a-z0-9]{2,}", lowered)
    for word in ascii_words:
        if word not in STOP_WORDS:
            terms.append(word)

    matched_categories: set[str] = set()
    combined = f"{lowered} {' '.join(terms)}"
    for cat_key, cat_words in CATEGORY_KEYWORDS.items():
        if cat_key in combined or any(re.search(rf"\b{re.escape(w)}\b", combined) for w in cat_words):
            matched_categories.add(cat_key)

    return list(dict.fromkeys(terms)), matched_categories


def _score_destination(
    dest: Destination,
    *,
    current_text: str,
    current_terms: list[str],
    current_categories: set[str],
    history_text: str,
    history_terms: list[str],
    history_categories: set[str],
) -> int:
    score = 0
    name_l = (dest.name or "").lower()
    slug_l = (dest.slug or "").lower()
    slug_space = slug_l.replace("-", " ")
    cat_l = (dest.category or "").lower()
    district_l = (dest.district or "").lower()
    blob = " ".join(
        [
            name_l,
            slug_space,
            cat_l,
            district_l,
            (dest.card_description or "").lower(),
            (dest.description or "").lower(),
            " ".join(str(x).lower() for x in (dest.highlights or [])),
            (dest.experiences or "").lower(),
            (dest.best_time or "").lower(),
        ]
    )

    # Strong direct matches in current query
    if name_l and (name_l in current_text or slug_space in current_text):
        score += 120
    for term in current_terms:
        if len(term) >= 3 and (term in name_l or term in slug_l):
            score += 75
        if district_l and term in district_l:
            score += 55
        if term in DISTRICT_DESTINATION_HINTS and slug_l in DISTRICT_DESTINATION_HINTS[term]:
            score += 50
        if term in blob:
            score += 14

    if cat_l in current_categories:
        score += 48

    # Follow-up conversational context boost (only when current query is light or follow-up)
    if name_l and (name_l in history_text or slug_space in history_text):
        score += 36
    for term in history_terms:
        if len(term) >= 3 and (term in name_l or term in slug_l):
            score += 22
        if district_l and term in district_l:
            score += 18
        if term in DISTRICT_DESTINATION_HINTS and slug_l in DISTRICT_DESTINATION_HINTS[term]:
            score += 16
    if cat_l in history_categories:
        score += 16

    return score


def retrieve_relevant_destinations(
    db: Session,
    *,
    user_message: str,
    history: list[AIProviderMessage],
    max_results: int = MAX_RAG_DESTINATIONS,
) -> list[Destination]:
    """Query live SQLite Destination records and rank by relevance to query and recent context."""
    all_rows = db.query(Destination).order_by(Destination.id.asc()).all()
    if not all_rows:
        return []

    current_terms, current_cats = _expand_query_terms(user_message)
    recent_user_turns = [t.content for t in history if t.role == "user"][-3:]
    history_joined = " ".join(recent_user_turns)
    history_terms, history_cats = _expand_query_terms(history_joined)

    current_expanded_text = f"{user_message.lower()} {' '.join(current_terms)}"
    history_expanded_text = f"{history_joined.lower()} {' '.join(history_terms)}"

    scored: list[tuple[int, int, Destination]] = []
    for dest in all_rows:
        s = _score_destination(
            dest,
            current_text=current_expanded_text,
            current_terms=current_terms,
            current_categories=current_cats,
            history_text=history_expanded_text,
            history_terms=history_terms,
            history_categories=history_cats,
        )
        coord_bonus = 1 if _has_valid_coords(dest) else 0
        if s > 0:
            scored.append((s, coord_bonus, dest))

    scored.sort(key=lambda item: (-item[0], -item[1], item[2].id))
    selected = [item[2] for item in scored[:max_results]]

    # If the user asked a broad Kerala trip/itinerary question with few direct matches,
    # pick a diverse cross-category sample directly from the live database.
    if len(selected) < min(4, len(all_rows)):
        selected_ids = {d.id for d in selected}
        seen_cats = {(d.category or "").lower() for d in selected}
        # First pass: one destination per unseen category
        for dest in all_rows:
            if dest.id in selected_ids:
                continue
            cat_l = (dest.category or "").lower()
            if cat_l and cat_l not in seen_cats:
                selected.append(dest)
                selected_ids.add(dest.id)
                seen_cats.add(cat_l)
                if len(selected) >= max_results:
                    break
        # Second pass if still under target
        if len(selected) < min(4, len(all_rows)):
            for dest in all_rows:
                if dest.id not in selected_ids:
                    selected.append(dest)
                    selected_ids.add(dest.id)
                    if len(selected) >= min(4, max_results):
                        break

    return selected[:max_results]


def format_rag_context_block(destinations: Iterable[Destination]) -> str:
    """Build a bounded plain-text grounding block from verified SQLite destination records."""
    dest_list = list(destinations)
    if not dest_list:
        return "No matching records found in the Kerala Explorer destination database."

    lines = [
        "VERIFIED KERALA EXPLORER DATABASE RECORDS (use exact destination names when recommending these places):"
    ]
    for d in dest_list:
        highlights = ", ".join(str(h) for h in (d.highlights or [])[:4])
        summary = (d.card_description or d.description or d.introduction or "").strip()
        if len(summary) > 220:
            summary = summary[:217].rstrip() + "..."
        best_time = (d.best_time or "").strip() or "Not specified"
        duration = (d.duration or "").strip() or "Not specified"
        district = (d.district or "").strip() or "Kerala"
        has_coords = "true" if _has_valid_coords(d) else "false"
        lines.append(
            f"- name=\"{d.name}\" | category=\"{d.category or 'Destination'}\" | district=\"{district}\" "
            f"| duration=\"{duration}\" | bestTime=\"{best_time}\" | coordinatesVerified={has_coords} "
            f"| summary=\"{summary}\""
            + (f" | highlights=[{highlights}]" if highlights else "")
        )
    return "\n".join(lines)


def _find_destination_first_pos(dest: Destination, reply_lower: str, reply_raw: str) -> int | None:
    """Find the earliest character position where a DB destination appears in English or Malayalam."""
    positions: list[int] = []
    name_l = (dest.name or "").strip().lower()
    slug_l = (dest.slug or "").strip().lower()

    if name_l:
        m = re.search(rf"(?<![a-z0-9]){re.escape(name_l)}(?![a-z0-9])", reply_lower)
        if m:
            positions.append(m.start())
    if slug_l and slug_l != name_l:
        slug_words = slug_l.replace("-", " ")
        m2 = re.search(rf"(?<![a-z0-9]){re.escape(slug_words)}(?![a-z0-9])", reply_lower)
        if m2:
            positions.append(m2.start())

    # Check Malayalam aliases pointing to this destination slug/name
    for ml_term, eq_terms in MALAYALAM_QUERY_TERMS.items():
        if slug_l in eq_terms or name_l in eq_terms:
            idx = reply_raw.find(ml_term)
            if idx != -1:
                positions.append(idx)

    return min(positions) if positions else None


def to_map_ref_out(dest: Destination, order: int) -> AIDestinationMapRefOut | None:
    """Convert a SQLite Destination row to AIDestinationMapRefOut ONLY if verified coordinates exist."""
    if not _has_valid_coords(dest):
        return None
    return AIDestinationMapRefOut(
        id=dest.id,
        name=dest.name,
        slug=dest.slug,
        category=dest.category,
        district=dest.district,
        image=dest.image,
        duration=dest.duration,
        latitude=float(dest.latitude),  # type: ignore[arg-type]
        longitude=float(dest.longitude),  # type: ignore[arg-type]
        order=order,
    )


def extract_verified_destinations_from_reply(
    reply_text: str,
    retrieved_candidates: list[Destination],
    db: Session,
) -> list[AIDestinationMapRefOut]:
    """Identify DB destinations genuinely mentioned in the AI reply ordered by itinerary/text flow.

    All names, slugs, images, and coordinates come strictly from SQLite Destination rows.
    Destinations lacking valid coordinates are excluded from map markers.
    """
    reply_lower = reply_text.lower()
    all_db_rows = db.query(Destination).order_by(Destination.id.asc()).all()
    candidate_ids = {d.id for d in retrieved_candidates}

    matched: list[tuple[int, int, Destination]] = []
    for dest in all_db_rows:
        pos = _find_destination_first_pos(dest, reply_lower, reply_text)
        if pos is not None:
            # Prefer exact position; tie-break retrieved candidates first
            tier = 0 if dest.id in candidate_ids else 1
            matched.append((pos, tier, dest))

    matched.sort(key=lambda item: (item[0], item[1], item[2].id))

    refs: list[AIDestinationMapRefOut] = []
    seen_ids: set[int] = set()
    order_num = 1
    for _, _, dest in matched:
        if dest.id in seen_ids:
            continue
        seen_ids.add(dest.id)
        mapped = to_map_ref_out(dest, order_num)
        if mapped is not None:
            refs.append(mapped)
            order_num += 1
        if len(refs) >= 8:
            break
    return refs


def resolve_stored_destination_refs(
    db: Session,
    raw_refs: object,
) -> list[AIDestinationMapRefOut]:
    """Re-resolve persisted [{"id": int, "order": int}] refs live against SQLite Destination rows."""
    if not isinstance(raw_refs, list) or not raw_refs:
        return []

    ordered_pairs: list[tuple[int, int]] = []
    for idx, item in enumerate(raw_refs, start=1):
        if isinstance(item, dict):
            did = item.get("id")
            order = item.get("order", idx)
            if isinstance(did, int) and did > 0:
                ordered_pairs.append((did, int(order) if isinstance(order, int) and order > 0 else idx))
        elif isinstance(item, int) and item > 0:
            ordered_pairs.append((item, idx))

    if not ordered_pairs:
        return []

    ids = [did for did, _ in ordered_pairs]
    rows = db.query(Destination).filter(Destination.id.in_(ids)).all()
    row_map = {row.id: row for row in rows}

    ordered_pairs.sort(key=lambda pair: pair[1])
    resolved: list[AIDestinationMapRefOut] = []
    next_order = 1
    for did, _ in ordered_pairs:
        row = row_map.get(did)
        if row is None:
            continue
        mapped = to_map_ref_out(row, next_order)
        if mapped is not None:
            resolved.append(mapped)
            next_order += 1
    return resolved
