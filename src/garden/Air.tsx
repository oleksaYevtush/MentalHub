import { useEffect, useRef } from "react";
import type { Weather } from "./model";

export function Air({ mode, still }: { mode: Exclude<Weather, "auto">; still: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const rain = mode === "rain",
      night = mode === "night";
    let frame = 0,
      last = 0,
      elapsed = 0;
    const count = canvas.clientWidth < 600 ? 26 : 54;
    function draw(c: CanvasRenderingContext2D, t: number) {
      c.clearRect(0, 0, 768, 512);
      for (let i = 1; i <= count * (rain ? 4 : 1); i++) {
        const y = (i * 311 + t * (rain ? 175 : 10 + (i % 9))) % 512;
        const x = (i * 127 + 768 + (rain ? -y * 0.28 : Math.sin(i + t) * 12)) % 768;
        if (rain) {
          c.fillStyle = "#ddeaff7a";
          for (let k = 0; k < 5; k++) c.fillRect(Math.floor(x) - k, Math.floor(y) + k * 3, 1, 3);
        } else if (night) {
          const b = 1.5 + Math.sin(t * 2 + i);
          c.fillStyle = "#f9ee8080";
          c.fillRect(x - b, 150 + y * 0.46 - b, b * 2, b * 2);
          c.fillStyle = "#ffffc9";
          c.fillRect(x, 150 + y * 0.46, 1.6, 1.6);
        } else if (x < 510) {
          c.fillStyle = "#ffbad5dc";
          c.fillRect(x, y * 0.76, 4, 2);
          c.fillRect(x + 1, y * 0.76 + 2, 2, 1);
        }
        if (i <= 22) {
          const r = (t * 0.45 + i * 0.29) % 1;
          c.strokeStyle = "rgba(241,255,255," + 0.46 * (1 - r) + ")";
          c.beginPath();
          c.ellipse(
            (i * 139) % 760,
            i % 2 ? (i * 23) % 74 : 475 + (i % 35),
            18 * r,
            4 * r,
            0,
            0,
            7,
          );
          c.stroke();
        }
      }
      if (night)
        for (let i = 1; i < 30; i++) {
          c.fillStyle = "rgba(228,244,255," + (0.55 + 0.3 * Math.sin(t + i)) + ")";
          c.fillRect((i * 137) % 768, (i * 47) % 93, 1.6, 1.6);
        }
      if (!night && !rain)
        for (let i = 0; i < 3; i++) {
          const x = 520 + 80 * Math.cos(t * 0.6 + i * 2),
            y = 190 + 45 * Math.sin(t + i * 3);
          c.fillStyle = "#fff8de";
          const w = 2 + 4 * Math.abs(Math.cos(t * 6));
          c.fillRect(x - w, y - 4, w, 6);
          c.fillRect(x + 1, y - 6, w, 8);
        }
    }
    const tick = (time: number) => {
      if (time - last >= 33) {
        elapsed += Math.min(65, time - last) / 1000;
        last = time;
        draw(ctx, elapsed);
      }
      frame = requestAnimationFrame(tick);
    };
    const start = () => {
      cancelAnimationFrame(frame);
      if (!document.hidden && !still) frame = requestAnimationFrame(tick);
    };
    draw(ctx, 0);
    start();
    document.addEventListener("visibilitychange", start);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", start);
    };
  }, [mode, still]);
  return <canvas aria-hidden ref={ref} width="768" height="512" />;
}
