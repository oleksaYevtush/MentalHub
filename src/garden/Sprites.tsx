import { species, type Species } from "./model";
const objects = {
  tree: [0, 0, 845, 1004],
  bench: [846, 45, 330, 295],
  pier: [1200, 52, 331, 280],
  book: [870, 406, 300, 210],
  lantern: [1250, 350, 220, 305],
  cat: [875, 675, 225, 277],
  stretch: [1160, 681, 320, 290],
};
export function Sprite({
  name,
  width = 100,
  flip = false,
}: {
  name: Species | keyof typeof objects;
  width?: number;
  flip?: boolean;
}) {
  const i = species.findIndex((s) => s === name);
  const [x, y, w, h] =
    i < 0
      ? objects[name as keyof typeof objects]
      : [384 * (i % 4), 340 * Math.floor(i / 4), 384, 340];
  return (
    <span
      aria-hidden
      className="sprite"
      style={{
        width: width + "%",
        aspectRatio: w + "/" + h,
        transform: flip ? "scaleX(-1)" : undefined,
        backgroundImage: "url(/garden/" + (i < 0 ? "objects" : "plants") + "-spritesheet.png)",
        backgroundSize: 153600 / w + "% " + 102400 / h + "%",
        backgroundPosition: (100 * x) / (1536 - w) + "% " + (100 * y) / (1024 - h) + "%",
      }}
    />
  );
}
