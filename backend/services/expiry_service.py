"""Marks overdue active reports as expired and tells their owners."""
import logging
from datetime import datetime, timezone

from services import firestore_service as fs

log = logging.getLogger(__name__)


def expire_items(now=None):
    now = now or datetime.now(timezone.utc)
    count = 0
    for item in fs.list_active_items():
        expires = item.get("expiresAt")
        if expires and expires < now:
            fs.set_item_status(item["id"], "expired")
            fs.add_notification(item["ownerId"], "expired", "Report expired",
                                f"Your {item.get('type')} report \"{item.get('name')}\" has expired and is no longer shown in search.", item["id"])
            count += 1
    if count:
        log.info("Expired %d report(s).", count)
    return count
