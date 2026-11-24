// Demo mode provider: no key, no internet. Writes a story from templates using the same
// approved content, so the whole flow (safety checks, retrieval, labels) can be shown offline.
// Stories are clearly labelled "Demo mode" in the app.

function toSecondPerson(win) {
  let s = String(win).trim().replace(/[.!?]+$/, "");
  const swaps = [
    [/\bI am\b/g, "you are"], [/\bI'm\b/gi, "you're"], [/\bI was\b/g, "you were"], [/\bI've\b/gi, "you've"], [/\bI'd\b/gi, "you'd"],
    [/\bI'll\b/gi, "you'll"], [/\bmyself\b/gi, "yourself"], [/\bmy\b/gi, "your"], [/\bmine\b/gi, "yours"], [/\bme\b/gi, "you"], [/\bI\b/g, "you"],
  ];
  for (const [re, rep] of swaps) s = s.replace(re, rep);
  return s.charAt(0).toLowerCase() + s.slice(1);
}

const OPENINGS = {
  courage: "The storm had been loud inside you for days, the kind of noise nobody else can hear.",
  patience: "Some victories arrive slowly, the way a sky clears one cloud at a time.",
  "going-back": "There are things we put down along the way and forget we ever carried.",
  kindness: "Kindness is often the quietest thing in a room, and the strongest.",
  belonging: "Every circle grows a little warmer when someone steps into it.",
  growth: "Growing rarely looks like a leap. Mostly it looks like one small step, then another.",
};

function storyFrom({ text, theme, world, proverb, voiceId }) {
  const win = toSecondPerson(text);
  const opening = OPENINGS[theme.id] || OPENINGS.courage;
  const middle = {
    courage: "The storm inside you did not disappear. You simply stepped through it, one small breath at a time.",
    patience: "Like the statue, you stayed steady while the wind passed, and you waited for your moment.",
    "going-back": "You went back for something that was always yours, and you picked it up again.",
    kindness: "It did not need an audience. Real kindness rarely does.",
    belonging: "And the circle made room for you, the way it always does for quiet strength.",
    growth: "One beat, then another, like a steady drum keeping time.",
  }[theme.id] || "You stayed with it, and the moment became yours.";
  const body = [
    opening,
    /^you\b/.test(win) ? `Then, quietly, ${win}.`
      : win.includes(":") ? `Then something quiet happened. ${win.charAt(0).toUpperCase()}${win.slice(1)}.`
      : `Then something quiet happened: ${win}.`,
    "Maybe nobody clapped. Maybe the world kept moving as if nothing had changed. But something did change.",
    middle,
    "This is what a quiet win looks like: small to everyone else, enormous to the one who earned it. Hold onto it. It is proof of the strength you already carry.",
  ].join(" ");
  const story = voiceId === "letter" ? `Dear quiet one, ${body.charAt(0).toLowerCase()}${body.slice(1)}` : body;
  const titles = { courage: "The Step Through the Storm", patience: "When the Sky Clears", "going-back": "What You Went Back For",
    kindness: "The Quietest Strength", belonging: "A Warmer Circle", growth: "One Small Step" };
  return {
    title: titles[theme.id] || "Your Quiet Win",
    story,
    proverb_link: proverb ? `Like ${proverb.title.split(" (")[0]}, your quiet win is a reminder that ${proverb.lesson || "small steps matter"}.` : "",
  };
}

async function generate({ meta }) {
  const out = storyFrom(meta);
  const text = JSON.stringify(out);
  return { text, blocked: false, model: "demo-template", usage: { input: 0, output: 0 } };
}

module.exports = { name: "mock", generate, toSecondPerson, storyFrom };
