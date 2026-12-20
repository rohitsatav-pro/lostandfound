"""Server-side Firestore access through the Firebase Admin SDK (bypasses security rules, so callers must authorise)."""
from firebase_admin import firestore

from firebase_admin_setup import init_firebase


def _db():
    init_firebase()
    return firestore.client()


def get_item(item_id):
    snap = _db().collection("items").document(item_id).get()
    return {**snap.to_dict(), "id": snap.id} if snap.exists else None


def list_active_found():
    query = _db().collection("items").where("type", "==", "found").where("status", "==", "active")
    return [{**d.to_dict(), "id": d.id} for d in query.stream()]


def get_photo_data_urls(item_id):
    docs = _db().collection("items").document(item_id).collection("photos").order_by("order").stream()
    return [d.to_dict().get("data") for d in docs]


def item_summary(item):
    return {k: item.get(k) for k in ("id", "name", "category", "location", "eventDate", "thumb", "type", "status")}


def save_matches(lost_id, owner_id, matches, meta):
    _db().collection("matches").document(lost_id).set({
        "lostItemId": lost_id,
        "ownerId": owner_id,
        "matches": matches,
        "meta": meta,
        "createdAt": firestore.SERVER_TIMESTAMP,
    })


def get_saved_matches(lost_id):
    snap = _db().collection("matches").document(lost_id).get()
    if not snap.exists:
        return None
    data = snap.to_dict()
    created = data.get("createdAt")
    data["createdAt"] = created.isoformat() if created else None
    return data


def add_notification(uid, kind, title, message, item_id):
    _db().collection("notifications").add({
        "userId": uid, "type": kind, "title": title, "message": message,
        "itemId": item_id, "read": False, "createdAt": firestore.SERVER_TIMESTAMP,
    })


# ---------------- Phase 7: claims, notifications, admin log ----------------
def _plain(data):
    """Firestore timestamps -> ISO strings so the data can be returned as JSON."""
    return {k: (v.isoformat() if hasattr(v, "isoformat") else v) for k, v in data.items()}


def _newest_first(rows):
    return sorted(rows, key=lambda r: r.get("createdAt") or "", reverse=True)


def get_claim(claim_id):
    snap = _db().collection("claims").document(claim_id).get()
    return _plain({**snap.to_dict(), "id": snap.id}) if snap.exists else None


def list_claims(field, value):
    docs = _db().collection("claims").where(field, "==", value).stream()
    return _newest_first([_plain({**d.to_dict(), "id": d.id}) for d in docs])


def list_all_claims():
    return _newest_first([_plain({**d.to_dict(), "id": d.id}) for d in _db().collection("claims").stream()])


def create_claim(data):
    ref = _db().collection("claims").document()
    ref.set({**data, "createdAt": firestore.SERVER_TIMESTAMP, "updatedAt": firestore.SERVER_TIMESTAMP})
    return ref.id


def update_claim(claim_id, **fields):
    _db().collection("claims").document(claim_id).update({**fields, "updatedAt": firestore.SERVER_TIMESTAMP})


def get_private_answer(item_id):
    snap = _db().collection("items").document(item_id).collection("private").document("verification").get()
    return snap.to_dict().get("answer") if snap.exists else None


def set_item_status(item_id, status):
    _db().collection("items").document(item_id).update({"status": status})


def list_notifications(uid, limit=50):
    docs = _db().collection("notifications").where("userId", "==", uid).stream()
    return _newest_first([_plain({**d.to_dict(), "id": d.id}) for d in docs])[:limit]


def mark_notification_read(notification_id, uid):
    ref = _db().collection("notifications").document(notification_id)
    snap = ref.get()
    if not snap.exists or snap.to_dict().get("userId") != uid:
        return False
    ref.update({"read": True})
    return True


def mark_all_read(uid):
    for d in _db().collection("notifications").where("userId", "==", uid).stream():
        if not d.to_dict().get("read"):
            d.reference.update({"read": True})


def log_admin_action(actor_uid, action, claim_id, item_id):
    _db().collection("adminActions").add({
        "actorId": actor_uid, "action": action, "claimId": claim_id, "itemId": item_id,
        "createdAt": firestore.SERVER_TIMESTAMP,
    })


# ---------------- Phase 8: admin, security desk, expiry ----------------
def list_all_items():
    """Raw item documents (datetimes preserved). Photos live in sub-collections and are not loaded."""
    return [{**d.to_dict(), "id": d.id} for d in _db().collection("items").stream()]


def list_active_items():
    return [{**d.to_dict(), "id": d.id} for d in _db().collection("items").where("status", "==", "active").stream()]


def set_item_fields(item_id, **fields):
    _db().collection("items").document(item_id).update(fields)


def count_collection(name):
    return sum(1 for _ in _db().collection(name).stream())


def get_expiry_days(default=30):
    snap = _db().collection("settings").document("app").get()
    days = snap.to_dict().get("expiryDays") if snap.exists else None
    return days if isinstance(days, int) and 1 <= days <= 365 else default


def mark_desk_received(item_id, uid):
    _db().collection("items").document(item_id).update({
        "deskReceived": True, "deskReceivedBy": uid, "deskReceivedAt": firestore.SERVER_TIMESTAMP,
    })
