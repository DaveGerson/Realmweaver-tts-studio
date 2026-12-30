# TTS Studio prompts

The server writes a script or designs a narrator. The GM can edit the transcript before speech synthesis. Start in [the active prompt list](server/prompts/index.ts) when changing the shared instructions.

| Change | Source | Inputs and behavior |
| --- | --- | --- |
| Script directions, delivery cues and voice guidance | [script.v1.md](server/prompts/script.v1.md) | `{{instructions}}` is the GM’s direction or the default. `{{details}}` adds optional dialogue, narrator and tone in that order. |
| Narrator design and voice selection | [persona.v1.md](server/prompts/persona.v1.md) | `{{concept}}` is the requested character idea or the default. |
| One or two voices reading an edited take | [speech.v1.ts](server/prompts/speech.v1.ts) | The transcript passes through unchanged. Speech metadata carries the main style. A named second speaker selects the dual-voice configuration. |
| Document labels, attachment order and optional sections | [index.ts](server/prompts/index.ts) | Each source precedes the request. A PDF goes immediately before its label. Templates and user inputs still share one user message. |
| Request defaults, models and JSON contracts | [server.ts](server.ts) and [geminiService.ts](server/geminiService.ts) | HTTP defaults and provider settings are separate from the Markdown. Keep requested output fields in sync with the response schemas. |
| Supported Studio voice IDs and order | [voices.ts](shared/voices.ts) | The UI, server schemas and persona selection use this public list. The [UI labels](src/data/voiceDescriptions.ts) are separate from model instructions. |
| Starting examples and editable presets | [defaultData.ts](src/data/defaultData.ts) and [App.tsx](src/App.tsx) | Changes here affect what the GM starts with. Uploaded documents and edited transcripts remain request inputs. |

The released templates keep their original voice names and per-task guidance. When adding or removing a voice, update the public list, supply UI labels and promote matching script, persona and speech versions together. `npm run prompts:check` checks the selected versions against the list. `npm run lint` checks the UI and speech types. Preserve existing takes and previously released templates.

## Try, promote and undo a change

1. Copy the active Markdown file to the next `<task>.vN.md` in `server/prompts/`. Keep the released file. Editing voice wiring follows the same pattern with `speech.vN.ts`.
2. Preserve each named placeholder exactly once. They are literal insertion points. The renderer never treats text from a GM or a document as template syntax. Whitespace and line breaks reach the model. Keep a final newline and leave any editorial comments in the review.
3. Run `npm run prompts:check`. It lists active and candidate Markdown files and checks placeholders, attachments, optional inputs and speech configuration. No key or network is required. Adding a file alone leaves the active version unchanged.
4. In the review branch, point the matching entry in [index.ts](server/prompts/index.ts) at the candidate. For speech, change the version in its import. Update the table above and run `npm test`, `npm run lint` and `npm run build`. Restart the server to load the selected files.
5. Compare the same invented scene before and after. Hold the model, voice and transcript inputs fixed. Check speaker attribution, missing lines, pronunciation and pacing. Record what improved and any regressions. Offline tests prove request shape. Assessing voice quality takes a separate listening review and may incur provider charges.
6. Merge the reviewed selection to promote it. To roll back, restore the previous selection and corresponding contract changes, rerun checks and restart the server.

## Roadmap

| Stage | Deliverable | What verifies it |
| --- | --- | --- |
| Implemented | Explicit server templates, typed speech builder, offline tests and npm lockfile | A fresh install passes the documented checks. A candidate can be validated without activating it. |
| Implemented | Loopback Host/Origin guard, separated `systemInstruction`/untrusted data parts, runtime output validation, timeouts/retries, sanitized errors, and dual-speaker synthesis wiring | Offline security/service tests confirm non-loopback `403`, escaped untrusted blocks, validated schemas, retry/timeout behavior, redacted errors, and dual-speaker forwarding. |
| Next | Record selected versions, content digests and model settings for each take | A reviewer can compare configurations without publishing a document, transcript or recording. |
| Later | Compare one voice or prompt change at a time on unseen scripts | Blind listening, failure counts, cost and latency accompany the result. Test rollback. |
| Conditional | Evaluate a LoRA only with an adapter-capable runner and appropriately licensed, consented material | Compare against the same base without the adapter. Pin the base and artifact revisions. Keep weights and data outside Git. |

Read the [cross-repository roadmap](https://github.com/DaveGerson/RealmWeaver-Ai-Dm/blob/main/docs/plan/AI-ROADMAP.md) for sequencing. The [AI DM guide](https://github.com/DaveGerson/RealmWeaver-Ai-Dm/blob/main/PROMPTS.md) covers in-game narration. The [Workbench guide](https://github.com/DaveGerson/realmweaver-workbench/blob/main/PROMPTS.md) covers experiments and media preparation.
