import { generateResponse } from "@lovable.dev/ai-gateway";
import type { Lang, Level, Subject, Turn, TurnResult } from "./viva";

const LANG_NAME: Record<Lang, string> = { en: "English", hi: "Hindi (Devanagari)", hinglish: "Hinglish (Hindi-English mix in Latin script)" };
const SUBJECT_NAME: Record<Subject, string> = { python: "Python programming", dsa: "Data Structures", aiml: "AI / Machine Learning" };

const schema = {
  type: "object",
  additionalProperties: false,
  required: ["feedback", "conceptual_score", "clarity_score", "errors", "next_question", "next_level"],
  properties: {
    feedback: { type: "string" },
    conceptual_score: { type: "integer" },
    clarity_score: { type: "integer" },
    errors: { type: "array", items: { type: "string" } },
    next_question: { type: "string" },
    next_level: { type: "integer" },
  },
} as const;

function clamp(n: unknown, lo: number, hi: number) {
  const v = typeof n === "number" && Number.isFinite(n) ? Math.round(n) : lo;
  return Math.max(lo, Math.min(hi, v));
}

export async function aiTurn(input: {
  lang: Lang; subject: Subject; history: Turn[]; question: string | null; level: Level; answer: string; isLast: boolean;
}): Promise<TurnResult> {
  const prior = input.history.map((t, i) => `Q${i + 1} (level ${t.level}): ${t.question}\nA: ${t.answer}`).join("\n");
  const task = input.question
    ? `Evaluate the student's spoken answer (transcribed by speech recognition, so ignore transcription glitches, filler words and accent — never penalise accent or pronunciation).\nQuestion (level ${input.level}): ${input.question}\nAnswer: ${input.answer || "(no answer)"}\n${input.isLast ? "This was the final question: set next_question to an empty string." : "Then write the next adaptive question: harder (level up) if conceptual_score >= 7, easier if < 4. Do not repeat earlier questions."}`
    : "No answer yet. Write the first question at level 1. Set feedback to empty string, scores to 0, errors to [].";
  const res = await generateResponse({
    model: "openai/gpt-6-astra",
    instructions: `You are a kind, rigorous oral viva examiner for Indian engineering undergraduates in ${SUBJECT_NAME[input.subject]}. Ask one short spoken-style question at a time (max 30 words, no code blocks). Write questions and feedback in ${LANG_NAME[input.lang]}; keep technical terms in English. conceptual_score 0-10 = correctness/completeness of concepts. clarity_score 0-10 = logical structure and explanation clarity only. feedback: max 2 sentences, specific. errors: specific misconceptions or missing points (empty if none). next_level: 1-3. Scores are estimates, not grades.`,
    input: [{ role: "user", content: `${prior ? `Earlier turns:\n${prior}\n\n` : ""}${task}` }],
    text: { format: { type: "json_schema", name: "viva_turn", schema, strict: true } },
  });
  let raw = "";
  for (const item of res.output ?? []) {
    if (item.type === "message") for (const c of item.content) if (c.type === "output_text") raw += c.text;
  }
  const p = JSON.parse(raw) as Record<string, unknown>;
  const nq = typeof p["next_question"] === "string" ? (p["next_question"] as string).trim() : "";
  return {
    feedback: String(p["feedback"] ?? ""),
    conceptual: clamp(p["conceptual_score"], 0, 10),
    clarity: clamp(p["clarity_score"], 0, 10),
    errors: Array.isArray(p["errors"]) ? (p["errors"] as unknown[]).map(String).slice(0, 4) : [],
    nextQuestion: nq && !input.isLast ? { text: nq, level: clamp(p["next_level"], 1, 3) as Level } : null,
  };
}
