from datetime import datetime, timezone

from services.analytics_service import build_analytics

NOW = datetime(2026, 12, 20, tzinfo=timezone.utc)


def item(type_, status, category, location, month, day=5):
    return {"type": type_, "status": status, "category": category, "location": location,
            "createdAt": datetime(2026, month, day, tzinfo=timezone.utc)}


def test_totals_hotspots_and_recovery():
    items = [
        item("lost", "active", "Wallet", "Library", 12),
        item("lost", "recovered", "Wallet", "Library", 11),
        item("found", "active", "Keys", "Canteen", 12),
        item("found", "expired", "Keys", "Library", 10),
        item("lost", "removed", "Bag", "Hostel", 12),  # removed items are ignored
    ]
    claims = [{"status": "pending"}, {"status": "approved"}, {"status": "under_review"}]
    out = build_analytics(items, claims, 7, NOW)

    assert out["totals"] == {"users": 7, "lost": 2, "found": 2, "active": 2, "pendingClaims": 2, "recovered": 1, "expired": 1}
    assert out["byCategory"] == {"Wallet": 2, "Keys": 2}
    assert out["byLocation"]["Library"] == {"lost": 2, "found": 1}
    assert "Hostel" not in out["byLocation"]
    assert out["recovery"] == {"recovered": 1, "total": 4, "rate": 0.25}


def test_monthly_window_is_six_months_oldest_first():
    out = build_analytics([item("lost", "active", "Wallet", "Library", 12)], [], 0, NOW)
    months = [m["month"] for m in out["monthly"]]
    assert months == ["2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12"]
    assert out["monthly"][-1]["lost"] == 1


def test_empty_data():
    out = build_analytics([], [], 0, NOW)
    assert out["recovery"]["rate"] == 0 and out["totals"]["lost"] == 0
