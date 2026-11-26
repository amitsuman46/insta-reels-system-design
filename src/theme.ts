import { loadFont as loadHand } from "@remotion/google-fonts/Kalam";
import { loadFont as loadBody } from "@remotion/google-fonts/Inter";
import { loadFont as loadMono } from "@remotion/google-fonts/JetBrainsMono";

export const hand = loadHand("normal", { weights: ["400", "700"], subsets: ["latin"] }).fontFamily;
export const body = loadBody("normal", { weights: ["500", "800"], subsets: ["latin"] }).fontFamily;
export const mono = loadMono("normal", { weights: ["500"], subsets: ["latin"] }).fontFamily;

export const C = {
  paper: "#FBF7EE",
  grid: "rgba(40,40,60,0.06)",
  ink: "#1E1E2A",
  muted: "#6B6B7B",
  accent: "#FF5A36",
  blue: "#2F6BFF",
  green: "#17A34A",
  yellow: "#FFD43B",
  red: "#E5383B",
  card: "#FFFFFF",
};

export const W = 1080;
export const H = 1920;
