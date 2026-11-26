---
description: Make one or more ready-to-post reels. Usage — /reel <topic> [30|45|60|90|120] ; <topic2> [dur] …   (no args = next 3 from topics.md)
argument-hint: <topic> [30|45|60|90|120] ; <topic> [30|45|60|90|120] …
---

Produce finished reels for: $ARGUMENTS

1. **Parse.** Split the arguments on `;`. Each part is a topic plus an optional trailing duration (30/45/60/90/120, default 45). With no arguments, take the first 3 unchecked items from `topics.md`. Make a short kebab-case slug for each topic. If `reels/<slug>/` already exists with an mp4, add `-2`.
2. **Script.** Launch one `reel-scriptwriter` agent per topic **in parallel**, each with its topic, duration and slug.
3. **Preview.** For each slug, run `node scripts/make-reel.mjs <slug> --stills --no-render` and note any OVER/UNDER warnings.
4. **Review.** Launch one `reel-reviewer` agent per slug in parallel, passing the warnings along. For every slug that comes back `FIXED`, repeat steps 3–4 once more (2 review rounds at most).
5. **Render.** Run `node scripts/make-reel.mjs <slug>` for each slug, one at a time (rendering uses every CPU core).
6. **Log.** Tick the topic in `topics.md` (`- [x] … → reels/<slug>`), adding the topic if it wasn't listed.
7. **Report.** Give a short table: slug, length, mp4 path, and the hook line. Then print each caption from `reels/<slug>/caption.txt` in a code block, ready to paste into Instagram. If narration used the fallback voice, say so clearly; that version is not ready to post.
