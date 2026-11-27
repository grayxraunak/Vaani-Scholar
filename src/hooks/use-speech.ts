import { useCallback, useEffect, useRef, useState } from "react";

type MicState = "idle" | "listening" | "denied" | "error" | "unsupported";

interface RecognitionLike {
  lang: string; interimResults: boolean; continuous: boolean;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null;
  start(): void; stop(): void; abort(): void;
}

export function useRecognition(lang: string, onText: (finalText: string, interim: string) => void) {
  const [state, setState] = useState<MicState>("idle");
  const [error, setError] = useState<string | null>(null);
  const recRef = useRef<RecognitionLike | null>(null);
  const cb = useRef(onText);
  cb.current = onText;

  useEffect(() => {
    const w = window as unknown as Record<string, unknown>;
    if (!w["SpeechRecognition"] && !w["webkitSpeechRecognition"]) setState("unsupported");
    return () => recRef.current?.abort();
  }, []);

  const start = useCallback(() => {
    const w = window as unknown as Record<string, new () => RecognitionLike>;
    const Ctor = w["SpeechRecognition"] ?? w["webkitSpeechRecognition"];
    if (!Ctor) { setState("unsupported"); return; }
    setError(null);
    const rec = new Ctor();
    rec.lang = lang; rec.interimResults = true; rec.continuous = true;
    let finalText = "";
    rec.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (!r) continue;
        const t = r[0]?.transcript ?? "";
        if (r.isFinal) finalText += t + " "; else interim += t;
      }
      cb.current(finalText, interim);
    };
    rec.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") { setState("denied"); setError("Microphone permission was denied. Allow it in your browser's site settings, or type your answer below."); }
      else if (e.error === "no-speech") { setError("No speech heard. Try again closer to the mic, or type."); }
      else if (e.error === "network") { setState("error"); setError("Speech recognition needs an internet connection in this browser. You can type your answer instead."); }
      else if (e.error !== "aborted") { setState("error"); setError(`Speech recognition error (${e.error}). You can type your answer instead.`); }
    };
    rec.onend = () => setState((s) => (s === "listening" ? "idle" : s));
    recRef.current = rec;
    try { rec.start(); setState("listening"); } catch { setState("error"); setError("Could not start the microphone."); }
  }, [lang]);

  const stop = useCallback(() => { recRef.current?.stop(); setState((s) => (s === "listening" ? "idle" : s)); }, []);
  return { state, error, start, stop };
}

export function useSynthesis(lang: string) {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voiceURI, setVoiceURI] = useState<string>("");
  const [speaking, setSpeaking] = useState(false);
  const [supported, setSupported] = useState(true);

  useEffect(() => {
    if (!("speechSynthesis" in window)) { setSupported(false); return; }
    const load = () => setVoices(window.speechSynthesis.getVoices());
    load();
    window.speechSynthesis.addEventListener("voiceschanged", load);
    return () => { window.speechSynthesis.removeEventListener("voiceschanged", load); window.speechSynthesis.cancel(); };
  }, []);

  const base = lang.split("-")[0] ?? "en";
  const matching = voices.filter((v) => v.lang.toLowerCase().startsWith(base));
  const list = matching.length ? matching : voices;

  const speak = useCallback((text: string) => {
    if (!("speechSynthesis" in window) || !text) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang; u.rate = 0.95;
    const v = voices.find((x) => x.voiceURI === voiceURI) ?? voices.find((x) => x.lang === lang) ?? voices.find((x) => x.lang.toLowerCase().startsWith(base));
    if (v) u.voice = v;
    u.onstart = () => setSpeaking(true);
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(u);
  }, [lang, base, voices, voiceURI]);

  const stop = useCallback(() => { if ("speechSynthesis" in window) window.speechSynthesis.cancel(); setSpeaking(false); }, []);
  return { supported, voices: list, voiceURI, setVoiceURI, speak, stop, speaking };
}
