# System Design Explains: reel factory

A faceless Instagram channel of system-design explainers (30, 45, 60, 90 or 120 seconds), in English.
Each reel is a **script.json → ElevenLabs voice → Remotion video** pipeline, driven by Claude Code agents.

## Daily use
- `/reel How does Redis stay so fast? 45 ; Design a URL shortener 60` makes reels for these topics.
- `/reel` makes the next 3 unchecked topics from `topics.md`.
- `/reel-ideas 10` adds topics to the backlog.
- Output goes to `reels/<slug>/<slug>.mp4` and `reels/<slug>/caption.txt`. Post both manually on Instagram.

## Pipeline
1. `.claude/agents/reel-scriptwriter.md` writes `reels/<slug>/script.json`. That file holds the schema, word budgets and on-screen text limits.
2. `node scripts/make-reel.mjs <slug> [--stills] [--no-render]`:
   - narrates each scene (`config.json` → `tts.provider`; the ElevenLabs key goes in `.env`), keeping word timestamps for captions
   - speeds audio up by at most `maxSpeedup` to hit the target length, and warns if it's still over
   - writes `props.json` and `caption.txt`, then renders 1080×1920 H.264 with Remotion (`--stills` saves one PNG per scene to `preview/`)
3. `.claude/agents/reel-reviewer.md` checks the stills and the script, and fixes script.json.

## Code map
- `src/Reel.tsx`: composition, scene sequencing, word-highlighted captions, progress bar, handle
- `src/scenes/Scenes.tsx`: the scene types (hook, bullets, compare, flow, array, stat, code, outro)
- `src/theme.ts`: colours and fonts. Change the look here.
- `npm run studio`: live preview in the browser (Remotion Studio)

## Rules
- Technical accuracy comes first. Don't present invented company internals as fact.
- A new scene type needs four changes: `src/types.ts`, `src/scenes/Scenes.tsx`, the switch in `src/Reel.tsx`, the `TYPES` list in `scripts/make-reel.mjs`, and the scriptwriter's scene list.
- Background music: put an mp3 in `public/music/` and set `"music": "music/<file>.mp3"` in config.json.
