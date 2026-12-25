import { useEffect, useState } from "react";
import { Sprite } from "./Sprites";
import { Air } from "./Air";
import { type Entry, type Weather, type Species, plots, seed, stage, species } from "./model";
import { type Label } from "./labels";

const border: [Species, number, number, number][] = [
  ["mushroom", 230, 524, 126],
  ["fern", 135, 508, 125],
  ["lavender", 308, 705, 276],
  ["lavender", 191, 656, 143],
  ["forget", 1046, 785, 246],
  ["forget", 930, 824, 144],
  ["sunflower", 1323, 585, 288],
  ["daisy", 1220, 657, 141],
  ["fern", 1390, 555, 127],
];
const walk = [
  "   o    o        ",
  "   oo  oo     oo ",
  "   oooooo    ooo ",
  "  owwwwwoo   ww  ",
  "  wkwkwwww  oo   ",
  "  wwwwwwwwwww    ",
  "   wppwwwwwww    ",
  "    wwwwwwwww    ",
  "    ww    ww     ",
];
function Walk({ step }: { step: number }) {
  const colors: Record<string, string> = { o: "#dc803b", w: "#fff0d7", p: "#ffafac", k: "#4a2424" };
  const rows = walk.map((line, i) =>
    i < 4 && step % 4 < 2 ? line.slice(0, 11) + " " + line.slice(11) : line,
  );
  if (step % 17 === 0) rows[4] = "  wwwwwwww  oo   ";
  rows.push(
    step % 2 ? "   ww  w  w ww" : "    ww w ww w",
    step % 2 ? "  ww       ww" : "   ww   ww",
  );
  return (
    <svg viewBox="0 0 17 11" shapeRendering="crispEdges">
      {rows.map((row, y) =>
        [...row].map((v, x) =>
          v === " " ? null : (
            <rect key={y * 20 + x} x={x} y={y} width="1" height="1" fill={colors[v]} />
          ),
        ),
      )}
    </svg>
  );
}
function Cat({
  rain,
  night,
  still,
  title,
}: {
  rain: boolean;
  night: boolean;
  still: boolean;
  title: string;
}) {
  const [tick, set] = useState(0);
  const [happy, pet] = useState(false);
  useEffect(() => {
    if (still || rain) return;
    let timer: number;
    const next = (n: number) => {
      timer = window.setTimeout(
        () => {
          if (document.hidden) {
            next(n);
            return;
          }
          set(n);
          next((n + 1) % 64);
        },
        n === 1 || n === 33 ? 3800 + Math.random() * 4400 : n === 0 || n === 32 ? 2300 : 126,
      );
    };
    next(0);
    return () => clearTimeout(timer);
  }, [still, rain]);
  useEffect(() => {
    if (!happy) return;
    const id = setTimeout(() => pet(false), 1400);
    return () => clearTimeout(id);
  }, [happy]);
  const t = rain || still ? 0 : tick;
  const walking = t % 32 > 1;
  const stretch = rain || (!walking && (night || t % 32 === 0));
  const progress = t < 32 ? (t - 1) / 30 : 1 - (t - 33) / 30;
  return (
    <button
      aria-label={title}
      className={"actor kitty " + (!walking && !stretch ? "watch " : "") + (happy ? "happy" : "")}
      style={place(
        rain ? 448 : 973 - 124 * progress,
        rain ? 488 : 524 + 42 * progress,
        rain ? 108 : stretch ? 166 : 135,
      )}
      onClick={() => pet(true)}
    >
      {walking ? (
        <span style={{ display: "block", transform: t > 31 ? "scaleX(-1)" : "" }}>
          <Walk step={t} />
        </span>
      ) : (
        <Sprite name={stretch ? "stretch" : "cat"} flip={t > 31} />
      )}
      {happy ? <b>♥</b> : (rain || night) && !walking ? <b>z</b> : null}
    </button>
  );
}
const place = (x: number, y: number, w: number) => ({
  left: x / 15.36 + "%",
  bottom: 100 - y / 10.24 + "%",
  width: w / 15.36 + "%",
  zIndex: Math.round(y),
});
type Props = {
  rows: Entry[];
  mode: Exclude<Weather, "auto">;
  still: boolean;
  now: number;
  l: (key: Label) => string;
  open: (key: "history" | "stats" | "breath" | "add") => void;
  light: () => void;
  select: (row: Entry) => void;
};
export default function Scene({ rows, mode, still, now, l, open, light, select }: Props) {
  const flowers = l("flowers").split(",");
  return (
    <div className={"isle " + mode + (still ? " still" : "")}>
      <img className="base" alt="" src="/garden/garden-base.png" />
      <button
        className="actor tree"
        aria-label={l("stats")}
        style={place(298, 501, 545)}
        onClick={() => open("stats")}
      >
        <Sprite name="tree" />
        <span className="crown">
          <Sprite name="tree" />
        </span>
      </button>
      <button
        className="actor"
        aria-label={l("breath")}
        style={place(1195, 327, 388)}
        onClick={() => open("breath")}
      >
        <Sprite name="pier" />
      </button>
      <button
        className="actor"
        aria-label={l("history")}
        style={place(466, 465, 261)}
        onClick={() => open("history")}
      >
        <Sprite name="bench" />
        <span className="book">
          <Sprite name="book" />
        </span>
      </button>
      <button
        className="actor lamp"
        style={{ ...place(600, 410, 108), zIndex: 499 }}
        aria-label={l("light")}
        onClick={light}
      >
        <Sprite name="lantern" />
      </button>
      {border.map(([name, x, y, w]) => (
        <div key={x} className="actor decor" style={place(x, y, w)}>
          <Sprite name={name} />
        </div>
      ))}
      <Cat title={l("cat")} rain={mode === "rain"} night={mode === "night"} still={still} />
      <button
        className="actor shoot"
        aria-label={l("add")}
        onClick={() => open("add")}
        style={place(678, 565, 102)}
      >
        <Sprite name="sprout" />
        <b>+</b>
      </button>
      {rows.map((row) => {
        const p = row.plant;
        if (!p) return null;
        const [x, y] = plots[p.slot % plots.length],
          v = seed(row.id),
          age = stage(p.created, now);
        const name = flowers[species.indexOf(p.species)];
        return (
          <button
            className="actor bloom"
            key={row.id}
            style={place(x, y, [84, 100, 124, 150][age] + (v % 14))}
            aria-label={name}
            onClick={() => select(row)}
          >
            <span style={{ display: "block", filter: "hue-rotate(" + ((v % 13) - 6) + "deg)" }}>
              <Sprite name={age ? p.species : "sprout"} flip={!!(v % 2)} />
            </span>
            <b>{age === 3 ? "✦" : "✧"}</b>
          </button>
        );
      })}
      <div className="tint" />
      <div className="glow" />
      <Air mode={mode} still={still} />
    </div>
  );
}
