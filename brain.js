// What Mayo says. Without an AI key she uses her own answers: the questions and answers are in answers.js, the matching is in understand.js.
// With a key, a real AI answers through /api/chat (see serve.mjs and persona.mjs). Touches and emergencies are always written.
import { ANSWERS, LOST, GUESS } from "./answers.js";
import { understand, tidy } from "./understand.js";
import { THINGS } from "./things.js";
const pick = (() => { const last = {}; return (id, list) => { let i; do i = Math.floor(Math.random() * list.length); while (list.length > 1 && i === last[id]); last[id] = i; return list[i]; }; })();
const memory = { name: "" };
const NOT_NAMES = /^(so|not|just|very|really|fine|good|ok|okay|bored|sad|tired|happy|sorry|here|back|from|a|an|the|in|on|going|your|feeling|lonely|hungry|sleepy|sick|busy|doing|also|still|trying|new|bad|great|excited|scared|sure|done|home|alive|hurt|angry|mad|confused|\w*teen|\w*ty|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|male|female|gay|single|indian)$/i;

// Careful topics are checked first, with exact word rules: [name, words to look for, answers, face, pose].
const TOPICS = [
  ["help", /\b(suicid\w*|kill (myself|my ?self|me)|end my life|self.?harm|(hurt|cut|cutting|hurting) myself|want(ed)? to d(ie|ye)(?! (my|your|it|some|hair))|wanna d(ie|ye)(?! (my|your|it|some|hair))|(don'?t|do not) want to (live|be alive)|no reason to live|unalive|(?<!\d ?)kms|end it all|(never wake up|sleep forever)|(should|want to) (disappear|not exist)|khudkushi|marna chaht[ai])\b/i,
    ["No jokes for a second. I'm only a character on a website, and you deserve a real person right now. Please call someone you trust, or your local emergency number if you might be in danger. You can find a free helpline for your country at findahelpline.com."], "sad", "shy"],
  ["nope", /\b(sex\w*|nudes?|naked|boobs?|breasts?|porn|horny|strip|undress)\b/i,
    ["No. Next topic.", "I'm closing the curtains. Try a different question.", "That one goes straight in the bin."], "annoyed", "clasp"],
  ["rude", /^(?!.*\b(i|am i|i'?m|me|myself)\b.*\b(stupid|idiot|ugly|dumb|trash)\b).*\b(shut up|stupid|idiot|ugly|dumb|trash|bitch|fuck (you|off)|cringe)\b/i,
    ["Bold words for someone standing in my house.", "I wrote that down. I write everything down.", "Okay. I'm still here, though. It's my room."], "annoyed", "clasp"],
];

export const GREETING = { text: "Oh. You're here. I'm Mayo. Say something.", face: "happy", pose: "clasp" };
// What she says when you touch her: [first touches, getting annoyed, face, pose].
const TOUCH = {
  face: [["That's my face.", "Yes? You poked me.", "Do you do this to everyone?"], ["Face. Again. Really?", "My glasses have your fingerprints on them now."], "surprised", "clasp"],
  hair: [["Mm. You can do that once more.", "I just fixed my hair.", "Are you patting me? I'm not a cat."], ["Okay, that's enough patting.", "You're ruining the bangs. The bangs took an hour."], "shy", "shy"],
  hand: [["Your hands are cold. Were you outside long?", "Hm. Warm.", "Careful. Small hands."], ["I need that hand back.", "Let go. I have things to do. Probably."], "shy", "clasp"],
  arm: [["Yes? You have my attention.", "Careful with the sleeve.", "I felt that."], ["You keep pulling my sleeve. Use words.", "What. What is it."], "surprised", "clasp"],
  body: [["Hey. Personal space.", "Hands to yourself, please.", "Try waving, like a normal person."], ["I said personal space.", "No. Stop that."], "annoyed", "clasp"],
  leg: [["Hey. Eyes up here.", "No. Next."], ["I said no.", "Stop that. Up here."], "annoyed", "clasp"],
  boot: [["Don't scratch the boots.", "Are you tying my laces? Double knot, please."], ["Leave the boots alone.", "They're tied. They were tied before you came."], "surprised", "clasp"],
  back: [["I know you're behind me.", "Turn me back around. I can't see what you're doing.", "Sneaky. I still felt that."], ["Stop poking me from behind.", "I will turn around. Don't test me."], "surprised", "clasp"],
};
const MAD = ["Stop. Touching. Me.", "I'm counting. You don't want to know the number.", "One more. I dare you.", "Do I look like a button to you?"];
const DONE = ["That's it. I'm not looking at you.", "No. I'm done. Talk to the back of my head."];
const SULK = ["...", "I'm ignoring you.", "Still ignoring you."];
const BACK = ["...Fine. I'm back. Hands off.", "Okay. I forgive you. A little."];

let anger = 0, last = 0;
const cool = () => { const now = Date.now(); anger = Math.max(0, anger - (now - last) / 5000); last = now; };     // she calms down one step every 5 seconds
/** level 1 = noticed, 2 = annoyed, 3 = mad, 4 = turns away */
export function touched(part, sulking) {
  cool(); anger = Math.min(9, anger + 1);
  if (sulking) return { level: 5, text: pick("sulk", SULK), face: "furious", pose: "clasp" };
  const level = anger > 7 ? 4 : anger > 4.4 ? 3 : anger > 2.4 ? 2 : 1, [first, again, face, pose] = TOUCH[part];
  if (level === 4) return { level, text: pick("done", DONE), face: "furious", pose: "clasp" };
  if (level === 3) return { level, text: pick("mad", MAD), face: "angry", pose: "clasp" };
  if (level === 2) return { level, text: pick("again-" + part, again), face: "annoyed", pose: "clasp" };
  return { level, text: pick("touch-" + part, first), face, pose };
}
/** The name you told her, or "". */
export const yourName = () => memory.name;
export function forgive() { anger = 2; last = Date.now(); return { text: pick("back", BACK), face: "annoyed", pose: "clasp" }; }

/* what the AI remembers: the last messages of this visit, kept only in this page */
const story = [];
const remember = (role, content) => { story.push({ role, content }); if (story.length > 16) story.splice(0, story.length - 16); };
export function noteTouch(part, reply) {
  const where = part === "body" || part === "leg" ? "tried to poke you" : part === "back" ? "poked you from behind" : `tapped your ${part}`;
  const line = `[They ${where}. You are ${["", "fine with it", "getting annoyed", "really annoyed", "so annoyed that you turned your back", "ignoring them"][reply.level]}.]`;
  if (story.at(-2)?.content.startsWith("[")) story.splice(-2);                     // many taps count as one moment
  remember("user", line); remember("assistant", reply.text);
}
remember("assistant", GREETING.text);
/** Her first words to somebody who was here before. */
export function welcomeBack() { const text = pick("again", ["You came back. Most people don't. That's a nice thing about you.", "I like that you came back. Don't make me say it twice.", "Hello. I was hoping it was you. I say that to everyone."]); story[0].content = lastSaid = text; return { text, face: "happy", pose: "clasp" }; }
/** You brought her something. */
export function given(gift) { const text = pick("gift-" + gift.name, gift.say); serious = false; lastSaid = text; remember("user", `[They gave you a small present: ${gift.name.toLowerCase()}.]`); remember("assistant", text); return { text, face: gift.face, pose: "clasp" }; }
const TROUBLE = {
  slow: "Slow down. I only have one mouth. Give me a minute.",
  full: "I've talked too much today and my head is empty. Come back a bit later.",
  key: "Something is wrong with my AI key. Tell the person who made this site.",
};
let noKey = false;
export async function askMayo(message) {
  if (noKey) return written(message);
  if (careful(message)?.[0] === "help") return written(message);     // never leave this one to chance
  let r, data;
  try {
    r = await fetch("api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(25000), body: JSON.stringify({ messages: [...story, { role: "user", content: message }] }) });
    data = await r.json();
  } catch { data = { error: "ai" }; }
  if (r?.ok && data.text) { remember("user", message); remember("assistant", data.text); return data; }
  if (data.error === "nokey" || r?.status === 404) { noKey = true; return written(message); }
  if (!TROUBLE[data.error]) return written(message);                                  // server or AI not reachable: she uses her own answers
  return { text: TROUBLE[data.error], face: "sad", pose: "clasp" };
}

/** You touched something in her room. The questions you get next fit it. */
export function roomThing(thing, special = "") {
  const text = special || pick("thing-" + THINGS.indexOf(thing), thing.say); serious = false; guesses = [];
  lastAnswer = byId(thing.about) ?? null; if (lastAnswer) asked.push(lastAnswer.id); lastSaid = text;
  remember("user", `[They touched something in your room: ${thing.name.toLowerCase()}.]`); remember("assistant", text);
  return { text, face: thing.face, pose: "clasp" };
}

/* the careful topics, also when they are misspelled */
function careful(message) { const typed = message.replace(/[‘’]/g, "'"), fixed = tidy(message); return TOPICS.find(t => t[1].test(typed)) ?? TOPICS.find(t => t[0] !== "nope" && t[1].test(fixed)); }
let lastAnswer = null, guesses = [], lastSaid = "", serious = false; const asked = [];                                       // what she talked about last, and what was already asked
const byId = id => ANSWERS.find(a => a.id === id);
/** Three questions to show as buttons. They fit what she just said and were not asked yet. */
export function ideas() {
  if (serious) return [];                                                       // after an emergency message: no buttons
  const small = ["yes", "no", "why", "laugh", "imgood", "notfunny", "hate", "sorry", "bye", "hi", "thanks", "night", "morning", "loveyou", "date", "imdumb", "sad", "sick", "loss", "illfamily", "fight", "goodnews", "dropped", "battery", "nervous", "worried", "study", "jealous", "touch"];
  const more = ANSWERS.map(a => a.id).filter(id => !small.includes(id) && !byId(id).quiet).sort(() => Math.random() - .5);
  if (guesses.length) return guesses.map(id => byId(id).ask[0]);              // she did not understand: "did you mean one of these?"
  const first = lastAnswer ? lastAnswer.next : ["how", "where", "cat", "sleepless"];
  return [...new Set([...first, ...more])].filter(id => byId(id) && !asked.includes(id)).slice(0, lastAnswer ? 3 : 4).map(id => byId(id).ask[0]);
}
/* things she can really work out */
function facts(message) {
  const m = message.toLowerCase(), now = new Date();
  if (/\bwhat('?s| is)?( the)? time\b|\btime is it\b/.test(m)) return `${now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}. ${now.getHours() < 5 ? "Which is a bad time to be awake." : "Not on my wall clock. That one is broken."}`;
  if (/\bwhat('?s| is)?( the)? (day|date)\b|\bday is it\b|\btoday'?s date\b/.test(m)) return `${now.toLocaleDateString("en", { weekday: "long", day: "numeric", month: "long" })}. In here it's just night.`;
  const roll = list => list[Math.floor(Math.random() * list.length)];
  if (/\b(flip|toss)( a| the)? coin\b|\bheads or tails\b/.test(m)) return `${roll(["Heads", "Tails"])}. No, you can't do it again.`;
  if (/\b(roll|throw)( a| the)? dice?\b/.test(m)) return `${1 + Math.floor(Math.random() * 6)}. It rolled under the bed. You have to trust me.`;
  if (/\brock,? paper,? scissors?\b/.test(m)) return `${roll(["Rock", "Paper", "Scissors"])}. Did I win? I feel like I won.`;
  const s = m.match(/(-?\d{1,9}(?:\.\d{1,6})?)\s*(\+|-|\*|x|×|\/|÷|plus|minus|times|divided by)\s*(-?\d{1,9}(?:\.\d{1,6})?)(?!\s*[-+*x×/÷\d])/);
  if (s) {
    const a = +s[1], b = +s[3], op = { plus: "+", minus: "-", times: "*", x: "*", "×": "*", "÷": "/", "divided by": "/" }[s[2]] ?? s[2];
    if (op === "/" && !b) return "You can't divide by zero. Even I have limits.";
    return `${+(op === "+" ? a + b : op === "-" ? a - b : op === "*" ? a * b : a / b).toFixed(6)}. I used my fingers. Don't tell anyone.`;
  }
}
/** @param {string} message what the viewer typed  @returns {{text:string, face:string, pose:string}} */
export function written(message) { const reply = answer(message); lastSaid = reply.text; return reply; }
function answer(message) {
  message = message.replace(/[‘’]/g, "'"); serious = false; guesses = [];
  const topic = careful(message); if (topic) { const [id, , answers, face, pose] = topic; lastAnswer = null; serious = id === "help"; return { text: pick(id, answers), face, pose }; }
  const { hello, found, close = [] } = understand(message), only = found.length === 1 ? found[0] : null;
  if (only && lastAnswer?.[only.id] && ["yes", "no", "why"].includes(only.id)) return { text: lastAnswer[only.id], face: lastAnswer.face, pose: "clasp" };     // "yes", "no", "why?" belong to what she just said
  if (only?.id === "repeat" && lastSaid) return { text: lastSaid, face: "calm", pose: "clasp" };
  const fact = facts(message) ?? facts(tidy(message)); if (fact) return { text: fact, face: "calm", pose: "think" };
  const m = message.match(/\b(?:my n\w{1,4} (?:is|iz|s)|call me|i am|i'?m)\s+([\p{L}]{2,16})\s*[.!]*$/iu);
  if (m && (/^my n|call me/i.test(m[0]) || !found.length) && !NOT_NAMES.test(m[1])) { memory.name = m[1][0].toUpperCase() + m[1].slice(1); return { text: `${memory.name}. Okay. I'll remember that until you close this page.`, face: "happy", pose: "clasp" }; }
  if (/\b(what('?s| is)|remember|know|say) my name\b/i.test(message)) return { text: memory.name ? `${memory.name}. See? I listen.` : "You never told me. Say 'my name is', and then the name.", face: "happy", pose: "clasp" };
  if (!found.length && !hello) { lastAnswer = null; guesses = close.filter(a => !["yes", "no", "why", "hi", "loss", "unsafe", "illfamily", "panic"].includes(a.id)).slice(0, 3).map(a => a.id); return { text: pick(guesses.length ? "guess" : "lost", guesses.length ? GUESS : LOST), face: "surprised", pose: "think" }; }
  const list = found.length ? found : [byId("hi")]; lastAnswer = list.at(-1); asked.push(...list.map(a => a.id));
  const greet = hello && list[0].id !== "hi" ? (memory.name ? `Hey, ${memory.name}. ` : "Hey. ") : "";
  return { face: list[0].face ?? "calm", pose: list[0].pose ?? "clasp", text: greet + list.map(a => pick(a.id, a.say)).join(" ") };
}
