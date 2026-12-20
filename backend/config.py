import os
from dotenv import load_dotenv

load_dotenv()


class Config:
    FRONTEND_ORIGIN = os.getenv("FRONTEND_ORIGIN", "http://localhost:5173")
    CREDENTIALS_PATH = os.getenv("GOOGLE_APPLICATION_CREDENTIALS", "")
    MAX_CONTENT_LENGTH = 8 * 1024 * 1024

    # ---- AI matching: experimental, tunable parameters (not validated values) ----
    CLIP_MODEL = os.getenv("CLIP_MODEL", "openai/clip-vit-base-patch32")
    W_IMAGE = float(os.getenv("MATCH_W_IMAGE", "0.70"))
    W_TEXT = float(os.getenv("MATCH_W_TEXT", "0.30"))
    MATCH_THRESHOLD = float(os.getenv("MATCH_THRESHOLD", "0.70"))
    CATEGORY_BONUS = float(os.getenv("MATCH_CATEGORY_BONUS", "0.03"))
    LOCATION_BONUS = float(os.getenv("MATCH_LOCATION_BONUS", "0.02"))
    TOP_K = int(os.getenv("MATCH_TOP_K", "3"))
    DATE_SLACK_DAYS = int(os.getenv("MATCH_DATE_SLACK_DAYS", "2"))
