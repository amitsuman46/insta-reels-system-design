import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { C, body, hand, mono } from "../theme";
import type { Scene, Verdict } from "../types";
import { Heading, Pop, Rich, usePop, useStagger } from "./common";

type Of<T extends Scene["type"]> = Extract<Scene, { type: T }>;

export const Hook: React.FC<Of<"hook">> = ({ title, subtitle, emoji }) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", height: "100%", gap: 50 }}>
      {emoji && (
        <Pop from="scale">
          <div style={{ fontSize: 170, transform: `rotate(${Math.sin(frame / 6) * 8}deg)`, width: "fit-content" }}>{emoji}</div>
        </Pop>
      )}
      <Pop delay={2}>
        <div style={{ fontFamily: hand, fontWeight: 700, fontSize: 104, lineHeight: 1.08, color: C.ink }}>
          <Rich text={title} />
        </div>
      </Pop>
      {subtitle && (
        <Pop delay={14}>
          <div
            style={{
              fontFamily: body, fontWeight: 800, fontSize: 50, color: C.ink, background: C.yellow,
              padding: "18px 30px", borderRadius: 14, width: "fit-content", transform: "rotate(-1.5deg)",
            }}
          >
            {subtitle}
          </div>
        </Pop>
      )}
    </div>
  );
};

export const Bullets: React.FC<Of<"bullets">> = ({ heading, items, numbered }) => {
  const at = useStagger(items.length);
  return (
    <div>
      <Heading>{heading}</Heading>
      <div style={{ display: "flex", flexDirection: "column", gap: 34 }}>
        {items.map((it, i) => (
          <Pop key={i} delay={at(i)}>
            <div style={{ display: "flex", gap: 26, alignItems: "flex-start" }}>
              <div
                style={{
                  flex: "none", width: 72, height: 72, borderRadius: 36, background: C.ink, color: C.paper,
                  fontFamily: hand, fontWeight: 700, fontSize: 44, display: "flex", alignItems: "center", justifyContent: "center",
                }}
              >
                {numbered ? i + 1 : "→"}
              </div>
              <div style={{ fontFamily: body, fontWeight: 500, fontSize: 52, lineHeight: 1.25, color: C.ink, paddingTop: 4 }}>
                <Rich text={it} />
              </div>
            </div>
          </Pop>
        ))}
      </div>
    </div>
  );
};

const VERDICT: Record<Verdict, { icon: string; color: string }> = {
  bad: { icon: "✗", color: C.red },
  meh: { icon: "~", color: "#E0A800" },
  good: { icon: "✓", color: C.green },
};

export const Compare: React.FC<Of<"compare">> = ({ heading, options }) => {
  const at = useStagger(options.length, 0.75);
  return (
    <div>
      <Heading>{heading}</Heading>
      <div style={{ display: "flex", flexDirection: "column", gap: 34 }}>
        {options.map((o, i) => {
          const v = VERDICT[o.verdict];
          return (
            <Pop key={i} delay={at(i)}>
              <div
                style={{
                  background: C.card, border: `5px solid ${o.verdict === "good" ? v.color : C.ink}`, borderRadius: 26,
                  padding: "30px 36px", display: "flex", gap: 30, alignItems: "center",
                  boxShadow: `10px 10px 0 ${o.verdict === "good" ? v.color : C.ink}`,
                }}
              >
                <div style={{ fontFamily: hand, fontWeight: 700, fontSize: 96, color: v.color, width: 80, textAlign: "center" }}>{v.icon}</div>
                <div>
                  <div style={{ fontFamily: body, fontWeight: 800, fontSize: 50, color: C.ink, lineHeight: 1.15 }}>
                    <Rich text={o.label} />
                  </div>
                  {o.note && (
                    <div style={{ fontFamily: body, fontWeight: 500, fontSize: 38, color: C.muted, marginTop: 8 }}>
                      <Rich text={o.note} color={v.color} />
                    </div>
                  )}
                </div>
              </div>
            </Pop>
          );
        })}
      </div>
    </div>
  );
};

export const Flow: React.FC<Of<"flow">> = ({ heading, nodes, edges }) => {
  const frame = useCurrentFrame();
  const width = 920;
  const height = 1020;
  // Assign rows: explicit `row`, else one node per row in order.
  const placed = nodes.map((n, i) => ({ ...n, row: n.row ?? i }));
  const rows = [...new Set(placed.map((n) => n.row))].sort((a, b) => a - b);
  const rowGap = height / rows.length;
  const pos: Record<string, { x: number; y: number; w: number; h: number; order: number }> = {};
  rows.forEach((r, ri) => {
    const inRow = placed.filter((n) => n.row === r);
    const k = inRow.length;
    // Wide gaps between boxes on a row so arrows and their labels have room.
    const w = k === 1 ? 380 : Math.min(320, (width - 110 * (k - 1)) / k);
    inRow.forEach((n, ci) => {
      const x = k === 1 ? width / 2 : w / 2 + (ci * (width - w)) / (k - 1);
      pos[n.id] = { x, y: rowGap * ri + rowGap / 2, w, h: Math.min(130, rowGap * 0.5), order: 0 };
    });
  });
  const order = [...placed].sort((a, b) => a.row - b.row);
  const at = useStagger(order.length, 0.7);
  order.forEach((n, i) => (pos[n.id].order = at(i)));

  /** Clip the centre-to-centre segment to each box's border. */
  const clip = (from: (typeof pos)[string], to: (typeof pos)[string], pad: number) => {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const t = Math.min(Math.abs(from.w / 2 / (dx || 1e-9)), Math.abs(from.h / 2 / (dy || 1e-9)));
    const len = Math.hypot(dx, dy) || 1;
    return { x: from.x + dx * t + (dx / len) * pad, y: from.y + dy * t + (dy / len) * pad };
  };
  const hasReverse = (e: { from: string; to: string }) => edges.some((o) => o.from === e.to && o.to === e.from);
  const edgeGeom = (e: { from: string; to: string }) => {
    const a = pos[e.from];
    const b = pos[e.to];
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    // Unit normal (to the right of travel). Two-way pairs split apart along it.
    const nx = -(b.y - a.y) / len;
    const ny = (b.x - a.x) / len;
    const off = hasReverse(e) ? 22 : 0;
    const p1 = clip(a, b, 6);
    const p2 = clip(b, a, 20);
    return {
      x1: p1.x + nx * off, y1: p1.y + ny * off, x2: p2.x + nx * off, y2: p2.y + ny * off,
      lx: (p1.x + p2.x) / 2 + nx * (off + 34), ly: (p1.y + p2.y) / 2 + ny * (off + 34),
      horizontal: Math.abs(b.y - a.y) < 1,
    };
  };

  return (
    <div>
      <Heading>{heading}</Heading>
      <div style={{ position: "relative", width, height }}>
        <svg width={width} height={height} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
          <defs>
            <marker id="arrow" viewBox="0 0 10 10" refX="2" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" fill={C.ink} />
            </marker>
          </defs>
          {edges.map((e, i) => {
            const a = pos[e.from];
            const b = pos[e.to];
            if (!a || !b) return null;
            const { x1, y1, x2, y2, lx, ly, horizontal } = edgeGeom(e);
            const start = Math.max(a.order, b.order) + 4;
            const t = interpolate(frame, [start, start + 12], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
            return (
              <g key={i}>
                <line
                  x1={x1} y1={y1} x2={x1 + (x2 - x1) * t} y2={y1 + (y2 - y1) * t}
                  stroke={C.ink} strokeWidth={6} strokeLinecap="round" strokeDasharray="2 14"
                  markerEnd={t > 0.95 ? "url(#arrow)" : undefined}
                />
                {e.label && t > 0.5 && (
                  <text
                    x={horizontal && !hasReverse(e) ? (x1 + x2) / 2 : lx}
                    y={horizontal && !hasReverse(e) ? (y1 + y2) / 2 - 24 : ly + 12}
                    fontFamily={hand} fontSize={36} fontWeight={700} fill={C.accent}
                    textAnchor="middle" opacity={(t - 0.5) * 2}
                    stroke={C.paper} strokeWidth={10} paintOrder="stroke"
                  >
                    {e.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
        {placed.map((n) => {
          const p = pos[n.id];
          return (
            <div key={n.id} style={{ position: "absolute", left: p.x - p.w / 2, top: p.y - p.h / 2, width: p.w, height: p.h }}>
              <Pop delay={p.order} from="scale" style={{ width: "100%", height: "100%" }}>
                <div
                  style={{
                    width: "100%", height: "100%", background: C.card, border: `5px solid ${C.ink}`, borderRadius: 22,
                    boxShadow: `8px 8px 0 ${C.blue}`, display: "flex", alignItems: "center", justifyContent: "center", gap: 14,
                    fontFamily: body, fontWeight: 800, fontSize: p.w < 260 ? 34 : 42, color: C.ink, textAlign: "center", padding: 10,
                    boxSizing: "border-box",
                  }}
                >
                  {n.icon && <span style={{ fontSize: 52 }}>{n.icon}</span>}
                  <span>{n.label}</span>
                </div>
              </Pop>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const ArrayScene: React.FC<Of<"array">> = ({ heading, cells, highlight = [], note }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const rowsNeeded = Math.ceil(cells.length / 10);
  const perRow = Math.ceil(cells.length / rowsNeeded); // balanced rows, max 10 per row
  const size = Math.min(108, 900 / perRow - 8);
  const hlStart = Math.round(durationInFrames * 0.3);
  return (
    <div>
      <Heading>{heading}</Heading>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, width: perRow * (size + 8) }}>
        {cells.map((c, i) => {
          const hi = highlight.indexOf(i);
          const lit = hi >= 0 && frame > hlStart + hi * 8;
          return (
            <Pop key={i} delay={2 + i * 1.5} from="scale">
              <div style={{ textAlign: "center" }}>
                <div
                  style={{
                    width: size, height: size, border: `4px solid ${C.ink}`, borderRadius: 12, display: "flex",
                    alignItems: "center", justifyContent: "center", fontFamily: mono, fontSize: size * 0.45,
                    background: lit ? C.accent : C.card, color: lit ? "#fff" : C.ink,
                    transform: lit ? `scale(${1 + 0.06 * Math.sin((frame - hlStart) / 3)})` : undefined,
                  }}
                >
                  {String(c)}
                </div>
                <div style={{ fontFamily: mono, fontSize: 24, color: C.muted, marginTop: 6 }}>{i}</div>
              </div>
            </Pop>
          );
        })}
      </div>
      {note && (
        <Pop delay={hlStart + highlight.length * 8 + 6}>
          <div style={{ fontFamily: hand, fontWeight: 700, fontSize: 58, color: C.ink, marginTop: 70, lineHeight: 1.2 }}>
            <Rich text={note} />
          </div>
        </Pop>
      )}
    </div>
  );
};

export const Stat: React.FC<Of<"stat">> = ({ value, label, sub }) => {
  const p = usePop(2);
  return (
    <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", height: "100%", textAlign: "center" }}>
      <div
        style={{
          fontFamily: hand, fontWeight: 700, fontSize: value.length > 7 ? 170 : 230, color: C.accent, lineHeight: 1,
          transform: `scale(${0.3 + 0.7 * p}) rotate(${(1 - p) * -10}deg)`,
        }}
      >
        {value}
      </div>
      <Pop delay={12}>
        <div style={{ fontFamily: body, fontWeight: 800, fontSize: 58, color: C.ink, marginTop: 40, lineHeight: 1.2 }}>
          <Rich text={label} />
        </div>
      </Pop>
      {sub && (
        <Pop delay={24}>
          <div style={{ fontFamily: body, fontWeight: 500, fontSize: 40, color: C.muted, marginTop: 24 }}>{sub}</div>
        </Pop>
      )}
    </div>
  );
};

export const Code: React.FC<Of<"code">> = ({ heading, code }) => {
  const lines = code.split("\n");
  const at = useStagger(lines.length, 0.6);
  return (
    <div>
      <Heading>{heading}</Heading>
      <div style={{ background: C.ink, borderRadius: 26, padding: "40px 40px", boxShadow: `12px 12px 0 ${C.accent}` }}>
        {lines.map((l, i) => (
          <Pop key={i} delay={at(i)}>
            <pre style={{ margin: 0, fontFamily: mono, fontSize: 36, lineHeight: 1.55, color: "#F8F8F2", whiteSpace: "pre-wrap" }}>{l || " "}</pre>
          </Pop>
        ))}
      </div>
    </div>
  );
};

export const Outro: React.FC<Of<"outro"> & { handle: string }> = ({ question, cta, handle }) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", height: "100%", gap: 70 }}>
      <Pop>
        <div style={{ fontFamily: hand, fontWeight: 700, fontSize: 92, lineHeight: 1.15, color: C.ink }}>
          <Rich text={question} />
        </div>
      </Pop>
      <Pop delay={14}>
        <div style={{ fontFamily: body, fontWeight: 800, fontSize: 54, color: C.accent }}>
          Comment below <span style={{ display: "inline-block", transform: `translateY(${Math.sin(frame / 4) * 10}px)` }}>👇</span>
        </div>
      </Pop>
      <Pop delay={24}>
        <div
          style={{
            fontFamily: body, fontWeight: 800, fontSize: 50, background: C.ink, color: C.paper,
            padding: "26px 40px", borderRadius: 60, width: "fit-content",
          }}
        >
          {cta ?? `Follow ${handle} for daily system design`}
        </div>
      </Pop>
    </div>
  );
};
