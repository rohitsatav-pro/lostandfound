"""Runs the expiry check in the background every hour while the backend is running."""
import logging
from datetime import datetime, timedelta, timezone

from firebase_admin_setup import init_firebase
from services.expiry_service import expire_items

log = logging.getLogger(__name__)


def _job():
    if not init_firebase():
        return
    try:
        expire_items()
    except Exception:
        log.exception("Scheduled expiry check failed.")


def start_scheduler():
    try:
        from apscheduler.schedulers.background import BackgroundScheduler
    except ImportError:
        log.warning("APScheduler is not installed, so automatic expiry is off. Run: python -m pip install -r requirements.txt")
        return None
    scheduler = BackgroundScheduler(daemon=True)
    scheduler.add_job(_job, "interval", minutes=60, next_run_time=datetime.now(timezone.utc) + timedelta(seconds=30))
    scheduler.start()
    log.info("Expiry scheduler started (hourly).")
    return scheduler
