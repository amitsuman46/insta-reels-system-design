#!/usr/bin/env node
// Usage: node scripts/make-reel.mjs <slug> [--stills] [--no-render]
// Reads reels/<slug>/script.json -> narration audio -> props.json -> reels/<slug>/<slug>.mp4
import { execFileSync, spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const args = process.argv.slice(2);
const slug = args.find((a) => !a.startsWith("--"));
const flag = (f) => args.includes(f);
if (!slug) {
  console.error("Usage: node scripts/make-reel.mjs <slug> [--stills] [--no-render]");
  process.exit(1);
}

// --- env (.env is optional) ---
const envFile = path.join(ROOT, ".env");
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

const config = JSON.parse(fs.readFileSync(path.join(ROOT, "config.json"), "utf8"));
const reelDir = path.join(ROOT, "reels", slug);
const script = JSON.parse(fs.readFileSync(path.join(reelDir, "script.json"), "utf8"));
const FPS = 30;

// --- validate ---
const TYPES = ["hook", "bullets", "compare", "flow", "array", "stat", "code", "outro"];
const errors = [];
if (![30, 45, 60, 90, 120].includes(script.duration)) errors.push(`duration must be 30, 45, 60, 90 or 120 (got ${script.duration})`);
if (!Array.isArray(script.scenes) || script.scenes.length < 3) errors.push("need at least 3 scenes");
(script.scenes || []).forEach((s, i) => {
  if (!TYPES.includes(s.type)) errors.push(`scene ${i}: unknown type "${s.type}"`);
  if (!s.narration?.trim()) errors.push(`scene ${i}: missing narration`);
  if (s.type === "flow") {
    const ids = new Set((s.nodes || []).map((n) => n.id));
    (s.edges || []).forEach((e) => {
      if (!ids.has(e.from) || !ids.has(e.to)) errors.push(`scene ${i}: edge ${e.from}->${e.to} references unknown node`);
    });
  }
});
if (script.scenes?.[0]?.type !== "hook") errors.push("first scene must be a hook");
if (errors.length) {
  console.error("script.json problems:\n - " + errors.join("\n - "));
  process.exit(1);
}

// --- TTS ---
const clean = (t) => t.replace(/\*\*/g, "").replace(/\s+/g, " ").trim();
let provider = process.env.TTS_PROVIDER || config.tts.provider;
const keyFor = { elevenlabs: "ELEVENLABS_API_KEY", openai: "OPENAI_API_KEY" };
if (keyFor[provider] && !process.env[keyFor[provider]]) {
  console.warn(`⚠ ${keyFor[provider]} not set in .env — falling back to "${config.tts.fallback}" (robotic voice, test only)`);
  provider = config.tts.fallback;
}

/** Turn ElevenLabs character alignment into [{w, t}] word start times (seconds). */
function wordsFromAlignment(al) {
  const words = [];
  let cur = null;
  al.characters.forEach((ch, i) => {
    if (/\s/.test(ch)) { cur = null; return; }
    if (!cur) { cur = { w: "", t: al.character_start_times_seconds[i] }; words.push(cur); }
    cur.w += ch;
  });
  return words;
}

async function tts(text, outMp3) { // returns { file, words? }
  const tmp = outMp3.replace(/\.mp3$/, ".raw");
  if (provider === "say") {
    const { voice, rate } = config.tts.say;
    execFileSync("say", ["-v", voice, "-r", String(rate), "-o", tmp + ".aiff", text]);
    return { file: tmp + ".aiff" };
  }
  let res;
  if (provider === "elevenlabs") {
    const key = process.env.ELEVENLABS_API_KEY;
    if (!key) throw new Error("ELEVENLABS_API_KEY not set (put it in .env)");
    const { voiceId, model, voice_settings } = config.tts.elevenlabs;
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}/with-timestamps?output_format=mp3_44100_128`, {
      method: "POST",
      headers: { "xi-api-key": key, "content-type": "application/json" },
      body: JSON.stringify({ text, model_id: model, voice_settings }),
    });
    if (!r.ok) throw new Error(`elevenlabs TTS failed: ${r.status} ${await r.text()}`);
    const j = await r.json();
    fs.writeFileSync(tmp + ".mp3", Buffer.from(j.audio_base64, "base64"));
    return { file: tmp + ".mp3", words: wordsFromAlignment(j.alignment) };
  } else if (provider === "openai") {
    const key = process.env.OPENAI_API_KEY;
    if (!key) throw new Error("OPENAI_API_KEY not set (put it in .env)");
    const { voice, model, instructions } = config.tts.openai;
    res = await fetch("https://api.openai.com/v1/audio/speech", {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({ model, voice, input: text, instructions, response_format: "mp3" }),
    });
  } else throw new Error(`unknown tts provider ${provider}`);
  if (!res.ok) throw new Error(`${provider} TTS failed: ${res.status} ${await res.text()}`);
  fs.writeFileSync(tmp + ".mp3", Buffer.from(await res.arrayBuffer()));
  return { file: tmp + ".mp3" };
}

const probe = (f) =>
  parseFloat(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString());

const publicDir = path.join(ROOT, "public", "reels", slug);
fs.rmSync(publicDir, { recursive: true, force: true });
fs.mkdirSync(publicDir, { recursive: true });

console.log(`▶ ${slug}: narration via ${provider}`);
// Cache raw TTS per (provider, voice settings, text) so rebuilds don't spend API credits again.
const cacheDir = path.join(reelDir, "audio-cache");
fs.mkdirSync(cacheDir, { recursive: true });
const raws = [];
let cached = 0;
for (const [i, s] of script.scenes.entries()) {
  const text = clean(s.narration);
  const key = crypto.createHash("sha1").update(JSON.stringify([provider, config.tts[provider], text])).digest("hex").slice(0, 16);
  const hit = fs.readdirSync(cacheDir).find((f) => f.startsWith(key + "."));
  if (hit) {
    const meta = JSON.parse(fs.readFileSync(path.join(cacheDir, key + ".json"), "utf8"));
    const tmp = path.join(publicDir, `scene-${i}.raw${path.extname(meta.file)}`);
    fs.copyFileSync(path.join(cacheDir, meta.file), tmp);
    raws.push({ file: tmp, words: meta.words });
    cached++;
    continue;
  }
  const r = await tts(text, path.join(publicDir, `scene-${i}.mp3`));
  const file = key + path.extname(r.file);
  fs.copyFileSync(r.file, path.join(cacheDir, file));
  fs.writeFileSync(path.join(cacheDir, key + ".json"), JSON.stringify({ file, words: r.words }));
  raws.push(r);
}
if (cached) console.log(`  reused ${cached}/${raws.length} cached narration clips`);
const rawTotal = raws.reduce((a, r) => a + probe(r.file), 0);
const target = script.duration;
const speed = Math.min(config.maxSpeedup ?? 1.15, Math.max(1, rawTotal / (target - 1)));
const PAD = 0.3; // breath between scenes

const scenes = script.scenes.map((s, i) => {
  const out = path.join(publicDir, `scene-${i}.mp3`);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", raws[i].file, "-filter:a", `atempo=${speed.toFixed(3)}`, "-ar", "44100", out]);
  fs.rmSync(raws[i].file);
  const words = raws[i].words?.map((x) => ({ w: x.w, t: +(x.t / speed).toFixed(3) }));
  const secs = probe(out) + PAD + (s.type === "outro" ? 1.2 : 0);
  return { ...s, durationInFrames: Math.ceil(secs * FPS), audio: `reels/${slug}/scene-${i}.mp3`, ...(words ? { words } : {}) };
});

let music = null;
if (config.music) {
  const src = path.join(ROOT, "public", config.music);
  if (fs.existsSync(src)) music = config.music;
  else console.warn(`⚠ music file not found: public/${config.music}`);
}

const props = { handle: config.handle, fps: FPS, scenes, music, musicVolume: config.musicVolume ?? 0.08 };
fs.writeFileSync(path.join(reelDir, "props.json"), JSON.stringify(props, null, 2));
const totalSec = scenes.reduce((a, s) => a + s.durationInFrames, 0) / FPS;
console.log(`  raw speech ${rawTotal.toFixed(1)}s, speed x${speed.toFixed(2)}, final ${totalSec.toFixed(1)}s (target ${target}s)`);
if (totalSec > target + 3) {
  console.warn(`⚠ OVER TARGET by ${(totalSec - target).toFixed(1)}s — trim ~${Math.ceil((totalSec - target) * 2.6)} words of narration and re-run.`);
}
if (totalSec < target - 8) console.warn(`⚠ UNDER TARGET by ${(target - totalSec).toFixed(1)}s — narration could be longer.`);

// --- caption file for Instagram ---
const caption = [script.caption?.trim(), "", (script.hashtags || []).map((h) => (h.startsWith("#") ? h : "#" + h)).join(" ")]
  .filter((x) => x !== undefined)
  .join("\n");
fs.writeFileSync(path.join(reelDir, "caption.txt"), caption + "\n");

const remotion = (...a) => {
  const r = spawnSync("npx", ["remotion", ...a], { cwd: ROOT, stdio: "inherit" });
  if (r.status !== 0) process.exit(r.status ?? 1);
};
const propsArg = `--props=${path.join(reelDir, "props.json")}`;

if (flag("--stills")) {
  const pv = path.join(reelDir, "preview");
  fs.rmSync(pv, { recursive: true, force: true });
  fs.mkdirSync(pv, { recursive: true });
  let start = 0;
  for (const [i, s] of scenes.entries()) {
    const frame = start + Math.floor(s.durationInFrames * 0.85); // after all reveals
    remotion("still", "src/index.ts", "Reel", path.join(pv, `scene-${i}-${s.type}.png`), propsArg, `--frame=${frame}`, "--log=error", "--scale=0.5");
    start += s.durationInFrames;
  }
  console.log(`  stills → reels/${slug}/preview/`);
}

if (!flag("--no-render")) {
  const out = path.join(reelDir, `${slug}.mp4`);
  remotion("render", "src/index.ts", "Reel", out, propsArg, "--codec=h264", "--crf=18", "--log=error");
  console.log(`✅ ${path.relative(ROOT, out)}  (${totalSec.toFixed(1)}s)\n   caption → reels/${slug}/caption.txt`);
}
