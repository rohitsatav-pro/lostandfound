# How the AI matching works (for the presentation)

1. **Embeddings.** CLIP (`openai/clip-vit-base-patch32`, pretrained, not retrained) turns each photo and each text description into a list of 512 numbers. Similar things get similar numbers. The vectors are normalised to length 1.
2. **Cosine similarity.** The similarity of two vectors is their dot product (1 = same direction, 0 = unrelated).
3. **Image score.** Every lost photo is compared with every found photo; the best pair counts.
4. **Text score.** Name, color, brand, category, features and description are joined into one sentence, embedded with CLIP's text encoder and compared the same way.
5. **Combined score.** `0.70 x image + 0.30 x text` (weights are configurable, experimental, not validated). If a report has no photo, the text score alone is used.
6. **Small adjustments.** +0.03 for the same category, +0.02 for the same campus location. Found items dated more than 2 days before the loss are skipped. Nothing else is hard-filtered.
7. **Ranking.** Matches below the threshold (default 0.70) are dropped; the best 3 are saved to Firestore and shown.

The score is a *similarity*, not a probability that someone owns the item. Raw CLIP similarities are bunched together, so the threshold needs tuning on your own demo data (`MATCH_THRESHOLD` in `backend/.env`). Admin approval is always required before handover.
