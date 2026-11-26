import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { C, hand } from "../theme";

/** Pop-in for an element that appears at `delay` frames. */
export const usePop = (delay = 0) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - delay, fps, config: { damping: 14, stiffness: 180 } });
};

/** Spread `n` reveals across the first `portion` of the scene, so visuals keep pace with narration. */
export const useStagger = (n: number, portion = 0.65, start = 4) => {
  const { durationInFrames } = useVideoConfig();
  const span = Math.max(1, durationInFrames * portion - start);
  return (i: number) => Math.round(start + (n <= 1 ? 0 : (span * i) / (n - 1)));
};

export const Pop: React.FC<{ delay?: number; children: React.ReactNode; style?: React.CSSProperties; from?: "up" | "scale" }> = ({
  delay = 0,
  children,
  style,
  from = "up",
}) => {
  const p = usePop(delay);
  const transform = from === "up" ? `translateY(${(1 - p) * 60}px)` : `scale(${0.6 + 0.4 * p})`;
  return <div style={{ opacity: Math.min(1, p * 1.5), transform, ...style }}>{children}</div>;
};

export const Heading: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const frame = useCurrentFrame();
  const p = usePop(0);
  const underline = interpolate(frame, [4, 18], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{ marginBottom: 56, opacity: p, transform: `translateY(${(1 - p) * -30}px)` }}>
      <div style={{ fontFamily: hand, fontWeight: 700, fontSize: 78, lineHeight: 1.1, color: C.ink }}>{children}</div>
      <svg width="420" height="24" style={{ marginTop: 6 }}>
        <path
          d="M4 14 C 100 4, 200 22, 300 10 S 400 14, 416 8"
          stroke={C.accent}
          strokeWidth={8}
          fill="none"
          strokeLinecap="round"
          pathLength={1}
          strokeDasharray={1}
          strokeDashoffset={1 - underline}
        />
      </svg>
    </div>
  );
};

/** Renders **bold** segments in accent colour. */
export const Rich: React.FC<{ text: string; color?: string }> = ({ text, color = C.accent }) => (
  <>
    {text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
      part.startsWith("**") ? (
        <span key={i} style={{ color, fontWeight: 800 }}>
          {part.slice(2, -2)}
        </span>
      ) : (
        <React.Fragment key={i}>{part}</React.Fragment>
      ),
    )}
  </>
);
