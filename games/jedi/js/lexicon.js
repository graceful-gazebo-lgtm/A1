// Lexicon words. In the story, write [[word]] to make it tappable.
// Found words are saved to the hub (Hub.state().lexicon) for the Lexicon screen.
export const LEXICON = {
  remote: 'A floating training ball that zaps at you so you can practice blocking.',
  ancient: 'Very, very old. From thousands of years ago.',
  fearsome: 'Scary and powerful. Something that makes others afraid.',
  apprentice: 'A student who learns a skill by working with a master.',
  amplify: 'To make something stronger or louder.',
  archive: 'A place where old records and writings are kept safe.',
  sentinel: 'A guard who keeps watch.',
  coordinates: 'Numbers that tell you exactly where something is.',
  convoy: 'A group of ships or vehicles traveling together for safety.',
  mercy: 'Being kind to someone when you could have been harsh.',
  temptation: 'Wanting to do something you know you should not do.',
  serene: 'Calm and peaceful.',
  reckless: 'Doing things without thinking about danger.',
  loyal: 'Staying true to your friends, even when it is hard.',
  cunning: 'Clever at tricking people.',
  vigilant: 'Always watching carefully for danger.',
  treacherous: 'Dangerous, or likely to betray you.',
  relic: 'An old object from long ago that is important.',
  decipher: 'To figure out the meaning of a code or hard writing.'
};

export function noteWord(word) {
  const def = LEXICON[word.toLowerCase()];
  if (!def || !window.Hub) return;
  Hub.update((s) => { s.lexicon = s.lexicon || {}; if (!s.lexicon[word]) s.lexicon[word] = { def, game: 'jedi', at: Date.now() }; });
}
