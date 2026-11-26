export type Verdict = "bad" | "meh" | "good";

export type Scene =
  | { type: "hook"; title: string; subtitle?: string; emoji?: string }
  | { type: "bullets"; heading: string; items: string[]; numbered?: boolean }
  | {
      type: "compare";
      heading: string;
      options: { label: string; verdict: Verdict; note?: string }[];
    }
  | {
      type: "flow";
      heading: string;
      nodes: { id: string; label: string; row?: number; icon?: string }[];
      edges: { from: string; to: string; label?: string }[];
    }
  | {
      type: "array";
      heading: string;
      cells: (string | number)[];
      highlight?: number[];
      note?: string;
    }
  | { type: "stat"; value: string; label: string; sub?: string }
  | { type: "code"; heading: string; code: string; lang?: string }
  | { type: "outro"; question: string; cta?: string };

export type TimedScene = Scene & {
  narration: string;
  durationInFrames: number;
  audio?: string; // path relative to public/
  words?: { w: string; t: number }[]; // exact word start times (s), from ElevenLabs
};

export type ReelProps = {
  handle: string;
  fps: number;
  scenes: TimedScene[];
  music?: string | null; // path relative to public/
  musicVolume?: number;
};
