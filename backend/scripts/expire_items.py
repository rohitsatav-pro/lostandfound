"""One-off expiry run. Use it with Windows Task Scheduler if the backend is not kept running:
    .\\venv\\Scripts\\python.exe scripts\\expire_items.py
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from firebase_admin_setup import init_firebase  # noqa: E402
from services.expiry_service import expire_items  # noqa: E402

if __name__ == "__main__":
    if not init_firebase():
        sys.exit("Firebase Admin not initialised. Check GOOGLE_APPLICATION_CREDENTIALS in backend/.env")
    print(f"Expired {expire_items()} report(s).")
