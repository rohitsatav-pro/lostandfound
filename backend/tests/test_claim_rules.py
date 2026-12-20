from services.claim_rules import can_transition, clean_text, is_open, validate_claim_text


def test_open_statuses():
    assert is_open("pending") and is_open("under_review")
    assert not is_open("approved") and not is_open("rejected") and not is_open("returned")


def test_admin_can_approve_or_reject_pending():
    assert can_transition("pending", "approved")
    assert can_transition("pending", "rejected")
    assert can_transition("under_review", "approved")


def test_item_cannot_be_returned_before_approval():
    assert not can_transition("pending", "returned")
    assert not can_transition("rejected", "returned")
    assert can_transition("approved", "returned")


def test_final_states_are_final():
    assert not can_transition("rejected", "approved")
    assert not can_transition("returned", "approved")


def test_claim_text_validation():
    assert validate_claim_text("", "It is my wallet, I can describe it", True) == "Answer the verification question."
    assert validate_claim_text("blue", "short", True) is not None
    assert validate_claim_text("blue", "It is my wallet, I can describe it", True) is None
    assert validate_claim_text("", "It is my wallet, I can describe it", False) is None


def test_clean_text_trims_and_limits():
    assert clean_text("  hello  ", 3) == "hel"
    assert clean_text(None, 5) == ""
