// The things in Mayo's room that you can touch.
// box = where it is, in metres: [left, bottom, back, right, top, front]. Mayo stands at 0, 0, 0.
// say = what she tells you. Use sentences she has recorded (voice/lines.js), or you only hear small notes.
// hint = what the list of secrets says until you find it.
// about = the answer in answers.js that fits, so the questions you get next make sense. does = something extra that happens.
// The first thing in this list that is under the finger wins, so small things come before big ones.
export const THINGS = [
  { name: "The cat", hint: "Black, asleep, in charge", box: [-1.53, .60, -1.0, -1.16, .77, -.74], about: "cat", face: "happy", does: "purr",
    say: ["You can look at mine. Don't wake her.", "I call her 'hey, no, stop'. She doesn't answer to it.", "The cat was already here. I think it's her house, honestly."] },
  { name: "Mayo jar", hint: "The clue to her name", box: [-.64, .63, -1.57, -.54, .75, -1.46], about: "name", face: "calm",
    say: ["Because Ketchup was taken. Next question."] },
  { name: "Alarm clock", hint: "Red, and quieter than the cat", box: [-.60, .63, -1.68, -.46, .77, -1.57], about: "alarm", face: "annoyed",
    say: ["I have a red one next to the lamp. The cat is louder."] },
  { name: "The lamp", hint: "It never goes off. Almost.", box: [-.90, .63, -1.82, -.58, 1.08, -1.50], about: "lamp", face: "surprised", does: "flicker",
    say: ["It stays on. We have an agreement.", "So people know someone is still up.", "I talk to the lamp when you're gone. It's a good listener."] },
  { name: "Wall clock", hint: "Right twice a day", box: [-.77, 1.91, -1.90, -.47, 2.21, -1.86], about: "clock", face: "calm",
    say: ["It stopped once. I liked that minute, so I left it.", "It's right twice a day. That's more than most of us.", "The clock is wrong. I never fixed it. I wanted to see if anyone notices."] },
  { name: "Roses", hint: "Pretty, but they bite", box: [.44, .84, -1.77, .60, 1.18, -1.63], about: "flowers", face: "shy",
    say: ["I bought them for myself. I said thank you and everything.", "Roses. Pretty, and they bite back."] },
  { name: "Candle", hint: "One small flame", box: [.61, .84, -1.58, .70, 1.02, -1.50], about: "candle", face: "calm", does: "blow",
    say: ["One candle makes any room look serious.", "Yes. And no, you can't blow it out. It's not your birthday."] },
  { name: "Books", hint: "She is in the middle of all of them", box: [.04, .84, -1.80, .20, 1.04, -1.66], about: "book", face: "calm",
    say: ["I drop books all the time. Books don't crack, though."] },
  { name: "Books", hint: "She is in the middle of all of them", box: [-.91, 0, -1.20, -.61, .12, -.97], about: "book", face: "calm",
    say: ["There are three books on my floor. I'm in the middle of all of them."] },
  { name: "Brain poster", hint: "A reminder to use yours", box: [-.80, 1.36, -1.90, -.52, 1.73, -1.88], about: "poster", face: "calm",
    say: ["The pink one is a brain. It's there to remind you to use yours."] },
  { name: "Bat poster", hint: "Small, quiet, up all night", box: [.67, 1.41, -1.90, .81, 1.75, -1.88], about: "animal", face: "happy",
    say: ["Bats. Small, quiet, up all night. I feel understood."] },
  { name: "Painting", hint: "The moon, on a wall", box: [-2.20, 1.34, -1.90, -1.28, 2.04, -1.85], about: "hobbydraw", face: "calm",
    say: ["I like paintings where something is slightly wrong."] },
  { name: "Curtains", hint: "Her favourite colour", box: [-.39, .93, -1.84, -.18, 2.05, -1.80], about: "colour", face: "calm",
    say: ["Dark red. Like the curtains. And the blanket. And me."] },
  { name: "Curtains", hint: "Her favourite colour", box: [.47, .93, -1.84, .66, 2.05, -1.80], about: "colour", face: "calm",
    say: ["Dark red. Like the curtains. And the blanket. And me."] },
  { name: "The window", hint: "Somebody lives out there", box: [-.18, 1.08, -1.95, .47, 1.99, -1.87], about: "window", face: "calm", does: "rain",
    say: ["A moon, some trees, and one house with the light on. I've never seen who lives there.", "Night. Always night. Best weather there is.", "That house outside my window. The light went on tonight. It's never on."] },
  { name: "Her bed", hint: "The cat takes the middle", box: [-2.42, .15, -1.80, -1.0, .64, .15], about: "sleepmayo", face: "calm",
    say: ["In that bed, next to the cat. She takes the middle.", "My favourite place is the end of my bed. No tickets, no queue.", "Everything is under the bed. That's a system."] },
];
