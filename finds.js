// The things you found in Mayo's room. The browser remembers them, so you can come back and find the rest.
import { THINGS } from "./things.js";
export const NAMES = [...new Set(THINGS.map(t => t.name))];                 // two piles of books count as one
const KEY = "mayo-found";
export function createFinds(button, list) {
  let found = new Set(); try { found = new Set(JSON.parse(localStorage.getItem(KEY) ?? "[]").filter(n => NAMES.includes(n))); } catch {}
  const draw = () => {
    button.classList.toggle("all", found.size === NAMES.length);
    button.querySelector("b").textContent = `${found.size}/${NAMES.length}`; button.setAttribute("aria-label", `Things you found in her room: ${found.size} of ${NAMES.length}`);
    list.replaceChildren(...NAMES.map(n => { const li = document.createElement("li"), has = found.has(n); li.className = has ? "has" : ""; li.textContent = has ? n : THINGS.find(t => t.name === n).hint; return li; }));
  };
  draw();
  return {
    has: thing => found.has(thing.name), get size() { return found.size; },
    /** Returns "new", "last" (that was the last one) or "" (you already had it). */
    add(thing) {
      if (found.has(thing.name)) return "";
      found.add(thing.name); try { localStorage.setItem(KEY, JSON.stringify([...found])); } catch {}
      draw(); button.classList.remove("pop"); void button.offsetWidth; button.classList.add("pop"); return found.size === NAMES.length ? "last" : "new";
    },
  };
}
