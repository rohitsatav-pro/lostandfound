"""CLIP-based matching of one lost item against active found items."""
import hashlib
import logging
from datetime import datetime, timezone

from config import Config
from services import clip_service, firestore_service as fs, image_service
from services.scoring import best_image_sim, combine_scores, cosine, date_ok, rank_candidates

log = logging.getLogger(__name__)
_cache = {}  # (item id, photo count, text hash) -> (image embeddings or None, text embedding)


def item_text(item):
    parts = [item.get("name"), item.get("color"), item.get("brand"), item.get("category"),
             item.get("features"), item.get("description")]
    return ". ".join(str(p).strip() for p in parts if p)


def _embeddings(item):
    text = item_text(item)
    key = (item["id"], item.get("imageCount", 0), hashlib.md5(text.encode()).hexdigest())
    if key in _cache:
        return _cache[key]

    images = []
    if item.get("imageCount", 0) > 0:
        for url in fs.get_photo_data_urls(item["id"]):
            try:
                images.append(image_service.decode_data_url(url))
            except ValueError as exc:
                log.warning("Skipping bad photo on %s: %s", item["id"], exc)
    img_embs = clip_service.embed_images(images) if images else None
    txt_emb = clip_service.embed_texts([text])[0]
    _cache[key] = (img_embs, txt_emb)
    return _cache[key]


def _expired(item):
    exp = item.get("expiresAt")
    return bool(exp) and exp < datetime.now(timezone.utc)


def run_matching(lost):
    lost_img, lost_txt = _embeddings(lost)
    candidates = []
    for found in fs.list_active_found():
        if found.get("ownerId") == lost.get("ownerId") or _expired(found):
            continue
        if not date_ok(lost.get("eventDate"), found.get("eventDate"), Config.DATE_SLACK_DAYS):
            continue
        f_img, f_txt = _embeddings(found)
        img_sim = best_image_sim(lost_img, f_img)
        txt_sim = cosine(lost_txt, f_txt)
        base, basis = combine_scores(img_sim, txt_sim, Config.W_IMAGE, Config.W_TEXT)
        same_cat = found.get("category") == lost.get("category")
        same_loc = found.get("location") == lost.get("location")
        score = min(1.0, base + (Config.CATEGORY_BONUS if same_cat else 0) + (Config.LOCATION_BONUS if same_loc else 0))
        candidates.append({
            "foundItemId": found["id"],
            "similarity": round(score, 4),
            "imageSimilarity": None if img_sim is None else round(img_sim, 4),
            "textSimilarity": round(txt_sim, 4),
            "basis": basis,
            "sameCategory": same_cat,
            "sameLocation": same_loc,
            "_item": found,
        })
    top = rank_candidates(candidates, Config.MATCH_THRESHOLD, Config.TOP_K)
    return top, len(candidates)
