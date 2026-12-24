import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { lensPath, pairFor } from "@/lib/overlap/geometry";

export const alt = "Overlap: two discs of ink, you in yellow and the job in pink. They share 67 percent.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  const font = await readFile(path.join(process.cwd(), "assets/gabarito-900.ttf"));
  const pair = pairFor(0.67, { x: 820, y: 315 }, 262, 0);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#2a0716", fontFamily: "Gabarito", color: "#ffefe8" }}>
        <svg width="1200" height="630" viewBox="0 0 1200 630" style={{ position: "absolute", left: 0, top: 0 }}>
          <circle cx={pair.you.x} cy={pair.you.y} r={pair.radius} fill="#ffd23f" />
          <circle cx={pair.job.x} cy={pair.job.y} r={pair.radius} fill="#ff7ab6" />
          <path d={lensPath(pair)} fill="#ff642d" />
        </svg>
        <div style={{ position: "absolute", left: 56, top: 48, fontSize: 46, letterSpacing: -1 }}>Overlap</div>
        <div style={{ position: "absolute", left: 56, bottom: 52, width: 400, display: "flex", fontSize: 74, lineHeight: 0.92, letterSpacing: -3 }}>See where you and the job meet</div>
        <div style={{ position: "absolute", left: 682, top: 205, width: 276, display: "flex", justifyContent: "center", fontSize: 220, lineHeight: 1, letterSpacing: -10, color: "#3b0a1e" }}>67</div>
      </div>
    ),
    { ...size, fonts: [{ name: "Gabarito", data: font, weight: 900 }] },
  );
}
