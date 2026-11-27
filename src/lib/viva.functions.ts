import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { aiTurn } from "./viva.server";
import type { TurnResult } from "./viva";

const turnSchema = z.object({
  question: z.string().max(500), level: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  answer: z.string().max(3000), conceptual: z.number(), clarity: z.number(), feedback: z.string().max(1000), errors: z.array(z.string().max(300)).max(10),
});
const inputSchema = z.object({
  lang: z.enum(["en", "hi", "hinglish"]), subject: z.enum(["python", "dsa", "aiml"]),
  history: z.array(turnSchema).max(5), question: z.string().max(500).nullable(),
  level: z.union([z.literal(1), z.literal(2), z.literal(3)]), answer: z.string().max(3000), isLast: z.boolean(),
});

export const vivaTurn = createServerFn({ method: "POST" })
  .inputValidator((d) => inputSchema.parse(d))
  .handler(async ({ data }): Promise<{ ok: true; result: TurnResult } | { ok: false; error: string }> => {
    try {
      return { ok: true, result: await aiTurn(data) };
    } catch (e) {
      console.error("vivaTurn failed", e);
      return { ok: false, error: "AI examiner unavailable" };
    }
  });
