"""Safe decoding of the JPEG data-URLs the frontend stores in Firestore."""
import base64
import io

from PIL import Image

PREFIX = "data:image/jpeg;base64,"
MAX_BYTES = 900_000


def decode_data_url(url):
    """Returns an RGB PIL image or raises ValueError for anything that is not a valid small JPEG."""
    if not isinstance(url, str) or not url.startswith(PREFIX):
        raise ValueError("Not a JPEG data URL.")
    try:
        raw = base64.b64decode(url[len(PREFIX):], validate=True)
    except Exception as exc:
        raise ValueError("Invalid base64 data.") from exc
    if len(raw) > MAX_BYTES:
        raise ValueError("Image too large.")
    try:
        Image.open(io.BytesIO(raw)).verify()  # checks the file is a real image
        return Image.open(io.BytesIO(raw)).convert("RGB")
    except Exception as exc:
        raise ValueError("Corrupt image.") from exc
