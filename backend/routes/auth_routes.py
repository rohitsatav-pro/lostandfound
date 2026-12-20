from flask import Blueprint, g, jsonify

from firebase_admin_setup import require_auth

auth_bp = Blueprint("auth", __name__)


@auth_bp.post("/auth/verify")
@require_auth
def verify():
    """Confirms the Firebase ID token is valid. Role comes from the verified token, never from the request body."""
    return jsonify(uid=g.user["uid"], email=g.user.get("email"), role=g.user.get("role", "student"))
