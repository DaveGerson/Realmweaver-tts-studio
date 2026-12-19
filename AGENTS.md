# TTS Studio development

- Read [README.md](README.md) for setup and [PROMPTS.md](PROMPTS.md) for prompt ownership, selection and rollback.
- Keep shared prompts and provider credentials on the server. User-editable examples belong in the frontend. Keep real documents, generated takes, transcripts and keys out of Git and fixtures.
- Preserve attachment order and single/dual speaker behavior when changing builders. Use invented inputs for regression tests. Keep paid generation and listening reviews separate from offline checks.
- Run `npm test`, `npm run lint` and `npm run build`. Include `package-lock.json` when changing dependencies.
