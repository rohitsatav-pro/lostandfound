"""Builds the admin analytics from real reports. Pure function, so it is unit-tested without Firebase."""
from collections import Counter, defaultdict

OPEN_CLAIM = ("pending", "under_review")


def _last_months(now, n=6):
    year, month, keys = now.year, now.month, []
    for _ in range(n):
        keys.append(f"{year:04d}-{month:02d}")
        month -= 1
        if month == 0:
            year, month = year - 1, 12
    return list(reversed(keys))


def build_analytics(items, claims, user_count, now):
    live = [i for i in items if i.get("status") != "removed"]
    by_category = Counter(i.get("category") or "Other" for i in live)

    by_location = defaultdict(lambda: {"lost": 0, "found": 0})
    for i in live:
        if i.get("type") in ("lost", "found"):
            by_location[i.get("location") or "Other"][i["type"]] += 1

    months = _last_months(now)
    monthly = {m: {"month": m, "lost": 0, "found": 0} for m in months}
    for i in live:
        created = i.get("createdAt")
        key = created.strftime("%Y-%m") if created else None
        if key in monthly and i.get("type") in ("lost", "found"):
            monthly[key][i["type"]] += 1

    recovered = sum(1 for i in live if i.get("status") == "recovered")
    return {
        "totals": {
            "users": user_count,
            "lost": sum(1 for i in live if i.get("type") == "lost"),
            "found": sum(1 for i in live if i.get("type") == "found"),
            "active": sum(1 for i in live if i.get("status") == "active"),
            "pendingClaims": sum(1 for c in claims if c.get("status") in OPEN_CLAIM),
            "recovered": recovered,
            "expired": sum(1 for i in live if i.get("status") == "expired"),
        },
        "byCategory": dict(by_category.most_common()),
        "byLocation": dict(sorted(by_location.items(), key=lambda kv: -(kv[1]["lost"] + kv[1]["found"]))),
        "monthly": [monthly[m] for m in months],
        "recovery": {"recovered": recovered, "total": len(live), "rate": round(recovered / len(live), 4) if live else 0},
    }
