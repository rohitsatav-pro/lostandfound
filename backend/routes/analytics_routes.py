from datetime import datetime, timezone

from flask import Blueprint, jsonify

from firebase_admin_setup import require_roles
from services import firestore_service as fs
from services.analytics_service import build_analytics

analytics_bp = Blueprint("analytics", __name__)


@analytics_bp.get("/admin/analytics")
@require_roles("admin")
def analytics():
    data = build_analytics(fs.list_all_items(), fs.list_all_claims(), fs.count_collection("users"), datetime.now(timezone.utc))
    return jsonify(data)
