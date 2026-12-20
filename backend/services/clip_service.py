"""Loads pretrained CLIP once and produces normalised embeddings.

torch/transformers are imported lazily so the Flask app still starts if they are not installed yet.
The first call downloads the model (about 600 MB) into the Hugging Face cache.
"""
import logging
import threading

from config import Config

log = logging.getLogger(__name__)
_lock = threading.Lock()
_state = {"model": None, "processor": None}


class AIUnavailable(Exception):
    pass


def _load():
    if _state["model"] is not None:
        return
    with _lock:
        if _state["model"] is not None:
            return
        try:
            from transformers import CLIPModel, CLIPProcessor  # noqa: WPS433
        except ImportError as exc:
            raise AIUnavailable(
                "AI libraries are not installed. Run: python -m pip install torch transformers"
            ) from exc
        log.info("Loading CLIP model %s (first run downloads it)...", Config.CLIP_MODEL)
        _state["processor"] = CLIPProcessor.from_pretrained(Config.CLIP_MODEL)
        _state["model"] = CLIPModel.from_pretrained(Config.CLIP_MODEL).eval()
        log.info("CLIP ready.")


def _normalise(tensor):
    import torch
    if not torch.is_tensor(tensor):  # some versions wrap the result
        tensor = getattr(tensor, "image_embeds", None) if tensor is None else tensor
    tensor = tensor / tensor.norm(dim=-1, keepdim=True)
    return tensor.cpu().numpy()


def embed_images(images):
    """list[PIL.Image] -> ndarray (n, 512), each row has length 1."""
    import torch
    _load()
    inputs = _state["processor"](images=images, return_tensors="pt")
    with torch.no_grad():
        return _normalise(_state["model"].get_image_features(**inputs))


def embed_texts(texts):
    """list[str] -> ndarray (n, 512), each row has length 1. Long text is truncated to CLIP's 77 tokens."""
    import torch
    _load()
    inputs = _state["processor"](text=texts, return_tensors="pt", padding=True, truncation=True, max_length=77)
    with torch.no_grad():
        return _normalise(_state["model"].get_text_features(**inputs))
