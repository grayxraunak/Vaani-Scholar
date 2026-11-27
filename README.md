# Vaani Scholar

Voice-first AI viva tutor for Indian engineering students (Inclusive Education track).
Guest onboarding → choose English / Hindi / Hinglish and Python / Data Structures / AI-ML → five adaptive oral questions → session summary.

## Quickstart (one command, no keys)
```
docker compose up --build
```
Open http://localhost:3000. No secret or env file is needed.

- **AI is optional.** With no `LOVABLE_API_KEY`, pressing *Start mock viva* shows a notice and runs **Demo mode · not AI**: 18 curated questions scored by a transparent keyword rubric. To enable the AI examiner, run `LOVABLE_API_KEY=... docker compose up --build`.
- **Demo questions are English only.** Hindi and Hinglish need AI mode.
- **Voice runs in the browser, not the container.** Speech recognition and read-aloud use the browser's Web Speech API. Chrome and Edge send audio to their vendor's online recogniser, so internet is required for voice input. Firefox has no voice input, so you type instead. Typing always works.
- Mic access needs `localhost` or HTTPS. Opening the app over plain-HTTP LAN IP from a phone blocks the mic, so type or use an HTTPS tunnel.

Without Docker: `bun install && NITRO_PRESET=node-server bun run build && node .output/server/index.mjs` (port 3000).

## Development setup
```
bun install
bun run dev        # http://localhost:8080
bunx vitest run    # rubric + adaptivity tests
```
AI mode needs the `LOVABLE_API_KEY` server secret (managed by Lovable; never sent to the browser). Without it, or if the AI call fails, the app switches to clearly labelled **Demo mode**.

## Architecture
- `src/components/VivaApp.tsx` – single-screen state machine (setup → viva → summary), local history.
- `src/hooks/use-speech.ts` – browser `SpeechRecognition` (push-to-talk, interim text) and `speechSynthesis` (voice picker, stop, replay).
- `src/lib/viva.functions.ts` → `viva.server.ts` – server function calling Lovable AI Gateway (`openai/gpt-6-astra`, Responses API, strict JSON schema: feedback, conceptual score, clarity score, errors, next question, next level).
- `src/lib/viva.ts` – shared types, curated demo bank (18 questions, 3 levels), transparent keyword rubric, adaptivity rule, summary.

## Honesty and privacy
- Demo mode is badged "Demo mode · not AI". Rubric: conceptual = share of expected concepts mentioned (keyword groups); clarity = length and structure heuristics. Adaptivity: score ≥ 7 → harder, < 4 → easier.
- Scores are estimates, not grades. Accent and pronunciation are never scored.
- No audio is recorded or stored. Only submitted text transcripts are kept in `localStorage` on the device; "Delete history" clears them.

## Known browser / voice limits
- Speech recognition: Chrome, Edge, Safari (partial). Firefox has none → typed fallback. Chrome sends audio to Google's recogniser and needs internet.
- Hinglish is recognised as `en-IN`; Hindi words may be transliterated oddly — the transcript is editable.
- Hindi TTS needs a Hindi voice installed on the device; otherwise the default voice is used.
- Demo-mode questions are English only.

## Demo instructions
1. Open the app in Chrome, pick language + subject, press **Start mock viva**, allow the mic.
2. Tap the teal mic, speak, tap again, edit text if needed, **Submit answer**.
3. To demo without AI, press **Start in Demo mode** — say so to judges; it is not AI.
4. Deny mic permission to see the typed fallback.
