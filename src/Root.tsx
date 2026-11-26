import React from "react";
import { Composition } from "remotion";
import { Reel, reelSize } from "./Reel";
import type { ReelProps } from "./types";

const preview: ReelProps = {
  handle: "@systemdesignexplains",
  fps: 30,
  scenes: [
    { type: "hook", title: "How does Instagram check usernames **on every keystroke**?", subtitle: "Interview question", emoji: "🤔", narration: "Preview scene", durationInFrames: 90 },
    { type: "outro", question: "Did you get your first-choice username?", narration: "Preview outro", durationInFrames: 90 },
  ],
};

export const RemotionRoot: React.FC = () => (
  <Composition
    id="Reel"
    component={Reel}
    fps={30}
    {...reelSize}
    durationInFrames={180}
    defaultProps={preview}
    calculateMetadata={({ props }) => ({
      fps: props.fps,
      durationInFrames: Math.max(1, props.scenes.reduce((a, s) => a + s.durationInFrames, 0)),
    })}
  />
);
