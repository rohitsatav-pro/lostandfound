"""Firebase Admin SDK setup and ID-token verification.

The file is named firebase_admin_setup.py (not firebase_admin.py) so it does not
shadow the installed `firebase_admin` package.
"""
import logging
import os
from functools import wraps

import firebase_admin
from firebase_admin import auth, credentials
from flask import g, jsonify, request

from config import Config

log = logging.getLogger(__name__)
_ready = False


def init_firebase():
    """Initialise Firebase Admin once. Returns True if credentials were found."""
    global _ready
    if _ready:
        return True
    path = Config.CREDENTIALS_PATH
    if not path or not os.path.isfile(path):
        log.warning("Firebase Admin not initialised: GOOGLE_APPLICATION_CREDENTIALS missing or invalid.")
        return False
    firebase_admin.initialize_app(credentials.Certificate(path))
    _ready = True
    return True


def require_auth(fn):
    """Decorator: verifies the Firebase ID token sent as 'Authorization: Bearer <token>'."""
    @wraps(fn)
    def wrapper(*args, **kwargs):
        if not init_firebase():
            return jsonify(error="Server is not configured for authentication."), 503
        header = request.headers.get("Authorization", "")
        if not header.startswith("Bearer "):
            return jsonify(error="Missing bearer token."), 401
        try:
            g.user = auth.verify_id_token(header[7:])
        except Exception:
            return jsonify(error="Invalid or expired token."), 401
        return fn(*args, **kwargs)
    return wrapper


def require_roles(*roles):
    """Decorator: valid Firebase token AND a server-set 'role' custom claim in `roles`."""
    def decorator(fn):
        @wraps(fn)
        def checked(*args, **kwargs):
            if g.user.get("role") not in roles:
                return jsonify(error="You are not authorised to do this."), 403
            return fn(*args, **kwargs)
        return require_auth(checked)
    return decorator
