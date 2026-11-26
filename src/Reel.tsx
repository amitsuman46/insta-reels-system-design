import React from "react";
import { AbsoluteFill, Audio, Series, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { C, H, W, body } from "./theme";
import type { ReelProps, TimedScene } from "./types";
import { ArrayScene, Bullets, Code, Compare, Flow, Hook, Outro, Stat } from "./scenes/Scenes";

const Paper: React.FC = () => (
  <AbsoluteFill
    style={{
      backgroundColor: C.paper,
      backgroundImage: `linear-gradient(${C.grid} 2px, transparent 2px), linear-gradient(90deg, ${C.grid} 2px, transparent 2px)`,
      backgroundSize: "60px 60px",
    }}
  />
);

/** Word-by-word captions, timed proportionally to word length within the scene. */
const Captions: React.FC<{ text: string; timed?: { w: string; t: number }[] }> = ({ text, timed }) => {
  const frame = useCurrentFrame();
  const { durationInFrames, fps } = useVideoConfig();
  let words: string[];
  let starts: number[];
  if (timed?.length) {
    words = timed.map((x) => x.w);
    starts = timed.map((x) => x.t * fps);
  } else {
    // No timestamps (local TTS): spread words by length across the scene.
    words = text.replace(/\*\*/g, "").split(/\s+/).filter(Boolean);
    const weights = words.map((w) => w.length + 2);
    const total = weights.reduce((a, b) => a + b, 0);
    const speechFrames = durationInFrames - 8;
    let acc = 0;
    starts = weights.map((w) => {
      const s = (acc / total) * speechFrames;
      acc += w;
      return s;
    });
  }
  if (!words.length) return null;
  let idx = starts.findIndex((s, i) => frame >= s && (i === starts.length - 1 || frame < starts[i + 1]));
  if (idx < 0) idx = words.length - 1;
  const CHUNK = 4;
  const chunkStart = Math.floor(idx / CHUNK) * CHUNK;
  const chunk = words.slice(chunkStart, chunkStart + CHUNK);
  return (
    <div style={{ position: "absolute", left: 60, right: 60, top: 1530, display: "flex", justifyContent: "center" }}>
      <div
        style={{
          background: "rgba(30,30,42,0.92)", borderRadius: 24, padding: "18px 30px", display: "flex",
          flexWrap: "wrap", justifyContent: "center", gap: "0 18px",
        }}
      >
        {chunk.map((w, i) => (
          <span
            key={chunkStart + i}
            style={{
              fontFamily: body, fontWeight: 800, fontSize: 52, lineHeight: 1.3,
              color: chunkStart + i === idx ? C.yellow : "#fff",
            }}
          >
            {w}
          </span>
        ))}
      </div>
    </div>
  );
};

const SceneBody: React.FC<{ scene: TimedScene; handle: string }> = ({ scene, handle }) => {
  switch (scene.type) {
    case "hook": return <Hook {...scene} />;
    case "bullets": return <Bullets {...scene} />;
    case "compare": return <Compare {...scene} />;
    case "flow": return <Flow {...scene} />;
    case "array": return <ArrayScene {...scene} />;
    case "stat": return <Stat {...scene} />;
    case "code": return <Code {...scene} />;
    case "outro": return <Outro {...scene} handle={handle} />;
  }
};

const Chrome: React.FC<{ handle: string }> = ({ handle }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const progress = interpolate(frame, [0, durationInFrames - 1], [0, 1]);
  return (
    <>
      <div style={{ position: "absolute", top: 0, left: 0, height: 12, width: W * progress, background: C.accent }} />
      <div style={{ position: "absolute", top: 120, left: 80, fontFamily: body, fontWeight: 800, fontSize: 34, color: C.muted }}>
        {handle}
      </div>
    </>
  );
};

export const Reel: React.FC<ReelProps> = ({ handle, scenes, music, musicVolume = 0.08 }) => (
  <AbsoluteFill>
    <Paper />
    {music && <Audio src={staticFile(music)} volume={musicVolume} loop />}
    <Series>
      {scenes.map((s, i) => (
        <Series.Sequence key={i} durationInFrames={s.durationInFrames}>
          {s.audio && <Audio src={staticFile(s.audio)} />}
          {/* Safe area: clear of IG's top bar, caption strip and right-side buttons */}
          <div style={{ position: "absolute", top: 220, left: 80, right: 120, height: 1260, display: "flex", flexDirection: "column", justifyContent: "center" }}>
            <div style={{ height: ["hook", "stat", "outro"].includes(s.type) ? "100%" : undefined }}>
              <SceneBody scene={s} handle={handle} />
            </div>
          </div>
          <Captions text={s.narration} timed={s.words} />
        </Series.Sequence>
      ))}
    </Series>
    <Chrome handle={handle} />
  </AbsoluteFill>
);

export const reelSize = { width: W, height: H };
