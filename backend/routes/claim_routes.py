import logging

from flask import Blueprint, g, jsonify, request

from firebase_admin_setup import require_auth
from services import claim_rules as rules, firestore_service as fs

log = logging.getLogger(__name__)
claim_bp = Blueprint("claims", __name__)


@claim_bp.post("/claims")
@require_auth
def submit_claim():
    uid = g.user["uid"]
    if not g.user.get("email_verified"):
        return jsonify(error="Verify your email before submitting a claim."), 403

    body = request.get_json(silent=True) or {}
    item_id = body.get("itemId")
    if not isinstance(item_id, str) or not item_id:
        return jsonify(error="itemId is required."), 400

    item = fs.get_item(item_id)
    if not item:
        return jsonify(error="Report not found."), 404
    if item.get("type") != "found" or item.get("status") != "active":
        return jsonify(error="Only active found reports can be claimed."), 409
    if item.get("ownerId") == uid:
        return jsonify(error="You cannot claim your own found report."), 400

    answer = rules.clean_text(body.get("answer"), 300)
    message = rules.clean_text(body.get("message"), 500)
    problem = rules.validate_claim_text(answer, message, bool(item.get("verificationQuestion")))
    if problem:
        return jsonify(error=problem), 400

    # Duplicate prevention: one open claim per student per item.
    if any(rules.is_open(c["status"]) for c in fs.list_claims("claimantId", uid) if c["itemId"] == item_id):
        return jsonify(error="You already have an open claim for this item."), 409

    claim_id = fs.create_claim({
        "itemId": item_id, "itemName": item.get("name"),
        "claimantId": uid, "claimantName": g.user.get("name") or g.user.get("email"),
        "claimantEmail": g.user.get("email"), "ownerId": item.get("ownerId"),
        "answer": answer, "message": message, "status": "pending", "adminNote": "",
    })
    fs.add_notification(uid, "claim_submitted", "Claim submitted",
                        f"Your claim for \"{item.get('name')}\" was submitted. An admin will review it.", item_id)
    fs.add_notification(item["ownerId"], "claim_received", "Someone claimed your found item",
                        f"A claim was submitted for \"{item.get('name')}\". An admin will verify it.", item_id)
    return jsonify(id=claim_id, status="pending"), 201


@claim_bp.get("/claims/user/<uid>")
@require_auth
def claims_for_user(uid):
    if uid != g.user["uid"] and g.user.get("role") != "admin":
        return jsonify(error="You can only view your own claims."), 403
    out, cache = [], {}
    for c in fs.list_claims("claimantId", uid):
        item = cache.setdefault(c["itemId"], fs.get_item(c["itemId"]))
        out.append({**c, "item": fs.item_summary(item) if item else None})
    return jsonify(claims=out)
