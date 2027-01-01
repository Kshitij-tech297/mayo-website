// Small things you can bring Mayo. art = the pixel picture, one letter per pixel, colours in INK. say = lines she has recorded.
const INK = { k: "#1c0c10", w: "#fff4e6", y: "#ffc94d", o: "#d98a3a", b: "#8a4f2c", r: "#d8373a", d: "#8f1f28", g: "#5c8f3f", G: "#36602c", p: "#ff9fb4", c: "#f3dcb4", s: "#c9d2dc" };
export const GIFTS = [
  { name: "Tea", face: "shy", say: ["Tea, and I forget it until it's cold. Then I drink it out of guilt.", "Tea. Coffee is for people with plans."],
    art: ["....s..s....", "...s..s.....", "....s..s....", "............", ".wwwwwwww...", ".wbbbbbbwww.", ".wwwwwwww.w.", ".wwwwwwww.w.", ".wrwwrwwwww.", ".wwwwwwww...", "..wwwwww....", ".ssssssss..."] },
  { name: "Toast", face: "happy", say: ["Toast. It takes two minutes, and it never lets you down.", "I can make toast. Dark toast. It's a style."],
    art: ["............", "..bbbbbbbb..", ".bccccccccb.", ".bccccccccb.", ".bcccyyyccb.", "..bcyyyycb..", "..bcyyyycb..", "..bccyyccb..", "..bccccccb..", "..bccccccb..", "..bbbbbbbb..", "............"] },
  { name: "Fries", face: "happy", say: ["Fries. With the obvious sauce."],
    art: ["...y..y.....", "..yy.yy.y...", "..yoyyoyyy..", ".yyoyyoyoy..", ".yyoyyoyoyy.", ".ryyyyyyyyr.", ".rrryyyyrrr.", ".rrrrrrrrrr.", "..rrwwwwrr..", "..rrwwwwrr..", "..rrrrrrrr..", "..dddddddd.."] },
  { name: "Cake", face: "happy", say: ["Cake, yes. The corner piece. I'll fight for it.", "Thank you. I'll take the cake whenever."],
    art: [".....y......", ".....r......", ".....w......", "....www.....", "..wwwwwwww..", ".pwwpwwwpww.", ".cccccccccc.", ".cccccccccc.", ".pppppppppp.", ".cccccccccc.", ".cccccccccc.", "ssssssssssss"] },
  { name: "A rose", face: "shy", say: ["Roses. Pretty, and they bite back.", "That's not blush. It's warm in here."],
    art: ["....rrr.....", "...rrdrr....", "...rdrdr....", "...rrdrr....", "....rrr.....", ".....G......", "..gg.G......", "...ggG.gg...", ".....Ggg....", ".....G......", ".....G......", ".....G......"] },
  { name: "One leaf", face: "surprised", say: ["The mailbox only gets leaves. So: leaves are up this year.", "Mostly leaves. Once a spider. It was a good letter."],
    art: [".........o..", ".......ooo..", ".....ooooo..", "....oorooo..", "...oooroo...", "..ooorooo...", "..oorooo....", "..orooo.....", "..roo.......", ".b..........", "b...........", "............"] },
];
/* what she dreams about: the gifts, and these */
const DREAMS = [
  ["............", "..k....k....", "..kk..kk....", "..kkkkkk....", "..kykkyk....", "..kkkkkk...k", "...kkkk....k", "..kkkkkkk..k", "..kkkkkkkkk.", "..kkkkkkkk..", "..kk.kk.kk..", "............"],
  ["............", "....www.....", "...www......", "..www.......", "..www....y..", "..www.......", "..www.......", "..wwww...w..", "...wwwwwww..", "....wwwww...", ".y..........", "............"],
];
const drawn = new Map();
/** A pixel picture as an image address. */
export function picture(art) {
  if (!drawn.has(art)) { const c = document.createElement("canvas"); c.width = art[0].length; c.height = art.length; const g = c.getContext("2d"); art.forEach((row, y) => [...row].forEach((k, x) => { if (INK[k]) { g.fillStyle = INK[k]; g.fillRect(x, y, 1, 1); } })); drawn.set(art, c.toDataURL()); }
  return drawn.get(art);
}
export const dreams = [...DREAMS, ...GIFTS.map(g => g.art)];
