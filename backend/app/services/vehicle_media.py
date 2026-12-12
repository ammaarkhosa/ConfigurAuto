from __future__ import annotations

import json
import re
from datetime import datetime, timedelta, timezone
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from app.config import settings


KNOWN_CAR_MAKES = {
    "acura",
    "alfa",
    "alfa romeo",
    "aston martin",
    "audi",
    "bentley",
    "bmw",
    "bugatti",
    "buick",
    "cadillac",
    "chevrolet",
    "chevy",
    "chrysler",
    "dodge",
    "ferrari",
    "fiat",
    "ford",
    "genesis",
    "gmc",
    "honda",
    "hyundai",
    "infiniti",
    "jaguar",
    "jeep",
    "kia",
    "lamborghini",
    "land rover",
    "lexus",
    "lincoln",
    "lotus",
    "maserati",
    "maybach",
    "mazda",
    "mclaren",
    "mercedes",
    "mercedes-benz",
    "mini",
    "mitsubishi",
    "nissan",
    "pagani",
    "polestar",
    "porsche",
    "ram",
    "rivian",
    "rolls-royce",
    "saab",
    "subaru",
    "suzuki",
    "tesla",
    "toyota",
    "volkswagen",
    "volvo",
}


BAD_IMAGE_TERMS = {
    "interior",
    "dashboard",
    "steering wheel",
    "engine bay",
    "engine",
    "wheel",
    "wheels",
    "rim",
    "rims",
    "parts",
    "part",
    "accessory",
    "toy",
    "model car",
    "diecast",
    "lego",
    "render",
    "concept",
    "logo",
    "badge",
    "wallpaper",
    "phone wallpaper",
    "game",
    "screenshot",
}


PREFERRED_SOURCE_TERMS = {
    "manufacturer",
    "official",
    "ford",
    "chevrolet",
    "porsche",
    "bmw",
    "mercedes",
    "audi",
    "toyota",
    "car and driver",
    "motortrend",
    "road and track",
    "autoblog",
    "edmunds",
    "cars.com",
    "motor1",
}


# Known model-variant conflicts.
#
# These are intentionally limited to cases where confusing
# variants would produce a materially wrong vehicle image.
VARIANT_CONFLICTS = {
    "gt3": {
        "gt3 rs",
        "911 st",
        "st",
        "turbo",
        "turbo s",
        "carrera",
        "carrera s",
        "carrera t",
        "dakar",
        "targa",
        "speedster",
    },
    "gt3 rs": {
        "gt3",
        "911 st",
        "st",
        "turbo",
        "turbo s",
        "carrera",
        "carrera s",
        "carrera t",
        "dakar",
        "targa",
        "speedster",
    },
    "st": {
        "gt3",
        "gt3 rs",
        "turbo",
        "turbo s",
        "carrera",
        "carrera s",
        "carrera t",
        "dakar",
        "targa",
        "speedster",
    },
    "turbo": {
        "gt3",
        "gt3 rs",
        "st",
        "turbo s",
        "carrera",
        "carrera s",
        "carrera t",
        "dakar",
        "targa",
        "speedster",
    },
    "turbo s": {
        "gt3",
        "gt3 rs",
        "st",
        "carrera",
        "carrera s",
        "carrera t",
        "dakar",
        "targa",
        "speedster",
    },
}


def _normalize(value: str | None) -> str:
    if not value:
        return ""

    return re.sub(
        r"[^a-z0-9]+",
        " ",
        value.lower(),
    ).strip()


def _tokens(value: str | None) -> set[str]:
    normalized = _normalize(value)

    if not normalized:
        return set()

    return set(normalized.split())


def _contains_phrase(
    text: str,
    phrase: str,
) -> bool:
    normalized_text = _normalize(text)
    normalized_phrase = _normalize(phrase)

    if not normalized_phrase:
        return False

    return normalized_phrase in normalized_text


def _model_tokens(
    model: str,
) -> set[str]:
    ignored = {
        "the",
        "model",
        "series",
        "edition",
        "performance",
        "package",
        "pack",
        "new",
        "all",
        "wheel",
        "drive",
        "awd",
        "rwd",
        "fwd",
    }

    return {
        token
        for token in _tokens(model)
        if token not in ignored
    }


def _candidate_text(
    candidate: dict,
) -> str:
    return " ".join(
        str(candidate.get(key) or "")
        for key in (
            "title",
            "source",
            "link",
        )
    )


def _contains_wrong_make(
    candidate_text: str,
    expected_make: str,
) -> bool:
    normalized = _normalize(candidate_text)
    expected = _normalize(expected_make)

    if not expected:
        return False

    for make in KNOWN_CAR_MAKES:
        normalized_make = _normalize(make)

        if (
            normalized_make
            and normalized_make != expected
            and normalized_make in normalized
        ):
            return True

    return False


def _variant_in_text(
    text: str,
    variants: set[str],
) -> str | None:
    """
    Find a conflicting variant designation in text.

    Longer variants are checked first so "GT3 RS" is detected
    before the shorter "RS"/"GT3" tokens where applicable.
    """

    normalized = _normalize(text)

    if not normalized:
        return None

    ordered = sorted(
        variants,
        key=lambda value: len(
            _normalize(value)
        ),
        reverse=True,
    )

    for variant in ordered:
        normalized_variant = _normalize(
            variant
        )

        if not normalized_variant:
            continue

        if normalized_variant in normalized:
            return variant

    return None


def _requested_variant(
    model: str,
) -> str | None:
    """
    Identify the specific requested designation for which
    variant-conflict rules are available.
    """

    normalized = _normalize(model)

    if not normalized:
        return None

    for variant in sorted(
        VARIANT_CONFLICTS,
        key=lambda value: len(value),
        reverse=True,
    ):
        if _contains_phrase(
            normalized,
            variant,
        ):
            return variant

    return None


def _url_variant_conflict(
    candidate: dict,
    model: str,
) -> str | None:
    """
    Inspect the actual image URL.

    This is deliberately separate from article metadata.

    A search result can point to an article titled:
        "2024 Porsche 911 GT3 / GT3 RS Review"

    while the actual image URL can be:
        "2024-porsche-911-st-exterior.jpg"

    In that situation the image itself is the wrong variant
    and must be rejected.
    """

    requested_variant = _requested_variant(
        model
    )

    if not requested_variant:
        return None

    conflicts = VARIANT_CONFLICTS.get(
        requested_variant,
        set(),
    )

    image_url = " ".join(
        str(candidate.get(key) or "")
        for key in (
            "original",
            "thumbnail",
        )
    )

    return _variant_in_text(
        image_url,
        conflicts,
    )


def _title_variant_conflict(
    candidate: dict,
    model: str,
) -> str | None:
    """
    Inspect the image-result title.

    A title explicitly identifying a conflicting variant is
    strong negative evidence.
    """

    requested_variant = _requested_variant(
        model
    )

    if not requested_variant:
        return None

    conflicts = VARIANT_CONFLICTS.get(
        requested_variant,
        set(),
    )

    return _variant_in_text(
        str(candidate.get("title") or ""),
        conflicts,
    )


def build_vehicle_search_query(
    make: str,
    model: str,
    year: int,
) -> str:
    """
    Use a highly specific Google Images query.

    The quoted identity reduces unrelated results while the
    intitle constraint encourages result titles to contain
    the requested make/model.
    """

    return (
        f'"{year} {make} {model}" '
        f'intitle:"{make} {model}" '
        "automotive exterior"
    )


def _score_candidate(
    candidate: dict,
    make: str,
    model: str,
    year: int,
) -> tuple[float, dict]:
    title = str(
        candidate.get("title") or ""
    )

    source = str(
        candidate.get("source") or ""
    )

    link = str(
        candidate.get("link") or ""
    )

    original = str(
        candidate.get("original") or ""
    )

    thumbnail = str(
        candidate.get("thumbnail") or ""
    )

    title_normalized = _normalize(
        title
    )

    metadata_text = " ".join(
        (
            source,
            link,
        )
    )

    all_text = " ".join(
        (
            title,
            source,
            link,
        )
    )

    normalized_all_text = _normalize(
        all_text
    )

    score = 0.0
    reasons: list[str] = []

    make_normalized = _normalize(
        make
    )

    model_normalized = _normalize(
        model
    )

    year_text = str(year)

    model_tokens = _model_tokens(
        model
    )

    # ---------------------------------------------------------
    # ACTUAL IMAGE URL VARIANT CHECK
    # ---------------------------------------------------------

    url_variant_conflict = (
        _url_variant_conflict(
            candidate,
            model,
        )
    )

    if url_variant_conflict:
        score -= 150
        reasons.append(
            "image-url-variant-conflict:"
            f"{url_variant_conflict}"
        )

    # ---------------------------------------------------------
    # IMAGE TITLE VARIANT CHECK
    # ---------------------------------------------------------

    title_variant_conflict = (
        _title_variant_conflict(
            candidate,
            model,
        )
    )

    if title_variant_conflict:
        score -= 90
        reasons.append(
            "title-variant-conflict:"
            f"{title_variant_conflict}"
        )

    # ---------------------------------------------------------
    # MAKE MATCH
    # ---------------------------------------------------------

    if make_normalized and _contains_phrase(
        title_normalized,
        make_normalized,
    ):
        score += 35
        reasons.append(
            "title-make-match"
        )

    elif make_normalized and _contains_phrase(
        normalized_all_text,
        make_normalized,
    ):
        score += 20
        reasons.append(
            "metadata-make-match"
        )

    else:
        score -= 45
        reasons.append(
            "missing-make"
        )

    # ---------------------------------------------------------
    # MODEL MATCH
    # ---------------------------------------------------------

    if model_normalized and _contains_phrase(
        title_normalized,
        model_normalized,
    ):
        score += 45
        reasons.append(
            "title-exact-model-match"
        )

    elif model_normalized and _contains_phrase(
        normalized_all_text,
        model_normalized,
    ):
        score += 20
        reasons.append(
            "metadata-exact-model-match"
        )

    else:
        matching_model_tokens = sum(
            1
            for token in model_tokens
            if token in title_normalized.split()
        )

        score += min(
            15,
            matching_model_tokens * 5,
        )

        if matching_model_tokens:
            reasons.append(
                "partial-model-match"
            )
        else:
            reasons.append(
                "missing-exact-model"
            )

    # ---------------------------------------------------------
    # YEAR MATCH
    # ---------------------------------------------------------

    if year_text in title_normalized:
        score += 20
        reasons.append(
            "title-year-match"
        )

    elif year_text in normalized_all_text:
        score += 10
        reasons.append(
            "metadata-year-match"
        )

    else:
        score -= 3
        reasons.append(
            "year-not-explicit"
        )

    # ---------------------------------------------------------
    # WRONG MAKE
    # ---------------------------------------------------------

    if _contains_wrong_make(
        normalized_all_text,
        make,
    ):
        score -= 60
        reasons.append(
            "wrong-make-detected"
        )

    # ---------------------------------------------------------
    # BAD IMAGE TERMS
    # ---------------------------------------------------------

    for term in BAD_IMAGE_TERMS:
        if term in title_normalized:
            score -= 25
            reasons.append(
                f"title-bad-term:{term}"
            )

        elif term in normalized_all_text:
            score -= 12
            reasons.append(
                f"metadata-bad-term:{term}"
            )

    # ---------------------------------------------------------
    # PREFERRED SOURCES
    # ---------------------------------------------------------

    source_normalized = _normalize(
        source
    )

    if any(
        term in source_normalized
        for term in PREFERRED_SOURCE_TERMS
    ):
        score += 8
        reasons.append(
            "preferred-source"
        )

    # ---------------------------------------------------------
    # RESOLUTION
    # ---------------------------------------------------------

    try:
        width = int(
            candidate.get(
                "original_width"
            )
            or 0
        )
    except (TypeError, ValueError):
        width = 0

    try:
        height = int(
            candidate.get(
                "original_height"
            )
            or 0
        )
    except (TypeError, ValueError):
        height = 0

    if width >= 1000 and height >= 600:
        score += 8
        reasons.append(
            "high-resolution"
        )

    elif width >= 700 and height >= 450:
        score += 4
        reasons.append(
            "usable-resolution"
        )

    # ---------------------------------------------------------
    # RESULT POSITION
    # ---------------------------------------------------------

    try:
        position = int(
            candidate.get("position")
            or 99
        )
    except (TypeError, ValueError):
        position = 99

    score -= min(
        10,
        max(
            0,
            position - 1,
        )
        * 0.15,
    )

    # ---------------------------------------------------------
    # IMAGE URL EXISTENCE
    # ---------------------------------------------------------

    if not original and not thumbnail:
        score -= 100
        reasons.append(
            "no-image-url"
        )

    return score, {
        "score": round(
            score,
            2,
        ),
        "reasons": reasons,
        "title": title,
        "source": source,
        "link": link,
        "original": original,
        "thumbnail": thumbnail,
        "originalWidth": width,
        "originalHeight": height,
        "position": position,
    }


def _search_serpapi(
    query: str,
) -> list[dict]:
    if not settings.serpapi_key:
        raise RuntimeError(
            "SERPAPI_KEY is not configured."
        )

    params = {
        "engine": "google_images",
        "q": query,
        "api_key": settings.serpapi_key,
        "google_domain": "google.com",
        "hl": "en",
        "gl": "us",
        "device": "desktop",
        "safe": "active",
        "ijn": "0",
    }

    url = (
        "https://serpapi.com/search?"
        + urlencode(params)
    )

    request = Request(
        url,
        headers={
            "Accept": "application/json",
            "User-Agent": (
                "ConfigurAuto/1.0 "
                "(vehicle media resolver)"
            ),
        },
    )

    try:
        with urlopen(
            request,
            timeout=(
                settings.media_search_timeout_seconds
            ),
        ) as response:
            payload = json.loads(
                response.read().decode(
                    "utf-8"
                )
            )

    except HTTPError as exc:
        raise RuntimeError(
            f"SerpApi returned HTTP {exc.code}."
        ) from exc

    except URLError as exc:
        raise RuntimeError(
            f"Unable to reach SerpApi: {exc.reason}."
        ) from exc

    except TimeoutError as exc:
        raise RuntimeError(
            "SerpApi request timed out."
        ) from exc

    if payload.get("error"):
        raise RuntimeError(
            str(
                payload["error"]
            )
        )

    return payload.get(
        "images_results",
        [],
    )


def resolve_vehicle_media(
    make: str,
    model: str,
    year: int,
) -> dict:
    query = build_vehicle_search_query(
        make=make,
        model=model,
        year=year,
    )

    candidates = _search_serpapi(
        query
    )

    ranked: list[dict] = []

    for candidate in candidates:
        score, details = _score_candidate(
            candidate,
            make=make,
            model=model,
            year=year,
        )

        reasons = details[
            "reasons"
        ]

        # Known conflicting variant in the ACTUAL IMAGE URL
        # is a hard rejection.
        if any(
            reason.startswith(
                "image-url-variant-conflict:"
            )
            for reason in reasons
        ):
            continue

        # A title explicitly identifying a conflicting
        # variant is also rejected.
        if any(
            reason.startswith(
                "title-variant-conflict:"
            )
            for reason in reasons
        ):
            continue

        if score < 45:
            continue

        ranked.append(
            {
                "candidate": candidate,
                "details": details,
            }
        )

    ranked.sort(
        key=lambda item: item[
            "details"
        ]["score"],
        reverse=True,
    )

    if not ranked:
        raise RuntimeError(
            f"No sufficiently matching image found for "
            f"{year} {make} {model}."
        )

    best = ranked[0]

    candidate = best[
        "candidate"
    ]

    details = best[
        "details"
    ]

    display_url = (
        candidate.get(
            "original"
        )
        or candidate.get(
            "thumbnail"
        )
    )

    if not display_url:
        raise RuntimeError(
            "Selected image has no usable URL."
        )

    now = datetime.now(
        timezone.utc
    )

    return {
        "thumbnail": display_url,
        "original": candidate.get(
            "original"
        ),
        "serpapiThumbnail": candidate.get(
            "thumbnail"
        ),
        "source": candidate.get(
            "source"
        ),
        "sourceUrl": candidate.get(
            "link"
        ),
        "title": candidate.get(
            "title"
        ),
        "licenseDetailsUrl": candidate.get(
            "license_details_url"
        ),
        "originalWidth": candidate.get(
            "original_width"
        ),
        "originalHeight": candidate.get(
            "original_height"
        ),
        "query": query,
        "confidence": min(
            1.0,
            max(
                0.0,
                details["score"]
                / 100.0,
            ),
        ),
        "score": details[
            "score"
        ],
        "matchReasons": details[
            "reasons"
        ],
        "resolvedAt": now.isoformat(),
    }


def is_media_cache_fresh(
    media: dict | None,
) -> bool:
    if not media:
        return False

    resolved_at = media.get(
        "resolvedAt"
    )

    if not resolved_at:
        return False

    try:
        timestamp = datetime.fromisoformat(
            resolved_at.replace(
                "Z",
                "+00:00",
            )
        )

    except ValueError:
        return False

    if timestamp.tzinfo is None:
        timestamp = timestamp.replace(
            tzinfo=timezone.utc
        )

    expires_at = timestamp + timedelta(
        days=max(
            1,
            settings.media_cache_days,
        )
    )

    return (
        datetime.now(
            timezone.utc
        )
        < expires_at
    )