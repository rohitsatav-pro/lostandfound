"""Pure claim-workflow rules (unit-tested, no Firebase needed)."""

OPEN_STATUSES = ("pending", "under_review")

TRANSITIONS = {
    "pending": ("under_review", "approved", "rejected"),
    "under_review": ("approved", "rejected"),
    "approved": ("returned",),
    "rejected": (),
    "returned": (),
}


def is_open(status):
    return status in OPEN_STATUSES


def can_transition(current, target):
    return target in TRANSITIONS.get(current, ())


def clean_text(value, max_len):
    return value.strip()[:max_len] if isinstance(value, str) else ""


def validate_claim_text(answer, message, has_question):
    """Returns an error message, or None when the claim text is acceptable."""
    if has_question and not answer:
        return "Answer the verification question."
    if len(message) < 10:
        return "Explain why this item is yours (at least 10 characters)."
    return None
