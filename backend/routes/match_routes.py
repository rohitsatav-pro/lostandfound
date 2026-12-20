import logging

from flask import Blueprint, g, jsonify

from config import Config
from firebase_admin_setup import require_auth
from services import firestore_service as fs, matching_service
from services.clip_service import AIUnavailable

log = logging.getLogger(__name__)
match_bp = Blueprint("match", __name__)


def _authorise(lost_id):
    """Returns (item, error response). Only the report owner or an admin may use a lost report's matches."""
    lost = fs.get_item(lost_id)
    if not lost:
        return None, (jsonify(error="Report not found."), 404)
    if lost.get("type") != "lost":
        return None, (jsonify(error="Matching works on lost reports only."), 400)
    if lost.get("ownerId") != g.user["uid"] and g.user.get("role") != "admin":
        return None, (jsonify(error="You can only view matches for your own report."), 403)
    return lost, None


def _public(lost_id, matches, meta, ran=True):
    return {
        "lost_item_id": lost_id,
        "ran": ran,
        "matches": [{
            "found_item_id": m["foundItemId"],
            "similarity_score": m["similarity"],
            "image_similarity": m.get("imageSimilarity"),
            "text_similarity": m.get("textSimilarity"),
            "basis": m.get("basis"),
            "item": m.get("item"),
        } for m in matches],
        "meta": meta,
    }


@match_bp.post("/match/<lost_id>")
@require_auth
def run_match(lost_id):
    lost, err = _authorise(lost_id)
    if err:
        return err
    if lost.get("status") != "active":
        return jsonify(error="Only active reports can be matched."), 409
    try:
        top, considered = matching_service.run_matching(lost)
    except AIUnavailable as exc:
        return jsonify(error=str(exc)), 503
    except Exception:
        log.exception("Matching failed for %s", lost_id)
        return jsonify(error="Matching failed. Check the backend terminal for details."), 500

    stored = [{k: v for k, v in m.items() if k != "_item"} | {"item": fs.item_summary(m["_item"])} for m in top]
    meta = {
        "model": Config.CLIP_MODEL, "threshold": Config.MATCH_THRESHOLD, "considered": considered,
        "weights": {"image": Config.W_IMAGE, "text": Config.W_TEXT},
    }
    fs.save_matches(lost_id, lost["ownerId"], stored, meta)
    if stored:
        fs.add_notification(lost["ownerId"], "match", "Possible matches found",
                            f"We found {len(stored)} possible match(es) for \"{lost.get('name')}\".", lost_id)
    return jsonify(_public(lost_id, stored, meta))


@match_bp.get("/matches/<lost_id>")
@require_auth
def get_matches(lost_id):
    lost, err = _authorise(lost_id)
    if err:
        return err
    saved = fs.get_saved_matches(lost_id)
    if not saved:
        return jsonify(lost_item_id=lost_id, ran=False, matches=[], meta=None)
    out = _public(lost_id, saved["matches"], saved["meta"])
    out["generated_at"] = saved.get("createdAt")
    return jsonify(out)
