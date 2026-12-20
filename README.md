# Vaani Scholar

Voice-first AI viva tutor for Indian engineering students (Inclusive Education track).
Guest onboarding → choose English / Hindi / Hinglish and Python / Data Structures / AI-ML → five adaptive oral questions → session summary.

## Run locally with Docker Compose

```bash
git clone https://github.com/grayxraunak/Vaani-Scholar.git
cd Vaani-Scholar
docker compose up --build
```
Open http://localhost:3000. No secret or env file is needed.

- **AI is optional.** With no `LOVABLE_API_KEY`, pressing *Start mock viva* shows a notice and runs **Demo mode · not AI**: 18 curated questions scored by a transparent keyword rubric. To enable the AI examiner, set `LOVABLE_API_KEY` in your shell and restart Compose. Keep the key out of source control.
- **Demo questions are English only.** Hindi and Hinglish need AI mode.
- **Voice runs in the browser, not the container.** Speech recognition and read-aloud use the browser's Web Speech API. Chrome and Edge send audio to their vendor's online recogniser, so internet is required for voice input. Firefox has no voice input, so you type instead. Typing always works.
- Mic access needs `localhost` or HTTPS. Opening the app over plain-HTTP LAN IP from a phone blocks the mic, so type or use an HTTPS tunnel.

Without Docker: `bun install && NITRO_PRESET=node-server bun run build && node .output/server/index.mjs` (port 3000).

## Development setup
```
bun install --frozen-lockfile
bun run test       # routing, scoring and difficulty changes
bun run dev        # open the local URL printed by Vite
```
AI mode needs the `LOVABLE_API_KEY` server secret (managed by Lovable; never sent to the browser). If the first question cannot load, the session starts in **Demo mode · not AI**. If a later request fails, your answer stays in the editor. Reconnect and submit again.

## Architecture
- `src/components/VivaApp.tsx` – single-screen state machine (setup → viva → summary), local history.
- `src/hooks/use-speech.ts` – browser `SpeechRecognition` (push-to-talk, interim text) and `speechSynthesis` (voice picker, stop, replay).
- `src/lib/viva.functions.ts` → `viva.server.ts` – server function calling Lovable AI Gateway (`openai/gpt-6-astra`, Responses API, strict JSON schema: feedback, conceptual score, clarity score, errors, next question, next level).
- `src/lib/viva.ts` – shared types, curated demo bank (18 questions, 3 levels), transparent keyword rubric, adaptivity rule, summary.

## Honesty and privacy
- Demo mode is badged "Demo mode · not AI". Rubric: conceptual = share of expected concepts mentioned (keyword groups); clarity = length and structure heuristics. Adaptivity: score ≥ 7 → harder, < 4 → easier.
- Scores are estimates, not grades. Accent and pronunciation are never scored.
- The app saves up to 20 completed sessions in this browser’s `localStorage`, including questions, submitted answers, scores, feedback, date, subject, language and mode. Choose **Delete history** on the start screen to clear them. The app does not save raw audio. In AI mode, submitted text and prior turns go to the server for evaluation.

## Known browser / voice limits
- Speech recognition: Chrome, Edge, Safari (partial). Firefox has none → typed fallback. Chrome sends audio to Google's recogniser and needs internet.
- Hinglish is recognised as `en-IN`; Hindi words may be transliterated oddly — the transcript is editable.
- Hindi TTS needs a Hindi voice installed on the device; otherwise the default voice is used.
- Demo-mode questions are English only.

## Try a session without a key

1. Choose English and Data Structures, then select **Start in Demo mode**.
2. Type a response or tap the microphone, speak and stop. Review the transcript before selecting **Submit answer**.
3. Finish five questions and check the summary. Start another session to see the saved history.
