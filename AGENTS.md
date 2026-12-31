# TTS Studio development

- Read [README.md](README.md) for setup and [PROMPTS.md](PROMPTS.md) for prompt ownership, selection and rollback.
- Keep shared prompts and provider credentials on the server. User-editable examples belong in the frontend. Keep real documents, generated takes, transcripts and keys out of Git and fixtures.
- Preserve attachment order and single/dual speaker behavior when changing builders. Use invented inputs for regression tests. Keep paid generation and listening reviews separate from offline checks.
- Keep API routes behind `loopbackGuard` (`server/security.ts`), separate `systemInstruction` from `<untrusted_source>` documents, sanitize provider errors, and emit structured `CallTelemetry` (`MODEL_PRICING_PER_M`) without logging prompt text or keys.
- Keep `rw.narration-brief/1` import (`server/narrationBrief.ts`, `POST /api/import-narration-brief`) strictly additive so standalone Obsidian Markdown/PDF/note workflows stay intact; strip `hidden: true` segments, `gmNotes`, and wiki-links before transcript/context output and fall back to `'Puck'` with a warning for unsupported voices.
- Run `npm test`, `npm run lint` and `npm run build`. Include `package-lock.json` when changing dependencies.
