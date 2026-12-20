import { useEffect, useRef, useState } from "react";
import { Mic, Square, RotateCcw, Check, Trash2 } from "lucide-react";
import "../styles/voice.css";

// Browser speech recognition. Chrome and Edge expose it as webkitSpeechRecognition.
const SpeechRecognition = typeof window !== "undefined" && (window.SpeechRecognition || window.webkitSpeechRecognition);

const LANGUAGES = [
  { code: "en-IN", label: "English (India)" },
  { code: "en-US", label: "English (US)" },
  { code: "en-GB", label: "English (UK)" },
  { code: "hi-IN", label: "Hindi" },
  { code: "mr-IN", label: "Marathi" },
];

const ERRORS = {
  "not-allowed": "Microphone access was blocked. Click the lock icon in the address bar, allow the microphone for this site, then try again.",
  "service-not-allowed": "Microphone access was blocked. Click the lock icon in the address bar, allow the microphone for this site, then try again.",
  "audio-capture": "No microphone was found. Plug one in or check your system sound settings.",
  "no-speech": "We didn't hear anything. Try again and speak close to the microphone.",
  network: "Speech recognition needs an internet connection, because the browser sends audio to its speech service.",
  "language-not-supported": "This language is not supported by your browser's speech service.",
};

// Props: onInsert(text) is called when the student clicks "Use text". The parent appends it to the description.
export default function VoiceInput({ onInsert }) {
  const [lang, setLang] = useState("en-IN");
  const [listening, setListening] = useState(false);
  const [text, setText] = useState("");
  const [interim, setInterim] = useState("");
  const [error, setError] = useState("");
  const recRef = useRef(null);

  useEffect(() => () => recRef.current?.abort(), []);

  if (!SpeechRecognition) {
    return (
      <div className="voice-box voice-unsupported">
        <strong>Voice input isn't available in this browser.</strong> Speech recognition works in Chrome and Edge. You can still type the description above.
      </div>
    );
  }

  const start = () => {
    setError(""); setInterim("");
    const rec = new SpeechRecognition();
    rec.lang = lang;
    rec.continuous = true;
    rec.interimResults = true;

    rec.onstart = () => setListening(true);
    rec.onresult = (event) => {
      let finalChunk = "";
      let live = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const piece = event.results[i][0].transcript;
        if (event.results[i].isFinal) finalChunk += piece; else live += piece;
      }
      if (finalChunk) setText((prev) => (prev ? prev.trimEnd() + " " : "") + finalChunk.trim());
      setInterim(live);
    };
    rec.onerror = (e) => {
      if (e.error === "aborted") return;
      setError(ERRORS[e.error] || `Speech recognition stopped (${e.error}). You can type instead.`);
    };
    rec.onend = () => { setListening(false); setInterim(""); };

    recRef.current = rec;
    try { rec.start(); } catch { setError("Could not start recording. Wait a moment and try again."); }
  };

  const stop = () => recRef.current?.stop();

  const clear = () => { recRef.current?.abort(); setText(""); setInterim(""); setError(""); setListening(false); };

  const useText = () => {
    recRef.current?.stop();
    if (text.trim()) onInsert(text.trim());
    setText(""); setInterim("");
  };

  return (
    <div className="voice-box">
      <div className="voice-top">
        {!listening ? (
          <button type="button" className="btn btn-outline" onClick={start}>
            {text ? <RotateCcw size={16} /> : <Mic size={16} />} {text ? "Start again" : "Speak your description"}
          </button>
        ) : (
          <button type="button" className="btn btn-recording" onClick={stop}>
            <Square size={14} /> Stop recording
          </button>
        )}
        <label className="voice-lang">
          <span className="sr-only">Speech language</span>
          <select value={lang} onChange={(e) => setLang(e.target.value)} disabled={listening} aria-label="Speech language">
            {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
          </select>
        </label>
        <span className="voice-status" role="status" aria-live="polite">
          {listening ? <><span className="rec-dot" /> Listening…</> : text ? "Recording stopped" : "Ready"}
        </span>
      </div>

      {error && <div className="alert alert-error" role="alert">{error}</div>}

      {(text || interim || listening) && (
        <div className="voice-transcript">
          <label htmlFor="voice-text" className="small muted">Recognized text (you can edit it)</label>
          <textarea id="voice-text" rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="Your words appear here…" />
          {interim && <p className="voice-interim">{interim}</p>}
          <div className="row">
            <button type="button" className="btn btn-primary small-btn" onClick={useText} disabled={!text.trim()}><Check size={14} /> Use text</button>
            <button type="button" className="btn btn-ghost small-btn" onClick={clear}><Trash2 size={14} /> Clear</button>
          </div>
        </div>
      )}

      <p className="muted small">Speech recognition is provided by your browser and needs an internet connection. Typing always works.</p>
    </div>
  );
}
