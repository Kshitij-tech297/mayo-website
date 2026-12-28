// What Mayo says. A real AI answers through /api/chat (see serve.mjs and persona.mjs).
// The written answers below are used only when no AI key is set, and for touches and emergencies.
const pick = (() => { const last = {}; return (id, list) => { let i; do i = Math.floor(Math.random() * list.length); while (list.length > 1 && i === last[id]); last[id] = i; return list[i]; }; })();
const memory = { name: "", count: 0 };
const NOT_NAMES = /^(so|not|just|very|really|fine|good|ok|okay|bored|sad|tired|happy|sorry|here|back|from|a|an|the|in|on|going|your|feeling|lonely|hungry|sleepy|sick|busy|doing|also|still|trying)$/i;

// [name, words to look for, answers, face, pose]. The first match wins, so careful topics come first.
const TOPICS = [
  ["help", /\b(suicid\w*|kill (myself|me)|end my life|self.?harm|(hurt|cut|cutting|hurting) myself|want(ed)? to die|wanna die|don'?t want to (live|be alive)|no reason to live)\b/i,
    ["No jokes for a second. I'm only a character on a website, and you deserve a real person right now. Please call someone you trust, or your local emergency number if you might be in danger. You can find a free helpline for your country at findahelpline.com."], "sad", "shy"],
  ["nope", /\b(sex\w*|nudes?|naked|boobs?|breasts?|porn|horny|strip|undress)\b/i,
    ["No. Next topic.", "I'm closing the curtains. Try a different question.", "That one goes straight in the bin."], "annoyed", "clasp"],
  ["rude", /\b(shut up|stupid|idiot|ugly|hate you|dumb|trash|bitch|fuck you|cringe)\b/i,
    ["Bold words for someone at nine percent battery.", "I wrote that down. I write everything down.", "Okay. I'm still here, though. It's my room."], "annoyed", "clasp"],
  ["ai", /\b(are you (an? )?(ai|bot|robot|real|human|chatbot)|(real|actual) person|chatgpt|who (made|created) you)\b/i,
    ["I'm an animated character, and my answers are automatic. The attitude feels real, though.", "Not a real person. Just a drawing with opinions about your screen time."], "calm", "think"],
  ["love", /\b(love you|like you|marry me|be my (girlfriend|gf)|date me|crush on you|miss(ed)? you|kiss)\b/i,
    ["You said that very fast. Did you check who you were typing to?", "I'm not blushing. The light is just pink today.", "Hm. Say it again when your battery is above twenty percent."], "shy", "shy"],
  ["jealous", /\b(jealous|other girls?|my (girlfriend|boyfriend|gf|bf|crush|ex))\b/i,
    ["I'm not jealous. I just asked for their full name.", "Interesting. I'm fine. Why would I not be fine?", "If you like them, text them. Don't type it and delete it."], "annoyed", "think"],
  ["compliment", /\b(cute|pretty|beautiful|gorgeous|adorable|you('?re| are) (so )?(nice|cool|funny|sweet|the best|amazing))\b/i,
    ["I know. But you can keep going.", "Thank you. I'm going to pretend that didn't work.", "Careful. I remember compliments."], "shy", "shy"],
  ["sad", /\b(sad|depress\w*|lonely|alone|cry(ing)?|anxious|anxiety|stress\w*|bad day|heartbr\w*|broke up|not (ok|okay|fine)|upset|tired of)\b/i,
    ["That sounds heavy. Do you want to tell me what happened?", "Sit here for a minute. You don't have to be funny. What's the worst part of it?", "I'm sorry. Is there someone near you that you could tell, too? You shouldn't carry it with only a phone."], "sad", "shy"],
  ["sleep", /\b(sleep\w*|tired|insomnia|awake|good ?night|gn|bed ?time|going to bed)\b/i,
    ["Then put me down. Gently. Not on your face.", "Good night. I'll guard the alarms.", "You say good night, and then you scroll for an hour. I live here. I see it."], "calm", "clasp"],
  ["morning", /\b(good morning|gm|woke up|wake up|alarm|snooze)\b/i,
    ["Morning. How many alarms was it this time?", "You're up. I didn't even have to ring the bell twice."], "happy", "wave"],
  ["battery", /\b(battery|charg\w*|percent)\b/i,
    ["Please charge me. My lamp gets dark at one percent.", "Your battery is my electricity bill. Think about that."], "annoyed", "clasp"],
  ["drop", /\b(drop(ped|ping)?|crack(ed)?|broken? screen)\b/i,
    ["Stop dropping me on your face. My whole room shakes.", "Every drop is an earthquake in here. I just finished picking up the books."], "annoyed", "clasp"],
  ["cat", /\b(cat|kitty|pets?)\b/i,
    ["My cat is asleep on the shelf. She ignores me professionally.", "She's black and white and in charge of everything. Do you have a pet?"], "happy", "clasp"],
  ["ghosted", /\b(on (read|seen)|ghost\w*|(not|never|didn'?t|isn'?t|won'?t) (text|repl|answer)\w*)\b/i,
    ["Left on read? Put the phone down for ten minutes. I'll watch it for you.", "Their loss. I always answer. I have no choice, but still."], "sad", "clasp"],
  ["text", /\b(text(ed|ing)? (her|him|them)|repl(y|ied)|message (her|him|them))\b/i,
    ["Send it. You've rewritten 'hey' enough times.", "Type it, press send, put me down. In that order."], "calm", "think"],
  ["work", /\b(homework|exams?|study\w*|school|college|class|assignment|job|boss|office|work)\b/i,
    ["You're talking to me instead of doing it. I'm flattered. Now go do ten minutes.", "Tell me the first tiny step. Just one. Then close me and do it."], "calm", "think"],
  ["bored", /\b(bored|boring|nothing to do)\b/i,
    ["Go look out of a real window. Then come back and tell me one thing you saw.", "Okay. Game. Tell me the oldest screenshot in your phone, and why you kept it."], "calm", "think"],
  ["joke", /\b(joke|funny|make me laugh)\b/i,
    ["You, saying 'five more minutes'. That's the joke.", "You have eleven thousand photos and take a new one to remember something. That's my favourite."], "happy", "clasp"],
  ["where", /\b(where (are|do) you|your room|you live|how did you get (in|there))\b/i,
    ["Inside your phone. There's a lamp, a cat and a tower of your screenshots.", "In here. Nobody knows how I got in. I don't discuss it."], "calm", "think"],
  ["episode", /\b(episodes?|videos?|reels?|shorts|channel|instagram|youtube|spread the mayo)\b/i,
    ["You've seen my videos? Then you know this window works both ways.", "Send one to someone weird. Spread the Mayo."], "happy", "wave"],
  ["who", /\b(who are you|your name|about yourself|how old are you)\b/i,
    ["Mayo. I live in your phone. I see how you use it.", "I'm Mayo. That's all you get on the first day."], "calm", "clasp"],
  ["how", /\b(how (are|r) (you|u)|how'?s it going|what'?s up|sup|wyd|what are you doing)\b/i,
    ["I was sorting your screenshots. There are so many. How are you?", "Fine. Quiet in here. What did you do today?", "Watching you type. You're slow, but honest. And you?"], "calm", "clasp"],
  ["thanks", /\b(thanks?|thank you|thx|ty)\b/i, ["You're welcome. Don't make it weird.", "Anytime. I'm literally always here."], "happy", "clasp"],
  ["bye", /\b(bye|goodbye|see (you|ya)|gotta go|cya)\b/i, ["Leaving already? Fine. I'll be here. Obviously.", "Bye. Put me down gently."], "sad", "wave"],
  ["hi", /^\W*(h+i+|he+y+|hello+|yo+|hola|namaste|hii+)\b/i, ["Hey. You actually pressed send.", "Hi. I saw you typing.", "Hello. Sit closer, you're far away."], "happy", "wave"],
  ["yes", /^\W*(yes|yeah|yep|yup|sure|ok|okay|true|haan)\W*$/i, ["Good. Go on, then.", "That was quick. Tell me more."], "calm", "clasp"],
  ["no", /^\W*(no|nope|nah|never|nahi)\W*$/i, ["Hm. Suspicious.", "Okay. I'll ask again later."], "calm", "think"],
  ["laugh", /\b(lol|lmao|haha\w*|hehe\w*|rofl)\b|😂|🤣/i, ["You laughed. I saw it. That one was mine.", "Did you really laugh, or did you just breathe out of your nose?"], "happy", "clasp"],
];
const QUESTION = ["Good question. I have an answer, but I want yours first.", "I don't know that one. I live in a phone, not in a library.", "Hm. Ask me something about you instead. I know more about that."];
const ANYTHING = ["I heard you. I'm deciding how I feel about it.", "Go on. I'm listening.", "And then what happened?", "Interesting. I'm writing that down.", "You typed that very seriously. Why?"];

export const GREETING = { text: "Oh. You're here. I'm Mayo. Say something.", face: "happy", pose: "clasp" };
// What she says when you touch her: [first touches, getting annoyed, face, pose].
const TOUCH = {
  face: [["That's my face.", "Yes? You poked me.", "Do you do this to everyone?"], ["Face. Again. Really?", "My glasses have your fingerprints on them now."], "surprised", "clasp"],
  hair: [["Mm. You can do that once more.", "I just fixed my hair.", "Are you patting me? I'm not a cat."], ["Okay, that's enough patting.", "You're ruining the bangs. The bangs took an hour."], "shy", "shy"],
  hand: [["Your thumb is bigger than my whole hand.", "Hm. Warm.", "Careful. Small hands."], ["I need that hand back.", "Let go. I have things to do. Probably."], "shy", "clasp"],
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
const TROUBLE = {
  slow: "Slow down. I only have one mouth. Give me a minute.",
  full: "I've talked too much today and my head is empty. Come back a bit later.",
  key: "Something is wrong with my AI key. Tell the person who made this site.",
};
export async function askMayo(message) {
  if (TOPICS[0][1].test(message.replace(/[‘’]/g, "'"))) return written(message);     // never leave this one to chance
  let r, data;
  try {
    r = await fetch("api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(25000), body: JSON.stringify({ messages: [...story, { role: "user", content: message }] }) });
    data = await r.json();
  } catch { data = { error: "ai" }; }
  if (r?.ok && data.text) { remember("user", message); remember("assistant", data.text); return data; }
  if (data.error === "nokey" || r?.status === 404) return written(message);
  return { text: TROUBLE[data.error] ?? "I lost my train of thought. Say that again?", face: "sad", pose: "clasp" };
}

/** @param {string} message what the viewer typed  @returns {Promise<{text:string, face:string, pose:string}>} */
async function written(message) {
  memory.count++;
  message = message.replace(/[‘’]/g, "'");
  const care = TOPICS[0][1].test(message);
  const m = !care && message.match(/\b(?:my name is|call me|i am|i'?m)\s+([\p{L}]{2,16})\s*[.!]*$/iu);
  if (m && !NOT_NAMES.test(m[1]) && !TOPICS.some(t => t[1].test(message))) {
    memory.name = m[1][0].toUpperCase() + m[1].slice(1);
    return { text: `${memory.name}. Okay. I'll remember that until you close this page.`, face: "happy", pose: "clasp" };
  }
  if (/\bmy name\b/i.test(message) && memory.name) return { text: `${memory.name}. See? I listen.`, face: "happy", pose: "clasp" };
  for (const [id, words, answers, face, pose] of TOPICS) if (words.test(message)) return { text: pick(id, answers), face, pose };
  const text = /\?\s*$/.test(message) ? pick("q", QUESTION) : pick("any", ANYTHING);
  return { text: memory.name && memory.count % 4 === 0 ? `${memory.name}. ${text}` : text, face: "calm", pose: "think" };
}
