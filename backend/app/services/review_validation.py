import re

PROFANITY_PATTERNS = [
    r"\bspam\b",
    r"\bscam\b",
    r"\bfuck\b",
    r"\bshit\b",
    r"\basshole\b",
    r"\bbitch\b",
    r"\bdamn\b",
]

URL_PATTERN = re.compile(r"https?://|www\.", re.IGNORECASE)


def contains_profanity(text: str) -> bool:
    lowered = text.lower()
    return any(re.search(pattern, lowered) for pattern in PROFANITY_PATTERNS)


def contains_url(text: str) -> bool:
    return bool(URL_PATTERN.search(text))


def validate_review_content(author: str, summary: str) -> None:
    if contains_url(author) or contains_url(summary):
        raise ValueError("Links are not allowed in reviews.")
    if contains_profanity(author) or contains_profanity(summary):
        raise ValueError("Review contains disallowed language.")
