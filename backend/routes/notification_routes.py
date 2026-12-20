from flask import Blueprint, g, jsonify

from firebase_admin_setup import require_auth
from services import firestore_service as fs

notification_bp = Blueprint("notifications", __name__)


@notification_bp.get("/notifications")
@require_auth
def list_notifications():
    rows = fs.list_notifications(g.user["uid"])
    return jsonify(notifications=rows, unread=sum(1 for r in rows if not r.get("read")))


@notification_bp.post("/notifications/<notification_id>/read")
@require_auth
def read_one(notification_id):
    if not fs.mark_notification_read(notification_id, g.user["uid"]):
        return jsonify(error="Notification not found."), 404
    return jsonify(ok=True)


@notification_bp.post("/notifications/read-all")
@require_auth
def read_all():
    fs.mark_all_read(g.user["uid"])
    return jsonify(ok=True)
