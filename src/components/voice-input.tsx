"use client";

// Dictation with the browser's built-in speech recognition (Chrome, Edge, Safari on iOS/macOS).
// No audio leaves the app except through the browser's own recognition service.
import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";

type Rec = {
  lang: string; continuous: boolean; interimResults: boolean;
  start(): void; stop(): void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
};
const getRec = (): (new () => Rec) | null => {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
};

export const VOICE_LANGS = [
  ["ms-MY", "Bahasa Melayu"],
  ["en-GB", "English"],
] as const;

const LangCtx = createContext<{ lang: string; setLang: (l: string) => void; supported: boolean }>({ lang: "ms-MY", setLang: () => {}, supported: false });

const LANG_KEY = "realise-voice-lang";
const noop = () => () => {};
const subscribeLang = (cb: () => void) => { window.addEventListener("realise-voice-lang", cb); return () => window.removeEventListener("realise-voice-lang", cb); };
const readLang = () => { try { return localStorage.getItem(LANG_KEY) ?? "ms-MY"; } catch { return "ms-MY"; } };

export function VoiceProvider({ children }: { children: React.ReactNode }) {
  const supported = useSyncExternalStore(noop, () => !!getRec(), () => false);
  const lang = useSyncExternalStore(subscribeLang, readLang, () => "ms-MY");
  const setLang = (l: string) => { try { localStorage.setItem(LANG_KEY, l); } catch {} window.dispatchEvent(new Event("realise-voice-lang")); };
  return <LangCtx.Provider value={{ lang, setLang, supported }}>{children}</LangCtx.Provider>;
}

export function VoiceLanguage() {
  const { lang, setLang, supported } = useContext(LangCtx);
  if (!supported)
    return <p className="text-[13.5px] text-mut">Tip: tap the microphone on your phone’s keyboard to speak instead of typing.</p>;
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-[10px] border border-teal/30 bg-teal-soft px-3.5 py-2.5 text-[14px]">
      <MicIcon />
      <span>You can speak instead of typing. Tap <b>Speak</b> beside a box. Language:</span>
      <select aria-label="Voice language" value={lang} onChange={(e) => setLang(e.target.value)} className="field !min-h-10 !w-auto !py-1 text-ink">
        {VOICE_LANGS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </div>
  );
}

function MicIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" className="flex-none">
      <rect x="9" y="2" width="6" height="12" rx="3" fill="currentColor" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v4M8 22h8" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
    </svg>
  );
}

/** A textarea with a mic button that appends dictated speech. */
export function VoiceTextarea({ label, hint, name, id, defaultValue, placeholder, required }: {
  label: string; hint?: string; name: string; id: string; defaultValue?: string; placeholder?: string; required?: boolean;
}) {
  const { lang, supported } = useContext(LangCtx);
  const [value, setValue] = useState(defaultValue ?? "");
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [err, setErr] = useState("");
  const rec = useRef<Rec | null>(null);
  useEffect(() => () => rec.current?.stop(), []);

  const toggle = () => {
    if (listening) { rec.current?.stop(); return; }
    const R = getRec();
    if (!R) return;
    const r = new R();
    r.lang = lang; r.continuous = true; r.interimResults = true;
    r.onresult = (e) => {
      let live = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i], t = res[0].transcript;
        if (res.isFinal) setValue((v) => (v.trim() ? v.trim() + " " : "") + t.trim());
        else live += t;
      }
      setInterim(live);
    };
    r.onerror = (e) => setErr(e.error === "not-allowed" || e.error === "service-not-allowed" ? "Microphone not allowed. Check your browser settings, or keep typing." : e.error === "no-speech" ? "" : "Voice input stopped. Tap the mic to try again.");
    r.onend = () => { setListening(false); setInterim(""); };
    setErr("");
    rec.current = r;
    r.start();
    setListening(true);
  };

  return (
    <div className="grid gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-[17px] font-semibold">{label}</label>
        {supported && (
          <button type="button" onClick={toggle} aria-pressed={listening} aria-label={listening ? `Stop dictating ${label}` : `Dictate ${label}`}
            className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-[15px] font-semibold ${listening ? "border-bad bg-bad text-white" : "border-rule bg-bg text-teal hover:bg-teal-soft"}`}>
            <span className={listening ? "animate-pulse" : ""}><MicIcon /></span>{listening ? "Stop" : "Speak"}
          </button>
        )}
      </div>
      {hint && <p className="-mt-1 text-[14px] text-mut">{hint}</p>}
      <textarea name={name} id={id} required={required} value={value} onChange={(e) => setValue(e.target.value)} rows={3}
        placeholder={placeholder} className="field min-h-[88px] resize-y font-normal" />
      {listening && <p className="text-[13.5px] italic text-mut" aria-live="polite">{interim || "Listening…"}</p>}
      {err && <p className="text-[13.5px] text-bad">{err}</p>}
    </div>
  );
}
