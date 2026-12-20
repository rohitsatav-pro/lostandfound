from flask import Blueprint, g, jsonify

from firebase_admin_setup import require_roles
from services import firestore_service as fs

security_bp = Blueprint("security", __name__)


@security_bp.get("/security/overview")
@require_roles("admin", "security")
def overview():
    items = fs.list_all_items()
    received = [{
        "id": i["id"], "name": i.get("name"), "category": i.get("category"), "location": i.get("location"),
        "thumb": i.get("thumb"), "status": i.get("status"), "deskReceived": bool(i.get("deskReceived")),
        "eventDate": i.get("eventDate"),
    } for i in items if i.get("type") == "found" and i.get("securityDesk") and i.get("status") in ("active", "handover_pending")]

    claims = fs.list_all_claims()
    slim = lambda c: {k: c.get(k) for k in ("id", "itemId", "itemName", "claimantName", "claimantEmail", "status", "updatedAt")}  # noqa: E731
    return jsonify(
        received=received,
        pending=[slim(c) for c in claims if c["status"] == "approved"],
        completed=[slim(c) for c in claims if c["status"] == "returned"][:20],
    )


@security_bp.post("/security/items/<item_id>/received")
@require_roles("admin", "security")
def confirm_received(item_id):
    item = fs.get_item(item_id)
    if not item or item.get("type") != "found" or not item.get("securityDesk"):
        return jsonify(error="This is not a found report handed to the security desk."), 404
    fs.mark_desk_received(item_id, g.user["uid"])
    fs.add_notification(item["ownerId"], "desk_received", "Item received at the security desk",
                        f"The security desk confirmed it received \"{item.get('name')}\". Thank you!", item_id)
    fs.log_admin_action(g.user["uid"], "desk_received", None, item_id)
    return jsonify(ok=True)
