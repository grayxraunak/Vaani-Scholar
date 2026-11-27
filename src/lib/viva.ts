// Client-safe viva types, curated demo bank and deterministic rubric.
export type Lang = "en" | "hi" | "hinglish";
export type Subject = "python" | "dsa" | "aiml";
export type Level = 1 | 2 | 3;
export const TOTAL_QUESTIONS = 5;

export const LANGS: { id: Lang; label: string; speech: string }[] = [
  { id: "en", label: "English", speech: "en-IN" },
  { id: "hi", label: "हिन्दी Hindi", speech: "hi-IN" },
  { id: "hinglish", label: "Hinglish", speech: "en-IN" },
];
export const SUBJECTS: { id: Subject; label: string }[] = [
  { id: "python", label: "Python" },
  { id: "dsa", label: "Data Structures" },
  { id: "aiml", label: "AI / ML" },
];

export interface Question { text: string; level: Level; keywords?: string[][] }
export interface Turn {
  question: string;
  level: Level;
  answer: string;
  conceptual: number; // 0-10 estimate
  clarity: number; // 0-10 estimate
  feedback: string;
  errors: string[];
}
export interface TurnResult {
  feedback: string;
  conceptual: number;
  clarity: number;
  errors: string[];
  nextQuestion: Question | null;
}

// keywords: each inner array is one concept; any synonym in it counts.
export const DEMO_BANK: Record<Subject, Question[]> = {
  python: [
    { level: 1, text: "What is the difference between a list and a tuple in Python?", keywords: [["mutable", "change", "modify"], ["immutable", "cannot change", "fixed"], ["bracket", "[", "parenthes", "("]] },
    { level: 1, text: "What does the 'def' keyword do in Python?", keywords: [["function"], ["define", "declar", "create"], ["return", "call", "parameter", "argument"]] },
    { level: 2, text: "Explain what a Python dictionary is and how lookup works.", keywords: [["key"], ["value"], ["hash"], ["fast", "constant", "o(1)"]] },
    { level: 2, text: "What is a list comprehension? Give an example.", keywords: [["list"], ["for", "loop", "iterat"], ["concise", "short", "single line", "one line"], ["condition", "if", "filter"]] },
    { level: 3, text: "What is a decorator in Python and when would you use one?", keywords: [["function"], ["wrap", "wrapper"], ["@"], ["logging", "timing", "auth", "cache", "reuse"]] },
    { level: 3, text: "Explain the Global Interpreter Lock and its effect on threads.", keywords: [["gil", "global interpreter lock"], ["one thread", "single thread", "only one"], ["cpu", "bound"], ["multiprocess", "process", "i/o", "io"]] },
  ],
  dsa: [
    { level: 1, text: "What is the difference between a stack and a queue?", keywords: [["lifo", "last in first out"], ["fifo", "first in first out"], ["push", "pop", "enqueue", "dequeue"]] },
    { level: 1, text: "What is an array and what is the time to access an element by index?", keywords: [["contiguous", "continuous", "sequential"], ["index"], ["o(1)", "constant"]] },
    { level: 2, text: "How does binary search work and what is its time complexity?", keywords: [["sorted"], ["middle", "mid", "half"], ["log", "o(log n)"]] },
    { level: 2, text: "Compare a linked list with an array for insertion and access.", keywords: [["pointer", "node", "next"], ["insert", "insertion"], ["o(n)", "linear", "traverse"], ["o(1)", "constant"]] },
    { level: 3, text: "Explain how a hash table handles collisions.", keywords: [["collision"], ["chaining", "linked list", "bucket"], ["open addressing", "probing", "linear probing"], ["load factor", "rehash", "resize"]] },
    { level: 3, text: "What is the difference between BFS and DFS on a graph?", keywords: [["queue"], ["stack", "recurs"], ["level", "breadth", "shortest"], ["depth", "deep", "backtrack"]] },
  ],
  aiml: [
    { level: 1, text: "What is the difference between supervised and unsupervised learning?", keywords: [["label"], ["unlabel", "without label", "no label"], ["classification", "regression", "predict"], ["cluster", "pattern", "group"]] },
    { level: 1, text: "What is a training set and a test set?", keywords: [["train"], ["test", "evaluat"], ["unseen", "new data", "generaliz"], ["split"]] },
    { level: 2, text: "What is overfitting and how can you reduce it?", keywords: [["training data", "memoriz", "noise"], ["generaliz", "unseen", "test"], ["regulariz", "dropout", "more data", "cross-validation", "cross validation", "simpler"]] },
    { level: 2, text: "Explain precision and recall with an example.", keywords: [["precision"], ["recall"], ["false positive"], ["false negative"]] },
    { level: 3, text: "How does gradient descent work?", keywords: [["gradient", "derivative", "slope"], ["loss", "cost", "error"], ["learning rate", "step"], ["minim", "update", "weight"]] },
    { level: 3, text: "Explain the bias-variance trade-off.", keywords: [["bias"], ["variance"], ["underfit", "simple"], ["overfit", "complex"]] },
  ],
};

export function firstDemoQuestion(subject: Subject): Question {
  return DEMO_BANK[subject].find((q) => q.level === 1)!;
}

export function nextLevel(current: Level, conceptual: number): Level {
  if (conceptual >= 7) return Math.min(3, current + 1) as Level;
  if (conceptual < 4) return Math.max(1, current - 1) as Level;
  return current;
}

export function pickDemoQuestion(subject: Subject, level: Level, asked: string[]): Question | null {
  const bank = DEMO_BANK[subject].filter((q) => !asked.includes(q.text));
  if (bank.length === 0) return null;
  const sorted = [...bank].sort((a, b) => Math.abs(a.level - level) - Math.abs(b.level - level));
  return sorted[0] ?? null;
}

/** Transparent rubric: concept coverage by keyword match; clarity by length and structure. Never accent. */
export function scoreDemoAnswer(q: Question, answer: string): { conceptual: number; clarity: number; missing: string[] } {
  const text = answer.toLowerCase();
  const concepts = q.keywords ?? [];
  const missing: string[] = [];
  let hit = 0;
  for (const group of concepts) {
    if (group.some((k) => text.includes(k))) hit++;
    else missing.push(group[0] ?? "");
  }
  const conceptual = concepts.length ? Math.round((hit / concepts.length) * 10) : 0;
  const words = text.split(/\s+/).filter(Boolean).length;
  let clarity = 0;
  if (words >= 5) clarity += 3;
  if (words >= 15) clarity += 3;
  if (words <= 150) clarity += 2;
  if (/[.,;]|because|so |therefore|for example|e\.g\./.test(text)) clarity += 2;
  if (words < 5) clarity = Math.min(clarity, 2);
  return { conceptual, clarity: Math.min(10, clarity), missing };
}

export function demoTurn(subject: Subject, q: Question, answer: string, asked: string[], turnIndex: number): TurnResult {
  const { conceptual, clarity, missing } = scoreDemoAnswer(q, answer);
  const errors = missing.map((m) => `Did not mention: "${m}"`);
  const feedback =
    conceptual >= 7
      ? "Good coverage of the key ideas in the rubric."
      : conceptual >= 4
        ? "Partly covered. Add the missing concepts listed below."
        : "Key concepts were missing. Review the points listed below.";
  const done = turnIndex + 1 >= TOTAL_QUESTIONS;
  const nextQuestion = done ? null : pickDemoQuestion(subject, nextLevel(q.level, conceptual), [...asked, q.text]);
  return { feedback, conceptual, clarity, errors, nextQuestion };
}

export interface Summary { conceptual: number; clarity: number; errors: string[]; nextSteps: string[] }
export function summarize(turns: Turn[]): Summary {
  const n = turns.length || 1;
  const avg = (f: (t: Turn) => number) => Math.round((turns.reduce((s, t) => s + f(t), 0) / n) * 10) / 10;
  const conceptual = avg((t) => t.conceptual);
  const clarity = avg((t) => t.clarity);
  const errors = turns.flatMap((t) => t.errors).slice(0, 8);
  const weak = turns.filter((t) => t.conceptual < 6).map((t) => t.question);
  const nextSteps = [
    ...weak.slice(0, 3).map((q) => `Revisit: ${q}`),
    clarity < 6 ? "Practise answering in 2–4 full sentences: definition, example, why it matters." : "Keep structuring answers as definition → example → trade-off.",
  ];
  return { conceptual, clarity, errors, nextSteps };
}

export interface SessionRecord { id: string; date: string; subject: Subject; lang: Lang; mode: "ai" | "demo"; turns: Turn[] }
export const HISTORY_KEY = "vaani-scholar-history-v1";
