"""Run from the backend folder: python -m pytest tests"""
import numpy as np

from services.scoring import best_image_sim, combine_scores, cosine, date_ok, rank_candidates


def test_cosine_identical_and_orthogonal():
    assert abs(cosine([1, 0], [1, 0]) - 1.0) < 1e-9
    assert abs(cosine([1, 0], [0, 1])) < 1e-9


def test_best_image_sim_uses_best_pair():
    lost = np.array([[1.0, 0.0]])
    found = np.array([[0.0, 1.0], [1.0, 0.0]])
    assert abs(best_image_sim(lost, found) - 1.0) < 1e-9


def test_best_image_sim_none_without_photos():
    assert best_image_sim(None, np.array([[1.0, 0.0]])) is None


def test_combine_weights():
    score, basis = combine_scores(0.9, 0.5, 0.7, 0.3)
    assert basis == "image+text" and abs(score - 0.78) < 1e-9


def test_combine_falls_back_to_text():
    assert combine_scores(None, 0.8, 0.7, 0.3) == (0.8, "text")


def test_ranking_threshold_and_top3():
    cands = [{"similarity": s} for s in (0.91, 0.55, 0.84, 0.78, 0.80)]
    top = rank_candidates(cands, threshold=0.70, top_k=3)
    assert [c["similarity"] for c in top] == [0.91, 0.84, 0.80]


def test_no_match_below_threshold():
    assert rank_candidates([{"similarity": 0.4}], 0.7, 3) == []


def test_date_window():
    assert date_ok("2026-12-10", "2026-12-12", 2)
    assert date_ok("2026-12-10", "2026-12-08", 2)
    assert not date_ok("2026-12-10", "2026-12-01", 2)
    assert date_ok("bad", "2026-12-01", 2)
