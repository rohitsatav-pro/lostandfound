"""Pure scoring helpers (no AI libraries needed, so they are easy to unit-test)."""
from datetime import date, timedelta

import numpy as np


def cosine(a, b):
    a = np.asarray(a, dtype=float)
    b = np.asarray(b, dtype=float)
    denom = np.linalg.norm(a) * np.linalg.norm(b)
    return 0.0 if denom == 0 else float(np.dot(a, b) / denom)


def best_image_sim(lost_embs, found_embs):
    """Highest cosine similarity over every lost-photo / found-photo pair. None if either side has no photos."""
    if lost_embs is None or found_embs is None or len(lost_embs) == 0 or len(found_embs) == 0:
        return None
    return max(cosine(a, b) for a in lost_embs for b in found_embs)


def combine_scores(img_sim, txt_sim, w_img, w_txt):
    """Weighted blend. Falls back to whichever signal exists. Returns (score, basis)."""
    if img_sim is not None and txt_sim is not None:
        return (w_img * img_sim + w_txt * txt_sim) / (w_img + w_txt), "image+text"
    if img_sim is not None:
        return img_sim, "image"
    if txt_sim is not None:
        return txt_sim, "text"
    return None, "none"


def rank_candidates(cands, threshold, top_k):
    """Drops candidates under the threshold, sorts best-first, keeps top_k."""
    kept = [c for c in cands if c["similarity"] >= threshold]
    kept.sort(key=lambda c: c["similarity"], reverse=True)
    return kept[:top_k]


def date_ok(lost_date, found_date, slack_days):
    """A found item should not predate the loss by more than slack_days. Unparseable dates never block a match."""
    try:
        lost = date.fromisoformat(lost_date)
        found = date.fromisoformat(found_date)
    except (TypeError, ValueError):
        return True
    return found >= lost - timedelta(days=slack_days)
