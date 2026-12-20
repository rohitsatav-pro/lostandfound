import { useEffect, useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { MAX_IMAGES, MAX_IMAGE_MB } from "../constants.js";

const ALLOWED = ["image/jpeg", "image/png", "image/webp"];
const ALLOWED_EXT = /\.(jpe?g|png|webp)$/i;

// Checks the real file signature (magic bytes), not just the name or browser-reported type.
async function detectFormat(file) {
  const b = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  const tag = String.fromCharCode(...b.slice(0, 4)) + String.fromCharCode(...b.slice(8, 12));
  if (tag === "RIFFWEBP") return "image/webp";
  return null;
}

export default function ImageUpload({ files, onChange, progress, disabled }) {
  const [error, setError] = useState("");
  const [previews, setPreviews] = useState([]);
  const input = useRef(null);

  useEffect(() => {
    const urls = files.map((f) => URL.createObjectURL(f));
    setPreviews(urls);
    return () => urls.forEach(URL.revokeObjectURL);
  }, [files]);

  const addFiles = async (list) => {
    setError("");
    const accepted = [];
    for (const file of Array.from(list)) {
      if (files.length + accepted.length >= MAX_IMAGES) { setError(`You can add up to ${MAX_IMAGES} photos.`); break; }
      if (!ALLOWED_EXT.test(file.name) || !ALLOWED.includes(file.type)) { setError(`"${file.name}" is not a JPG, PNG or WEBP image.`); continue; }
      if (file.size > MAX_IMAGE_MB * 1024 * 1024) { setError(`"${file.name}" is larger than ${MAX_IMAGE_MB} MB.`); continue; }
      const real = await detectFormat(file);
      if (real !== file.type) { setError(`"${file.name}" does not look like a real ${file.type.split("/")[1].toUpperCase()} image.`); continue; }
      accepted.push(file);
    }
    if (accepted.length) onChange([...files, ...accepted]);
    if (input.current) input.current.value = "";
  };

  return (
    <div className="field">
      <label>Photos <span className="muted">(first photo is the main one; up to {MAX_IMAGES})</span></label>
      <div className="upload-grid">
        {previews.map((src, i) => (
          <div className="thumb" key={src}>
            <img src={src} alt={`Selected photo ${i + 1}`} />
            <button type="button" aria-label="Remove photo" onClick={() => onChange(files.filter((_, j) => j !== i))} disabled={disabled}><X size={14} /></button>
          </div>
        ))}
        {files.length < MAX_IMAGES && (
          <button type="button" className="thumb add" onClick={() => input.current?.click()} disabled={disabled}>
            <ImagePlus /> <span>Add photo</span>
          </button>
        )}
      </div>
      <input ref={input} type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => addFiles(e.target.files)} />
      {progress > 0 && progress < 100 && (
        <div className="progress" role="progressbar" aria-valuenow={progress}><div style={{ width: `${progress}%` }} /></div>
      )}
      {error && <div className="alert alert-error" role="alert">{error}</div>}
      <p className="muted small">Before uploading, make sure ID numbers, card numbers and faces are not readable. Automatic blurring is not part of this app.</p>
    </div>
  );
}
