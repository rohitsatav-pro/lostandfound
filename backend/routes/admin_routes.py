import logging

from flask import Blueprint, g, jsonify, request

from firebase_admin_setup import require_roles
from services import claim_rules as rules, firestore_service as fs

log = logging.getLogger(__name__)
admin_bp = Blueprint("admin", __name__)


@admin_bp.get("/admin/claims")
@require_roles("admin")
def list_claims():
    status = request.args.get("status")
    out, cache = [], {}
    for c in fs.list_all_claims():
        if status and c["status"] != status:
            continue
        item = cache.setdefault(c["itemId"], fs.get_item(c["itemId"]))
        out.append({
            **c,
            "item": fs.item_summary(item) if item else None,
            "verificationQuestion": item.get("verificationQuestion") if item else None,
            "finderName": item.get("ownerName") if item else None,
            "finderAnswer": fs.get_private_answer(c["itemId"]) if item else None,  # admin-only
        })
    return jsonify(claims=out)


def _load(claim_id, target):
    claim = fs.get_claim(claim_id)
    if not claim:
        return None, (jsonify(error="Claim not found."), 404)
    if not rules.can_transition(claim["status"], target):
        return None, (jsonify(error=f"A {claim['status'].replace('_', ' ')} claim cannot become {target.replace('_', ' ')}."), 409)
    return claim, None


def _note():
    return rules.clean_text((request.get_json(silent=True) or {}).get("note"), 300)


@admin_bp.post("/admin/claims/<claim_id>/review")
@require_roles("admin")
def mark_under_review(claim_id):
    claim, err = _load(claim_id, "under_review")
    if err:
        return err
    fs.update_claim(claim_id, status="under_review", reviewedBy=g.user["uid"])
    fs.log_admin_action(g.user["uid"], "claim_under_review", claim_id, claim["itemId"])
    return jsonify(status="under_review")


@admin_bp.post("/admin/claims/<claim_id>/approve")
@require_roles("admin")
def approve(claim_id):
    claim, err = _load(claim_id, "approved")
    if err:
        return err
    item = fs.get_item(claim["itemId"])
    if not item or item.get("status") != "active":
        return jsonify(error="This item is no longer available."), 409

    fs.update_claim(claim_id, status="approved", adminNote=_note(), reviewedBy=g.user["uid"])
    fs.set_item_status(claim["itemId"], "handover_pending")  # leaves public search

    # Any other open claims on the same item are closed.
    for other in fs.list_claims("itemId", claim["itemId"]):
        if other["id"] != claim_id and rules.is_open(other["status"]):
            fs.update_claim(other["id"], status="rejected", adminNote="Another claim for this item was approved.", reviewedBy=g.user["uid"])
            fs.add_notification(other["claimantId"], "claim_rejected", "Claim not approved",
                                f"Your claim for \"{claim['itemName']}\" was closed because another claim was approved.", claim["itemId"])

    fs.add_notification(claim["claimantId"], "claim_approved", "Claim approved, handover approved",
                        f"Your claim for \"{claim['itemName']}\" was approved. Collect it from the security desk and carry your student ID.", claim["itemId"])
    fs.add_notification(claim["ownerId"], "handover_approved", "Handover approved",
                        f"A claim on your found item \"{claim['itemName']}\" was verified. Hand it over via the security desk.", claim["itemId"])
    fs.log_admin_action(g.user["uid"], "claim_approved", claim_id, claim["itemId"])
    return jsonify(status="approved")


@admin_bp.post("/admin/claims/<claim_id>/reject")
@require_roles("admin")
def reject(claim_id):
    claim, err = _load(claim_id, "rejected")
    if err:
        return err
    note = _note()
    fs.update_claim(claim_id, status="rejected", adminNote=note, reviewedBy=g.user["uid"])
    fs.add_notification(claim["claimantId"], "claim_rejected", "Claim not approved",
                        f"Your claim for \"{claim['itemName']}\" was not approved." + (f" Reason: {note}" if note else ""), claim["itemId"])
    fs.log_admin_action(g.user["uid"], "claim_rejected", claim_id, claim["itemId"])
    return jsonify(status="rejected")


@admin_bp.post("/admin/claims/<claim_id>/return")
@require_roles("admin", "security")
def mark_returned(claim_id):
    """Final step: the item was physically handed over. Admins, and the security desk after admin approval."""
    claim, err = _load(claim_id, "returned")
    if err:
        return err
    fs.update_claim(claim_id, status="returned", reviewedBy=g.user["uid"])
    fs.set_item_status(claim["itemId"], "recovered")
    fs.add_notification(claim["claimantId"], "returned", "Item returned", f"\"{claim['itemName']}\" was handed over. Glad it's back!", claim["itemId"])
    fs.log_admin_action(g.user["uid"], "item_returned", claim_id, claim["itemId"])
    return jsonify(status="returned")


# ---------------- Phase 8: item, user and expiry management ----------------
from datetime import datetime, timedelta, timezone  # noqa: E402

from firebase_admin import auth as fb_auth  # noqa: E402

from services.expiry_service import expire_items  # noqa: E402

ITEM_STATUSES = ("active", "expired", "removed", "recovered")


def _iso(value):
    return value.isoformat() if hasattr(value, "isoformat") else None


@admin_bp.get("/admin/items")
@require_roles("admin")
def admin_items():
    rows = []
    for i in fs.list_all_items():
        rows.append({
            "id": i["id"], "name": i.get("name"), "type": i.get("type"), "category": i.get("category"),
            "location": i.get("location"), "status": i.get("status"), "ownerName": i.get("ownerName"),
            "eventDate": i.get("eventDate"), "createdAt": _iso(i.get("createdAt")), "expiresAt": _iso(i.get("expiresAt")),
        })
    rows.sort(key=lambda r: r["createdAt"] or "", reverse=True)
    return jsonify(items=rows[:500])


@admin_bp.post("/admin/items/<item_id>/status")
@require_roles("admin")
def admin_item_status(item_id):
    status = (request.get_json(silent=True) or {}).get("status")
    if status not in ITEM_STATUSES:
        return jsonify(error=f"Status must be one of: {', '.join(ITEM_STATUSES)}."), 400
    item = fs.get_item(item_id)
    if not item:
        return jsonify(error="Report not found."), 404
    fields = {"status": status}
    if status == "active":  # restoring: give it a fresh expiry window
        fields["expiresAt"] = datetime.now(timezone.utc) + timedelta(days=fs.get_expiry_days())
    fs.set_item_fields(item_id, **fields)
    if status == "removed":
        fs.add_notification(item["ownerId"], "removed", "Report removed",
                            f"Your report \"{item.get('name')}\" was removed by an administrator.", item_id)
    fs.log_admin_action(g.user["uid"], f"item_{status}", None, item_id)
    return jsonify(status=status)


@admin_bp.get("/admin/users")
@require_roles("admin")
def admin_users():
    rows = []
    for u in fb_auth.list_users().iterate_all():
        rows.append({
            "uid": u.uid, "email": u.email, "name": u.display_name,
            "role": (u.custom_claims or {}).get("role", "student"),
            "verified": u.email_verified, "disabled": u.disabled,
            "createdAt": u.user_metadata.creation_timestamp,
        })
        if len(rows) >= 500:
            break
    return jsonify(users=rows)


@admin_bp.post("/admin/users/<uid>/disabled")
@require_roles("admin")
def admin_user_disabled(uid):
    if uid == g.user["uid"]:
        return jsonify(error="You cannot disable your own account."), 400
    disabled = bool((request.get_json(silent=True) or {}).get("disabled"))
    fb_auth.update_user(uid, disabled=disabled)
    fs.log_admin_action(g.user["uid"], "user_disabled" if disabled else "user_enabled", None, None)
    return jsonify(disabled=disabled)


@admin_bp.post("/admin/expire-now")
@require_roles("admin")
def admin_expire_now():
    return jsonify(expired=expire_items())
