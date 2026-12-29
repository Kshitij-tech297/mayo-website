// How Mayo's words look: a line in a story-game box. Letters appear one by one, and her mood changes how they move.
// The colours of each mood are in style.css (look for data-mood).
const PIXELS = {                                                        // the little sign next to her name, # = one pixel
  calm:      ["       ", "       ", "       ", "## # ##", "## # ##", "       ", "       "],
  annoyed:   [" #   # ", "##   ##", "       ", "       ", "       ", "##   ##", " #   # "],
  happy:     ["  #####", "  #   #", "  #   #", "  #   #", "### ###", "### ###", "       "],
  shy:       [" ## ## ", "#######", "#######", "#######", " ##### ", "  ###  ", "   #   "],
  sad:       ["  ###  ", " ##### ", "#######", "#######", "       ", " # # # ", "# # #  "],        // a rain cloud (a teardrop looked like a rude finger)
  surprised: ["  ##   ", "  ##   ", "  ##   ", "  ##   ", "       ", "  ##   ", "  ##   "],
};
function sign(mood) {
  const dots = (PIXELS[mood] ?? PIXELS.calm).flatMap((row, y) => [...row].flatMap((c, x) => c === "#" ? [`M${x} ${y}h1v1h-1z`] : [])).join("");
  return `<svg viewBox="0 0 7 7" width="28" height="28" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="${dots}"/></svg>`;
}
export function createDialogue(box, line, mark) {
  let letters = [], shown = 0;
  const mood = name => { if (box.dataset.mood === name) return; box.dataset.mood = name; mark.innerHTML = sign(name); mark.classList.remove("pop"); void mark.offsetWidth; mark.classList.add("pop"); };
  mood("calm");
  return {
    /** Puts the whole line in place, still invisible, so nothing jumps while she talks. */
    start(text, face = "calm") {
      mood(PIXELS[face] ? face : "calm"); letters = []; shown = 0; line.replaceChildren(); line.scrollTop = 0; line.className = text.length > 170 ? "long" : text.length > 90 ? "middle" : "";
      for (const part of text.split(/(\s+)/)) {
        if (/^\s*$/.test(part)) { line.append(" "); for (const _ of part) letters.push(null); continue; }       // letters counts every character, also spaces
        const word = document.createElement("span"); word.className = "word";
        for (const c of part.match(/[\s\S]/gu)) { const s = document.createElement("span"); s.textContent = c; s.className = "letter"; s.style.setProperty("--n", letters.length % 12); word.append(s); letters.push(s); for (let i = 1; i < c.length; i++) letters.push(null); }
        line.append(word);
      }
    },
    /** Shows the first n letters. */
    show(n) { for (; shown < Math.min(n, letters.length); shown++) { const s = letters[shown]; if (!s) continue; s.classList.add("on"); if (s.offsetTop + s.offsetHeight > line.scrollTop + line.clientHeight) line.scrollTop = s.offsetTop; } },
    /** Three dots while she thinks. */
    think() { letters = []; shown = 0; line.className = ""; line.innerHTML = '<span class="dots"><i></i><i></i><i></i></span>'; },
  };
}
