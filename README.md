# RealmWeaver TTS Studio

TTS Studio turns scene notes into editable performance scripts and produces voice takes. See [PROMPTS.md](PROMPTS.md) for the active script, persona and speech templates and the rollout plan.

## Setup and offline checks

Use Node.js 24 and npm with the checked-in lockfile. Run these commands from the repository root.

```sh
npm ci
npm test
npm run lint
npm run build
```

Use `npm run prompts:check` for the prompt suite alone. Tests use invented inputs and require no Gemini key.

## Running the studio

Set `GEMINI_API_KEY` in the server process environment before startup. Run `npm run dev` and open `http://localhost:3000` or use the port configured by `PORT`. The server binds to all interfaces. Use a trusted network. Generation and synthesis can send the supplied content to the provider and incur charges.

`npm run build` creates the browser bundle in `dist/`. To serve that bundle with the API, set `NODE_ENV=production` and use `npm start`. Keep `server.ts`, the full `server/` directory including the Markdown templates, `shared/voices.ts`, and the installed TypeScript runner (`tsx`) alongside `dist/`.

## Offline browser checks

Run `npx playwright install chromium` once, or set `CHROMIUM_PATH` to an existing Chromium executable. Run `npm run test:ui` to launch an isolated Vite frontend with local API fixtures and a silent WAV. This suite requires no provider key.
