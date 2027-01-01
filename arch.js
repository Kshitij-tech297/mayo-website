// The gothic window behind Mayo: on her own page (about.js) and on her cards (cards.js). Drawn in a box of 400 by 900.
export const PANES = [
  "M44 900V470Q46 360 118 296Q190 360 192 470V900Z", "M208 900V470Q210 360 282 296Q354 360 356 470V900Z",                       // the two tall ones
  "M200 128A31 31 0 0 1 231 159A31 31 0 0 1 231 221A31 31 0 0 1 200 252A31 31 0 0 1 169 221A31 31 0 0 1 169 159A31 31 0 0 1 200 128Z",      // the flower at the top
  "M200 34Q238 60 268 96Q232 92 200 112Q168 92 132 96Q162 60 200 34Z",
  "M116 116Q136 112 152 124Q132 160 140 204Q146 240 176 262Q160 280 146 300Q132 284 118 276Q80 306 58 352Q44 372 40 400V340Q44 212 116 116Z",
  "M284 116Q264 112 248 124Q268 160 260 204Q254 240 224 262Q240 280 254 300Q268 284 282 276Q320 306 342 352Q356 372 360 400V340Q356 212 284 116Z",
];
export const FRAME = "M20 900V340Q24 130 200 12Q376 130 380 340V900";
/** The lead lines in the glass. */
export const LEAD = Array.from({ length: 26 }, (_, i) => `M0 ${240 + i * 46}L400 ${-60 + i * 46}M0 ${-60 + i * 46}L400 ${240 + i * 46}`).join("");
/** As a drawing for the page. Its light is the text colour. */
export const windowSvg = `<svg viewBox="0 0 400 900" aria-hidden="true"><defs><linearGradient id="dusk" x1="0" y1="0" x2="0" y2="900" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="currentColor" stop-opacity=".95"/><stop offset=".42" stop-color="currentColor" stop-opacity=".5"/><stop offset=".86" stop-color="currentColor" stop-opacity="0"/></linearGradient><clipPath id="glass"><path d="${PANES.join("")}"/></clipPath></defs><path fill="url(#dusk)" d="${PANES.join("")}"/><path clip-path="url(#glass)" fill="none" stroke="#0b0406" stroke-width="2.5" d="${LEAD}"/><path fill="none" stroke="url(#dusk)" stroke-width="1.5" d="${FRAME}"/></svg>`;
/** The same on a canvas. */
export function paintWindow(g, x, y, scale, colour) {
  g.save(); g.translate(x, y); g.scale(scale, scale); const f = g.createLinearGradient(0, 0, 0, 900), glass = new Path2D(PANES.join(""));
  f.addColorStop(0, colour + "f2"); f.addColorStop(.42, colour + "80"); f.addColorStop(.86, colour + "00"); g.fillStyle = g.strokeStyle = f; g.fill(glass); g.lineWidth = 1.5; g.stroke(new Path2D(FRAME));
  g.clip(glass); g.strokeStyle = "#0b0406"; g.lineWidth = 2.5; g.stroke(new Path2D(LEAD)); g.restore();
}
