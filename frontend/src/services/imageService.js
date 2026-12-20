// Shrinks photos in the browser so they fit inside Firestore documents (1 MB limit each).
const MAX_PHOTO_CHARS = 600000; // data-URL length; the Firestore rule allows < 700000
const MAX_THUMB_CHARS = 55000;  // the Firestore rule allows <= 60000

async function toJpegDataUrl(bitmap, maxSide, startQuality, maxChars) {
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff"; // PNG/WEBP transparency becomes white
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

  for (let q = startQuality; q >= 0.3; q -= 0.1) {
    const url = canvas.toDataURL("image/jpeg", q);
    if (url.length <= maxChars) return url;
  }
  throw new Error("This photo is too detailed to store. Try a smaller or simpler photo.");
}

// Returns { photos: [dataUrl...], thumb: dataUrl }. The thumbnail comes from the first photo.
export async function prepareImages(files, onProgress) {
  const photos = [];
  let thumb = "";
  for (let i = 0; i < files.length; i++) {
    const bitmap = await createImageBitmap(files[i]);
    photos.push(await toJpegDataUrl(bitmap, 800, 0.7, MAX_PHOTO_CHARS));
    if (i === 0) thumb = await toJpegDataUrl(bitmap, 320, 0.6, MAX_THUMB_CHARS);
    bitmap.close?.();
    onProgress?.(Math.round(((i + 1) / files.length) * 100));
  }
  return { photos, thumb };
}
