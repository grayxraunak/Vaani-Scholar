import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Mic, Square, Volume2, VolumeX, RotateCcw, Trash2, Send, Sparkles, FlaskConical } from "lucide-react";
import { vivaTurn } from "@/lib/viva.functions";
import {
  LANGS, SUBJECTS, TOTAL_QUESTIONS, HISTORY_KEY, demoTurn, firstDemoQuestion, summarize,
  type Lang, type Subject, type Question, type Turn, type SessionRecord,
} from "@/lib/viva";
import { useRecognition, useSynthesis } from "@/hooks/use-speech";

type Mode = "ai" | "demo";
type Phase = "setup" | "viva" | "summary";

function loadHistory(): SessionRecord[] {
  try { return JSON.parse(localStorage.getItem(HISTORY_KEY) ?? "[]") as SessionRecord[]; } catch { return []; }
}

const chip = (on: boolean) =>
  `rounded-xl border px-4 py-3 text-left text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring ${on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground hover:border-primary/50"}`;

export function VivaApp() {
  const turnFn = useServerFn(vivaTurn);
  const [phase, setPhase] = useState<Phase>("setup");
  const [lang, setLang] = useState<Lang>("en");
  const [subject, setSubject] = useState<Subject>("python");
  const [mode, setMode] = useState<Mode>("ai");
  const [question, setQuestion] = useState<Question | null>(null);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [answer, setAnswer] = useState("");
  const [interim, setInterim] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [lastFeedback, setLastFeedback] = useState<Turn | null>(null);
  const [history, setHistory] = useState<SessionRecord[]>([]);
  const baseAnswer = useRef("");

  const speechLang = LANGS.find((l) => l.id === lang)?.speech ?? "en-IN";
  // Demo questions are curated in English, so speak them in English.
  const ttsLang = mode === "demo" ? "en-IN" : speechLang;
  const tts = useSynthesis(ttsLang);
  const mic = useRecognition(speechLang, (fin, int) => { setAnswer((baseAnswer.current + " " + fin).trim()); setInterim(int); });

  useEffect(() => setHistory(loadHistory()), []);

  function saveHistory(list: SessionRecord[]) {
    setHistory(list);
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(list)); } catch { /* storage full or blocked */ }
  }

  async function start(chosen: Mode) {
    setBusy(true); setNotice(null); setTurns([]); setLastFeedback(null); setAnswer("");
    let q: Question | null = null;
    let m: Mode = chosen;
    if (chosen === "ai") {
      try {
        const r = await turnFn({ data: { lang, subject, history: [], question: null, level: 1, answer: "", isLast: false } });
        if (r.ok && r.result.nextQuestion) q = r.result.nextQuestion;
      } catch { /* network */ }
      if (!q) { m = "demo"; setNotice("The AI examiner couldn't be reached, so this session runs in Demo mode with curated questions and a keyword rubric."); }
    }
    if (!q) q = firstDemoQuestion(subject);
    setMode(m); setQuestion(q); setPhase("viva"); setBusy(false);
    tts.speak(q.text);
  }

  async function submit() {
    if (!question) return;
    mic.stop(); tts.stop();
    const text = (answer + " " + interim).trim();
    setInterim(""); setBusy(true); setNotice(null);
    const idx = turns.length;
    const isLast = idx + 1 >= TOTAL_QUESTIONS;
    let result = null;
    if (mode === "ai") {
      try {
        const r = await turnFn({ data: { lang, subject, history: turns, question: question.text, level: question.level, answer: text, isLast } });
        if (r.ok) result = r.result;
      } catch { /* network */ }
      if (!result) { setBusy(false); setNotice("Couldn't reach the AI examiner. Your answer is kept — check your connection and press Submit again."); return; }
    } else {
      result = demoTurn(subject, question, text, turns.map((t) => t.question), idx);
    }
    const turn: Turn = { question: question.text, level: question.level, answer: text, conceptual: result.conceptual, clarity: result.clarity, feedback: result.feedback, errors: result.errors };
    const all = [...turns, turn];
    setTurns(all); setLastFeedback(turn); setAnswer(""); baseAnswer.current = ""; setBusy(false);
    if (isLast || !result.nextQuestion) {
      const rec: SessionRecord = { id: String(Date.now()), date: new Date().toISOString(), subject, lang, mode, turns: all };
      saveHistory([rec, ...history].slice(0, 20));
      setPhase("summary"); setQuestion(null);
      tts.speak(result.feedback);
    } else {
      setQuestion(result.nextQuestion);
      tts.speak(`${result.feedback} ${result.nextQuestion.text}`);
    }
  }

  function toggleMic() {
    if (mic.state === "listening") { mic.stop(); return; }
    tts.stop(); baseAnswer.current = answer; mic.start();
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-xl flex-col px-4 pb-16 pt-6 sm:pt-10">
      <header className="mb-6 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-primary">Vaani Scholar</h1>
          <p className="text-sm text-muted-foreground">Voice-first viva practice</p>
        </div>
        {phase !== "setup" && <ModeBadge mode={mode} />}
      </header>

      {notice && <div role="status" className="mb-4 rounded-xl border border-border bg-secondary p-3 text-sm text-secondary-foreground">{notice}</div>}

      {phase === "setup" && (
        <main className="space-y-6">
          <section className="rounded-2xl bg-card p-5 shadow-soft">
            <p className="font-display text-xl leading-snug">Practise your oral viva out loud. Five adaptive questions, honest feedback, no accent judgement.</p>
          </section>
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">Language</legend>
            <div className="grid grid-cols-3 gap-2">
              {LANGS.map((l) => <button key={l.id} type="button" aria-pressed={lang === l.id} className={chip(lang === l.id)} onClick={() => setLang(l.id)}>{l.label}</button>)}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">Subject</legend>
            <div className="grid grid-cols-3 gap-2">
              {SUBJECTS.map((s) => <button key={s.id} type="button" aria-pressed={subject === s.id} className={chip(subject === s.id)} onClick={() => setSubject(s.id)}>{s.label}</button>)}
            </div>
          </fieldset>
          <div className="space-y-2">
            <button type="button" disabled={busy} onClick={() => start("ai")} className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-4 font-semibold text-primary-foreground shadow-soft hover:bg-primary/90 disabled:opacity-60">
              <Sparkles className="size-5" aria-hidden /> {busy ? "Preparing your examiner…" : "Start mock viva"}
            </button>
            <button type="button" disabled={busy} onClick={() => start("demo")} className="flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-card px-5 py-3 text-sm font-medium hover:border-teal">
              <FlaskConical className="size-4" aria-hidden /> Start in Demo mode (no AI, curated questions)
            </button>
            <p className="text-xs text-muted-foreground">Guest mode. Progress stays on this device. Audio is never recorded or stored — only the text transcript you submit.</p>
          </div>
          <HistoryList history={history} onDelete={() => saveHistory([])} />
        </main>
      )}

      {phase === "viva" && question && (
        <main className="space-y-4">
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>Question {turns.length + 1} of {TOTAL_QUESTIONS}</span>
            <span>Level {question.level}/3</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
            <div className="h-full bg-teal transition-all" style={{ width: `${(turns.length / TOTAL_QUESTIONS) * 100}%` }} />
          </div>

          {lastFeedback && <FeedbackCard t={lastFeedback} />}

          <section className="rounded-2xl bg-card p-5 shadow-soft" aria-live="polite">
            <p className="font-display text-xl leading-snug">{question.text}</p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {tts.supported ? (
                <>
                  <button type="button" onClick={() => tts.speak(question.text)} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm hover:border-primary"><RotateCcw className="size-4" aria-hidden />Replay</button>
                  <button type="button" onClick={tts.stop} disabled={!tts.speaking} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm hover:border-primary disabled:opacity-50"><VolumeX className="size-4" aria-hidden />Stop voice</button>
                  {tts.voices.length > 0 && (
                    <label className="flex min-w-0 items-center gap-1.5 text-sm">
                      <Volume2 className="size-4 shrink-0" aria-hidden /><span className="sr-only">Voice</span>
                      <select value={tts.voiceURI} onChange={(e) => tts.setVoiceURI(e.target.value)} className="min-w-0 max-w-48 truncate rounded-lg border border-input bg-card px-2 py-2 text-sm">
                        <option value="">Default voice</option>
                        {tts.voices.map((v) => <option key={v.voiceURI} value={v.voiceURI}>{v.name} ({v.lang})</option>)}
                      </select>
                    </label>
                  )}
                </>
              ) : <p className="text-sm text-muted-foreground">Spoken questions aren't supported in this browser — read them on screen.</p>}
            </div>
          </section>

          <section className="rounded-2xl bg-card p-5 shadow-soft">
            {mic.state !== "unsupported" ? (
              <div className="flex flex-col items-center gap-2">
                <button type="button" onClick={toggleMic} disabled={busy || mic.state === "denied"} aria-pressed={mic.state === "listening"}
                  className={`flex size-20 items-center justify-center rounded-full shadow-soft transition-colors disabled:opacity-50 ${mic.state === "listening" ? "animate-pulse bg-destructive text-destructive-foreground" : "bg-teal text-teal-foreground hover:bg-teal/90"}`}>
                  {mic.state === "listening" ? <Square className="size-7" aria-hidden /> : <Mic className="size-8" aria-hidden />}
                  <span className="sr-only">{mic.state === "listening" ? "Stop listening" : "Start speaking"}</span>
                </button>
                <p className="text-sm font-medium" role="status">
                  {mic.state === "listening" ? `Listening (${speechLang})… tap to stop` : mic.state === "denied" ? "Microphone blocked" : "Tap to speak your answer"}
                </p>
                {lang === "hinglish" && <p className="text-xs text-muted-foreground">Hinglish is recognised with Indian English; edit any words it gets wrong.</p>}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Voice input isn't supported in this browser (try Chrome or Edge). Type your answer below.</p>
            )}
            {mic.error && <p role="alert" className="mt-3 rounded-lg bg-destructive/10 p-2 text-sm text-destructive">{mic.error}</p>}

            <label htmlFor="answer" className="mt-4 block text-sm font-semibold">Your answer (editable transcript)</label>
            <textarea id="answer" rows={5} value={answer + (interim ? ` ${interim}` : "")} onChange={(e) => { setAnswer(e.target.value); setInterim(""); }}
              placeholder="Speak or type your answer…" className="mt-1.5 w-full rounded-xl border border-input bg-background p-3 text-base focus-visible:outline-2 focus-visible:outline-ring" />
            <button type="button" onClick={submit} disabled={busy || !(answer + interim).trim()}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3.5 font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50">
              <Send className="size-4" aria-hidden />{busy ? "Evaluating…" : "Submit answer"}
            </button>
          </section>
          <button type="button" onClick={() => { tts.stop(); mic.stop(); setPhase("setup"); }} className="w-full py-2 text-sm text-muted-foreground underline">Quit session</button>
        </main>
      )}

      {phase === "summary" && <SummaryView turns={turns} mode={mode} onRestart={() => { tts.stop(); setPhase("setup"); }} />}
    </div>
  );
}

function ModeBadge({ mode }: { mode: Mode }) {
  return mode === "ai"
    ? <span className="shrink-0 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">AI examiner</span>
    : <span className="shrink-0 rounded-full border border-primary/40 bg-secondary px-3 py-1 text-xs font-semibold text-secondary-foreground" title="Curated questions, keyword rubric, no AI">Demo mode · not AI</span>;
}

function Score({ label, v }: { label: string; v: number }) {
  return <div className="rounded-xl bg-muted p-3"><p className="text-xs text-muted-foreground">{label}</p><p className="font-display text-2xl font-semibold">{v}<span className="text-sm text-muted-foreground">/10</span></p></div>;
}

function FeedbackCard({ t }: { t: Turn }) {
  return (
    <section className="rounded-2xl border border-accent bg-accent/40 p-4" aria-live="polite">
      <p className="text-xs font-semibold uppercase tracking-wide text-accent-foreground">Feedback on last answer</p>
      <p className="mt-1 text-sm">{t.feedback}</p>
      <p className="mt-2 text-xs text-muted-foreground">Estimate · concepts {t.conceptual}/10 · clarity {t.clarity}/10</p>
      {t.errors.length > 0 && <ul className="mt-2 list-disc pl-5 text-sm">{t.errors.map((e) => <li key={e}>{e}</li>)}</ul>}
    </section>
  );
}

function SummaryView({ turns, mode, onRestart }: { turns: Turn[]; mode: Mode; onRestart: () => void }) {
  const s = summarize(turns);
  return (
    <main className="space-y-4">
      <section className="rounded-2xl bg-card p-5 shadow-soft">
        <h2 className="font-display text-2xl font-semibold">Session summary</h2>
        <p className="mt-1 text-sm text-muted-foreground">{mode === "ai" ? "AI estimates" : "Demo rubric estimates (keyword coverage + answer structure)"} — not grades. Accent and pronunciation are never scored.</p>
        <div className="mt-4 grid grid-cols-2 gap-3"><Score label="Conceptual accuracy" v={s.conceptual} /><Score label="Clarity" v={s.clarity} /></div>
      </section>
      {s.errors.length > 0 && <section className="rounded-2xl bg-card p-5 shadow-soft"><h3 className="font-semibold">Specific gaps</h3><ul className="mt-2 list-disc space-y-1 pl-5 text-sm">{s.errors.map((e, i) => <li key={i}>{e}</li>)}</ul></section>}
      <section className="rounded-2xl bg-card p-5 shadow-soft"><h3 className="font-semibold">Next steps</h3><ul className="mt-2 list-disc space-y-1 pl-5 text-sm">{s.nextSteps.map((e, i) => <li key={i}>{e}</li>)}</ul></section>
      <details className="rounded-2xl bg-card p-5 shadow-soft"><summary className="cursor-pointer font-semibold">All answers</summary>
        <ol className="mt-3 space-y-3 text-sm">{turns.map((t, i) => <li key={i}><p className="font-medium">{i + 1}. {t.question}</p><p className="text-muted-foreground">{t.answer}</p><p className="text-xs">Concepts {t.conceptual}/10 · Clarity {t.clarity}/10 — {t.feedback}</p></li>)}</ol>
      </details>
      <button type="button" onClick={onRestart} className="w-full rounded-xl bg-primary px-5 py-3.5 font-semibold text-primary-foreground hover:bg-primary/90">Start another viva</button>
    </main>
  );
}

function HistoryList({ history, onDelete }: { history: SessionRecord[]; onDelete: () => void }) {
  if (history.length === 0) return null;
  return (
    <section className="rounded-2xl bg-card p-5 shadow-soft">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
        <h2 className="font-semibold">Your past sessions</h2>
        <button type="button" onClick={() => { if (confirm("Delete all saved sessions on this device?")) onDelete(); }} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm text-destructive hover:bg-destructive/10"><Trash2 className="size-4" aria-hidden />Delete history</button>
      </div>
      <ul className="mt-3 divide-y divide-border text-sm">
        {history.map((h) => { const s = summarize(h.turns); return (
          <li key={h.id} className="flex justify-between gap-2 py-2"><span className="min-w-0 truncate">{SUBJECTS.find((x) => x.id === h.subject)?.label} · {new Date(h.date).toLocaleDateString()} {h.mode === "demo" && "· demo"}</span><span className="shrink-0 text-muted-foreground">C {s.conceptual} · Cl {s.clarity}</span></li>
        ); })}
      </ul>
    </section>
  );
}
