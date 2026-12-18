// Circus Maximus: all game content (circuits, events, rivals, story, facts, words, puzzles).
// Reading level: strong grade 2-4 reader. Under ~120 words per story screen.

export const FACTIONS = [
  { id: 'reds', name: 'Reds', color: '#c43c2c', light: '#ff8a7a' },
  { id: 'blues', name: 'Blues', color: '#2f6fb0', light: '#8fc0ff' },
  { id: 'greens', name: 'Greens', color: '#2f8f4e', light: '#8fe0a8' },
  { id: 'whites', name: 'Whites', color: '#e9e2d0', light: '#ffffff' }
];
export const faction = (id) => FACTIONS.find((f) => f.id === id) || FACTIONS[0];
// Brutus drives for the champion Greens, or the Blues if Avi picks Greens (decision R9).
export const brutusFaction = (mine) => (mine === 'greens' ? 'blues' : 'greens');

// Horses (stats 1-5). Market horses are bought in the hub wardrobe's Stable tab.
export const HORSES = {
  starter_a: { name: 'Starter 1', coat: '#8a5a32', mane: '#3a2414', spd: 2, sta: 3, han: 4, starter: true },
  starter_b: { name: 'Starter 2', coat: '#a8a29a', mane: '#e8e4dc', spd: 2, sta: 3, han: 4, starter: true },
  gift_a: { name: 'Victor', coat: '#5a3a24', mane: '#1c1410', spd: 3, sta: 3, han: 3, gift: true, desc: 'A gift from your faction' },
  gift_b: { name: 'Fortuna', coat: '#c8a070', mane: '#f4efe6', spd: 3, sta: 3, han: 3, gift: true, desc: 'A gift from your faction' },
  fig: { name: 'Fig', coat: '#a0522d', mane: '#6b2f14', spd: 3, sta: 3, han: 3, desc: 'Chestnut mare, cheerful, hums' },
  rascal: { name: 'Rascal', coat: '#c8a070', mane: '#3a2414', spd: 3, sta: 3, han: 5, small: true, desc: 'Tiny pony with huge confidence' },
  olive: { name: 'Olive', coat: '#b8b4ac', mane: '#6a6660', spd: 2, sta: 5, han: 4, desc: 'Dappled grey, calm, never tires' },
  celer: { name: 'Celer', coat: '#96562a', mane: '#1c1410', spd: 4, sta: 2, han: 3, desc: 'Lean bay, impatient' },
  ajax: { name: 'Ajax', coat: '#2a2624', mane: '#111', spd: 4, sta: 4, han: 2, big: true, desc: 'Big black stallion, a show-off' },
  comet: { name: 'Comet', coat: '#e0b86a', mane: '#fff4dc', spd: 5, sta: 2, han: 3, desc: 'Palomino, fast but scatterbrained' },
  senator: { name: 'Senator', coat: '#4a2a18', mane: '#0e0a08', spd: 4, sta: 4, han: 4, desc: 'Stately bay, acts like he is in charge' },
  aurelia: { name: 'Aurelia', coat: '#7a4426', mane: '#2a1a10', spd: 5, sta: 5, han: 4, blaze: true, desc: 'Bay mare with a white blaze, the best horse in Rome' }
};
export const MARKET = ['fig', 'rascal', 'olive', 'celer', 'ajax', 'comet', 'senator', 'aurelia'];
export const NAME_IDEAS = ['Biscuit', 'Porridge', 'Noodle', 'Pickle', 'Waffles', 'Sir Neighs-a-Lot', 'Thunderhooves', 'Meatball', 'Turnip', 'Captain Carrot', 'Sprinkles', 'Mr. Wobbles'];

// Rival drivers. skill: 0..1 within the circuit's speed band. Seven silly rivals plus Brutus (decision R7).
export const RIVALS = {
  brutus: { name: 'Brutus Maximus Pompous', short: 'Brutus', skill: 1.0, skin: '#e0a878', hair: '#1c1410', hairStyle: 'curly', laurel: true, portrait: 'assets/brutus.jpg', coat: '#2a2624' },
  crumbus: { name: 'Crumbus the baker’s son', short: 'Crumbus', skill: 0.25, skin: '#f2c48d', hair: '#d9a441', hairStyle: 'mop', coat: '#c8a070', faction: 'whites' },
  grumpia: { name: 'Grumpia the goat farmer', short: 'Grumpia', skill: 0.4, skin: '#d9a066', hair: '#5a3a22', hairStyle: 'short', coat: '#8a5a32', faction: 'blues' },
  fabius: { name: 'Fabius Fumblefoot', short: 'Fabius', skill: 0.3, skin: '#ffdbb8', hair: '#c4512a', hairStyle: 'spiky', coat: '#a8a29a', faction: 'reds' },
  pompilia: { name: 'Pompilia Pebblesworth', short: 'Pompilia', skill: 0.7, skin: '#f2c48d', hair: '#1c1410', hairStyle: 'curly', coat: '#e0b86a', faction: 'whites' },
  septimus: { name: 'Septimus Snoozius', short: 'Septimus', skill: 0.5, skin: '#b97a47', hair: '#1c1410', hairStyle: 'short', coat: '#5a3a24', faction: 'blues' },
  tiberius: { name: 'Tiberius Tumbleweed', short: 'Tiberius', skill: 0.8, skin: '#d9a066', hair: '#8a5a2b', hairStyle: 'spiky', coat: '#7a4a2a', faction: 'reds' },
  gaius: { name: 'Gaius Gigglus', short: 'Gaius', skill: 0.6, skin: '#8d5a33', hair: '#1c1410', hairStyle: 'curly', coat: '#b8b4ac', faction: 'whites' },
  lucius: { name: 'Old Lucius', short: 'Lucius', skill: 0.5, skin: '#e8b090', hair: '#e8e4dc', hairStyle: 'short', portrait: 'assets/lucius.jpg', coat: '#a8a29a', faction: 'reds' },
  diocles: { name: 'The ghost of Diocles', short: 'Diocles', skill: 1.25, skin: '#bfe6ff', hair: '#e6f6ff', hairStyle: 'short', ghost: true, coat: '#dff2ff' }
};

// Arenas: track size, look and hazards. Lap = 2*L + 2*PI*R metres along the centre line.
export const ARENAS = {
  village: { name: 'Village Games', L: 90, R: 18, W: 14, time: 'noon', wall: 'fence' },
  alexandria: { name: 'Alexandria', L: 110, R: 20, W: 14, time: 'afternoon', wall: 'stone' },
  antioch: { name: 'Antioch', L: 120, R: 20, W: 14, time: 'night', wall: 'stone' },
  rome: { name: 'Circus Maximus', L: 140, R: 22, W: 15, time: 'golden', wall: 'marble' }
};

// Rival speed: mostly relative to Avi's own team, partly to the team we expect him to have by then,
// so upgrades help without ever making a circuit impossible. REL = [slowest, Brutus] as a share of that speed.
export const REL = { village: [0.84, 0.93], alexandria: [0.85, 0.94], antioch: [0.86, 0.95], rome: [0.87, 0.965] };
export const ANCHOR = { village: 16.6, alexandria: 17.3, antioch: 18.2, rome: 19.0 };
// Julian, Dec 18: too easy to win with Urge. From the Village Cup on the rivals run a little faster (medium at the
// Village Cup, a bit harder after). Losing still eases them 3% a time (sim help), so Avi cannot get stuck.
// Later the same day: the old Alexandria level is about right for the Village Cup, and Alexandria itself only just slightly up.
export const TOUGH = { village: 1.035, alexandria: 1.02, antioch: 1.03, rome: 1.03 };
export const tough = (ev) => (ev.type === 'lesson' || ev.id === 'legend' || ev.id === 'free' || (ev.arena === 'village' && ev.id !== 'v4')) ? 1 : (TOUGH[ev.arena] || 1) * (ev.hard || 1);
export function rivalBase(arena, skill, playerBase) {
  const [a, b] = REL[arena], rel = a + (b - a) * skill;
  return 0.7 * playerBase * rel + 0.3 * ANCHOR[arena] * rel;
}

// Events. type: lesson | race | trial | challenge | grudge | cup | champ
// tiers = bronze, silver, gold thresholds (1, 2, 3 stars). Races give stars by place (decision R31).
export const CIRCUITS = [
  {
    id: 'village', name: 'Village Games', arena: 'village', starsNeeded: 0, accent: '#d9a441',
    blurb: 'A dusty town track at midday. Watch out for chickens!',
    events: [
      { id: 'v1', type: 'lesson', skill: 'steer', title: 'First Reins', laps: 2, goal: { kind: 'wreaths', total: 10, tiers: [8, 9, 10] },
        how: 'Steer along the golden line and collect the laurel wreaths. You need 8 of 10.' },
      { id: 'v2', type: 'race', title: 'Village Dash', laps: 2, rivals: ['crumbus', 'fabius', 'grumpia'], how: 'Your first real race. Finish in the top 3 to pass.' },
      { id: 'v3', type: 'trial', title: 'Lucius’s Old Record', laps: 2, par: 1.0, how: 'Race alone against the ghost of Lucius’s record. Beat the bronze time to pass.' },
      { id: 'v4', type: 'cup', title: 'Village Cup', laps: 3, rivals: ['crumbus', 'grumpia', 'brutus'], how: 'Brutus has come to show off. Finish in the top 3 to win your way to Alexandria.' }
    ]
  },
  {
    id: 'alexandria', name: 'Alexandria', arena: 'alexandria', starsNeeded: 5, accent: '#3fb8c8',
    blurb: 'A seaside hippodrome with a great lighthouse. Sand patches slow you down.',
    events: [
      { id: 'a1', type: 'lesson', skill: 'draft', title: 'Slipstream', laps: 2, rivals: ['lucius'], goal: { kind: 'draft', tiers: [6, 9, 12] },
        how: 'Stay close behind Lucius to ride in his slipstream. Your stamina refills fast there.' },
      { id: 'a2', type: 'race', title: 'Harbour Race', laps: 3, rivals: ['septimus', 'fabius', 'pompilia'], sand: true, how: 'Sand patches shimmer on the track. Steer around them.' },
      // Julian, Dec 18: the cone-gate challenge was too hard to drive, so this is a normal race against two rivals,
      // a touch harder than the Harbour Race, with a cluttered track.
      { id: 'a3', type: 'race', title: 'Crowded Quay', laps: 3, rivals: ['pompilia', 'septimus'], wind: true, debris: true, hard: 1.01,
        how: 'A ship has just unloaded and crates, barrels and baskets are all over the track. Steer round them, mind the sea wind, and finish in the top 2 to pass.' },
      { id: 'a4', type: 'cup', title: 'Lighthouse Cup', laps: 4, rivals: ['pompilia', 'septimus', 'brutus'], wind: true, sand: true, hard: 1.02, how: 'Brutus again. Top 3 takes you to Antioch.' }
    ]
  },
  {
    id: 'antioch', name: 'Antioch', arena: 'antioch', starsNeeded: 12, accent: '#9b7bff', quadriga: true,
    blurb: 'A grand stone circus at night, lit by lanterns.',
    events: [
      { id: 'n1', type: 'lesson', skill: 'inside', title: 'Inside Line', laps: 3, goal: { kind: 'inside', total: 6, tiers: [4, 5, 6] },
        how: 'Take every turning post tight. Drive over the glowing marks close to the post, but don’t scrape it!' },
      { id: 'n2', type: 'race', title: 'Lantern Race', laps: 4, rivals: ['gaius', 'septimus', 'pompilia'], how: 'Your first race with four horses. They are fast!' },
      { id: 'n3', type: 'grudge', title: 'Grudge in the Rain', laps: 3, rivals: ['tiberius'], rain: true, how: 'Tiberius says your horses are slowpokes. Beat him one on one.' },
      { id: 'n4', type: 'cup', title: 'Antioch Cup', laps: 5, rivals: ['tiberius', 'gaius', 'brutus'], debris: true, how: 'Lost wheels and baskets lie on the track. Top 3 takes you to Rome!' }
    ]
  },
  {
    id: 'rome', name: 'Rome', arena: 'rome', starsNeeded: 20, accent: '#e8c04a', quadriga: true,
    blurb: 'The Circus Maximus. The emperor is watching.',
    events: [
      { id: 'r1', type: 'lesson', skill: 'burst', title: 'Last-Lap Burst', laps: 2, par: 1.0, goal: { kind: 'time' },
        how: 'On the last lap, tap the Burst button for a big sprint. Beat the target time.' },
      { id: 'r2', type: 'champ', title: 'Championship race 1', laps: 4, round: 1, rivals: ['pompilia', 'tiberius', 'brutus'], how: 'The Championship of Rome begins. Every place earns points.' },
      { id: 'r3', type: 'champ', title: 'Championship race 2', laps: 5, round: 2, rivals: ['gaius', 'tiberius', 'brutus'], debris: true, how: 'Debris on the track. Keep collecting points.' },
      { id: 'r4', type: 'champ', title: 'The Emperor’s Cup', laps: 7, round: 3, double: true, rivals: ['pompilia', 'tiberius', 'brutus'],
        how: 'Seven laps, with the full egg and dolphin counter. Double points! This race usually decides the champion.' }
    ]
  }
];
export const ALL_EVENTS = CIRCUITS.flatMap((c, ci) => c.events.map((e, ei) => Object.assign({ circuit: c.id, ci, ei, arena: c.arena }, e)));
export const eventById = (id) => ALL_EVENTS.find((e) => e.id === id);
export const LEGEND = { id: 'legend', type: 'grudge', title: 'The Legend Race', laps: 5, rivals: ['diocles'], arena: 'rome', night: true, circuit: 'rome', ci: 3,
  how: 'A night race in the empty Circus Maximus against the ghost of Diocles, the greatest charioteer who ever lived.' };

export const POINTS = [5, 3, 2, 1]; // championship points by place; the Emperor's Cup doubles them
export const GEMS = { place: [20, 12, 8, 3], pass: 10, star: 5, champion: 30, legend: 20 };

export const TYPE_LABEL = { lesson: 'Lesson', race: 'Race', trial: 'Time trial', challenge: 'Skill challenge', grudge: 'Grudge match', cup: 'Cup', champ: 'Championship' };

// ---------- Words (tap to see the meaning) ----------
export const WORDS = {
  auriga: { say: 'ow-REE-gah', mean: 'A chariot driver. That’s you!' },
  biga: { say: 'BEE-gah', mean: 'A chariot pulled by two horses.' },
  quadriga: { say: 'kwah-DREE-gah', mean: 'A chariot pulled by four horses.' },
  spina: { say: 'SPEE-nah', mean: 'The long wall down the middle of the track.' },
  meta: { say: 'MAY-tah', mean: 'The turning post at each end of the spina. More than one are called metae.' },
  mappa: { say: 'MAH-pah', mean: 'The white cloth dropped to start the race.' },
  faction: { say: 'FAK-shun', mean: 'A racing team, like the Reds or the Blues.' },
  naufragium: { say: 'now-FRAH-gee-um', mean: '“Shipwreck”: what Romans called a chariot crash.' },
  carceres: { say: 'KAR-keh-rays', mean: 'The starting gates where chariots wait for the race to begin.' },
  hippodrome: { say: 'HIP-oh-drome', mean: 'A Greek word for a horse-racing track. Hippos means horse!' },
  slipstream: { say: 'SLIP-streem', mean: 'The calm pocket of air right behind a moving chariot.' },
  emperor: { say: 'EM-per-or', mean: 'The ruler of the whole Roman Empire.' },
  sesterce: { say: 'SES-turse', mean: 'A Roman coin. Champions won millions of them!' },
  pompous: { say: 'POM-pus', mean: 'Acting very proud and important, like a puffed-up peacock.' },
  legendary: { say: 'LEJ-en-dair-ee', mean: 'So famous that people tell stories about you for hundreds of years.' }
};

// ---------- Fact cards (loading screens) ----------
export const FACTS = [
  'Romans counted laps with seven big eggs and seven bronze dolphins on the spina. One tipped down each lap.',
  'The best charioteer ever, Diocles, won 1,462 races. He became one of the richest people in Rome.',
  'A race in the Circus Maximus was seven laps long, about 5 kilometres, and took around eight minutes.',
  'Races started when the judge dropped a white cloth called the mappa.',
  'There were four racing teams: the Reds, the Blues, the Greens and the Whites.',
  'Romans called a chariot crash a naufragium, which means “shipwreck”.',
  'The Circus Maximus was the biggest building in the whole Roman Empire.',
  'There were twelve starting gates, and they all sprang open at the same moment.',
  'Chariots could reach about 70 kilometres an hour on the long straights.',
  'Winners got a palm branch, a bag of coins, and a lap of honour while the crowd cheered.',
  'Fans threw flowers and coins to their favourite drivers.',
  'Drivers wore a helmet and wrapped the reins around their waist, so they kept a knife to cut free in a crash.',
  'A chariot pulled by four horses was called a quadriga. Two horses made a biga.',
  'Some fans were so excited that they sniffed the horses’ dung to see if the horses had eaten well!',
  'The middle wall, the spina, was decorated with statues, shrines and a giant Egyptian obelisk.',
  'The turning posts at each end were called metae. The tight turns there were the most dangerous part.',
  'Horses from Spain and North Africa were the most prized racehorses.',
  'The emperor watched from a special box called the pulvinar.',
  'Chariots were very light, made of wood and leather, so the horses could go fast.',
  'Some races had up to twelve chariots at once. That is a lot of horses!'
];

// ---------- Story scenes ----------
// Each scene is a list of screens: {who, text, choice?}. Words in [brackets] become tap-to-define words.
// {A} and {B} are Avi's horse names; {F} is his faction; {BF} is Brutus's faction.
export const SCENES = {
  intro: [
    { who: 'lucius', text: 'Well, well. A young stable hand who can calm a nervous horse with one word? I haven’t seen that since I was a champion [auriga] myself. That’s Latin for a chariot driver. I’m Lucius. I won ninety races, or maybe nine. My memory is not what it was.' },
    { who: 'lucius', text: 'These two old horses have been waiting for someone like you. They are slow, sleepy and very fond of apples. But they are loyal. We Romans speak Latin, so I just call them “equi”, which means horses. But they deserve real names.' }
  ],
  faction: [
    { who: 'lucius', text: 'Every driver races for a [faction]. The Reds, the Blues, the Greens or the Whites. The whole crowd cheers for its colour. Which colour will you wear?' }
  ],
  v1: [
    { who: 'lucius', text: 'Before you race anyone, you must learn the reins. The arrow buttons steer. The horses run all by themselves, so you never need to push go.' },
    { who: 'lucius', text: 'See the golden line on the track? It shows the best path. Follow it and grab the laurel wreaths. Easy as pie. Well, easier than my pie.' }
  ],
  v2: [
    { who: 'lucius', text: 'Your first real race! Hold the Urge button to make {A} and {B} gallop faster. But watch the stamina bar. If it runs empty, they slow to a trot for a moment.' },
    { who: 'lucius', text: 'Let go of Urge to let them catch their breath. Racing is half speed and half patience.' }
  ],
  v4: [
    { who: 'brutus', text: 'Make way! Make way for Brutus Maximus Pompous, the greatest driver in all of Italy! I only came to this dusty little village to sign autographs.' },
    { who: 'brutus', text: 'Oh. You are racing with THOSE horses? How adorable. Try not to get lost.' },
    { who: 'lucius', text: 'Don’t mind him. He is very [pompous]. Just finish in the top three and you will be invited to Alexandria.' }
  ],
  villageDone: [
    { who: 'lucius', text: 'You did it! The Village Cup! The people here will be talking about you for weeks. And look: a real charioteer’s outfit, just your size.' },
    { who: 'lucius', text: 'The great [hippodrome] of Alexandria has invited you. Hippos is the Greek word for horse, so a hippodrome is a horse track! It is far across the sea, next to the tallest lighthouse in the world.' }
  ],
  a1: [
    { who: 'lucius', text: 'Welcome to Alexandria, the great city in Egypt! Smell that sea air. Now, a secret trick. Right behind another chariot there is a calm pocket of air called a [slipstream].' },
    { who: 'lucius', text: 'Stay close behind me. You will see wind lines, and your stamina will fill up fast. Then you can zoom past with extra energy.' }
  ],
  a1choice: [
    { who: 'lucius', text: 'A merchant offers us a deal: a bag of fresh oats for your horses, or an extra training session with me. Which do you choose?',
      choice: [{ label: 'Fresh oats (+10 Gems worth)', set: 'oats' }, { label: 'Extra training session', set: 'training' }] }
  ],
  a4: [
    { who: 'brutus', text: 'You again? I left a little present in your stable. Did your horses enjoy their “apples”?' },
    { who: 'lucius', text: 'Onions! He swapped your apples for onions! {A} and {B} have been sneezing all morning. Never mind. I have some mint leaves. They’ll be fine for the race.' }
  ],
  alexDone: [
    { who: 'lucius', text: 'The Lighthouse Cup is yours! And your faction has sent you a gift: a cape in your own colour.' },
    { who: 'lucius', text: 'Next stop, Antioch, a grand city in what is now Turkey. They race at night there, by the light of a thousand lanterns.' }
  ],
  n1: [
    { who: 'lucius', text: 'Surprise! The {F} were so proud of you, they sent two new horses: Victor and Fortuna. Now you have four. That makes your chariot a [quadriga]!' },
    { who: 'lucius', text: 'Four horses are fast, but the turning posts, the [metae], are tricky. The tightest line around the post is the shortest. Too tight and you scrape it.' }
  ],
  n3: [
    { who: 'tiberius', text: 'Ha! Look at those old horses! I’ve seen snails with more zip. I bet a sleepy turtle could beat you.' },
    { who: 'lucius', text: 'Tiberius Tumbleweed. Loud, fast, and a bit rude. It’s raining, so puddles will slow you. Show him what your team can do.' }
  ],
  n4: [
    { who: 'brutus', text: 'I hear you beat Tiberius. Well, he is no Brutus Maximus Pompous. Tonight there are lost wheels and broken baskets all over the track. I wonder who put them there?' },
    { who: 'lucius', text: 'Steer around the junk. Bumping it costs speed. Top three and we go to Rome!' }
  ],
  antiochDone: [
    { who: 'lucius', text: 'Antioch is cheering your name! There is only one place left to go. The biggest building in the whole Roman Empire.' },
    { who: 'lucius', text: 'The Circus Maximus. Two hundred thousand people. And the [emperor] himself.' }
  ],
  r1: [
    { who: 'lucius', text: 'Here we are. The Circus Maximus. The greatest driver of all, Diocles, won 1,462 races right here. When I was young I won here once. Or I dreamed it.' },
    { who: 'lucius', text: 'My last lesson. On the final lap, a Burst button appears. Tap it, and your horses give everything they have left. Save it for the end!' }
  ],
  r2: [
    { who: 'lucius', text: 'The Championship of Rome is three races. Every place earns points: 5 for first, 3 for second, 2 for third and 1 for fourth.' },
    { who: 'lucius', text: 'The last race, the Emperor’s Cup, counts double. Whoever has the most points after it is Champion of Rome.' }
  ],
  r4: [
    { who: 'brutus', text: 'So. It comes down to this. Seven laps. The whole city watching. I have never lost the Emperor’s Cup, you know. Not once.' },
    { who: 'brutus', text: '…Good luck. I mean it. A little.' },
    { who: 'lucius', text: 'The judge has the [mappa]. Watch for the cloth to drop, then tap GO. This is your moment.' }
  ],
  champion: [
    { who: 'emperor', text: 'People of Rome! I give you your new champion! Let the palm of victory and the laurel crown go to the bravest [auriga] in the empire!' },
    { who: 'lucius', text: 'Champion of Rome! I always knew it. Well, since about Tuesday. Take a lap of honour. Listen to them cheer!' }
  ],
  epilogue: [
    { who: 'lucius', text: 'The {F} held a great feast in your honour today. They have named you their champion driver. {A} and {B} got the biggest apples in Rome.' },
    { who: 'brutus', text: 'I suppose… you are quite good. Fine. Very good. Next season I will beat you, of course. But… well done, champion.' },
    { who: 'lucius', text: 'Free Race is open now. Race any track, any time. And earn every star, and I hear a ghost might come to race you at night…' }
  ],
  // ---------- short beats between races (Julian, Dec 7): rival arc, growing skill and confidence ----------
  v1Done: [
    { who: 'lucius', text: 'Look at you! Steering like you were born with reins in your hands. {A} and {B} trust you already. I can tell, because {B} only bites people she doesn’t like.' }
  ],
  v2Done: [
    { who: 'lucius', text: 'Your first real race! Did you hear the crowd? Three farmers, a goat and the baker. But they were cheering for YOU.' },
    { who: 'brutus', text: 'Hmph. I heard some stable kid won a little race against a baker’s son. How cute. Real drivers race in Rome.' }
  ],
  v3: [
    { who: 'lucius', text: 'Long ago I set the record on this track. Today you race against the glowing ghost of my old time. Don’t worry, it’s just a memory. It won’t bump you.' }
  ],
  v3Done: [
    { who: 'lucius', text: 'You beat my record! Well. It was a long time ago, and I had a sore knee. But still. Well done, young [auriga].' }
  ],
  a1Done: [
    { who: 'lucius', text: 'You stuck to me like honey! That’s the slipstream trick. Most drivers take years to learn it. You took one afternoon.' }
  ],
  a2: [
    { who: 'brutus', text: 'Oh look, the village kid crossed the sea. Mind the sand. It’s VERY slippery for beginners.' },
    { who: 'lucius', text: 'He’s worried. People don’t tease someone unless they think that someone might beat them.' }
  ],
  a2Done: [
    { who: 'lucius', text: 'The harbour crowd is chanting your name. Well, they are chanting something. I think it’s your name. Either way, they are happy!' }
  ],
  a3: [
    { who: 'lucius', text: 'Today is all about control. A ship has spilled its cargo all over the track, and the sea wind will try to push you sideways. Gentle hands, steady eyes.' }
  ],
  a3Done: [
    { who: 'lucius', text: 'Smooth as olive oil! Your hands are calmer now. When you started, you steered like you were swatting flies.' }
  ],
  a4Win: [
    { who: 'brutus', text: 'You… beat me? That can’t be right. My horses must have been tired. From all the winning. Yesterday.' },
    { who: 'brutus', text: '…Fine. That was a good race. Don’t tell anyone I said that.' }
  ],
  n1Done: [
    { who: 'lucius', text: 'Four horses, and you took every turn tight! Victor and Fortuna keep looking at {A} and {B} like, “Who is this amazing driver?”' }
  ],
  n2: [
    { who: 'lucius', text: 'Your first real race with four horses. Everything happens faster. Breathe, look ahead, and trust your team.' }
  ],
  n2Done: [
    { who: 'brutus', text: 'I watched your race. You took the second turn too wide. …What? I’m not helping. I’m just saying.' },
    { who: 'lucius', text: 'Was that… advice? From Brutus? The world is full of surprises.' }
  ],
  n3Done: [
    { who: 'tiberius', text: 'Okay, okay. Your horses are not slowpokes. They are actually… really fast. Can I pet {A}?' },
    { who: 'lucius', text: 'You won the race AND made a friend. That’s two wins in one night.' }
  ],
  n4Win: [
    { who: 'brutus', text: 'Twice. You beat me twice. Listen, the junk on the track tonight wasn’t me. I like to win fair. Mostly. Now.' }
  ],
  r1Done: [
    { who: 'lucius', text: 'That burst! The whole Circus gasped. I have taught you everything I know. Well, everything I remember. Now it’s your turn to teach ME something.' }
  ],
  r2Done: [
    { who: 'lucius', text: 'The first championship race is done. Look at the points board. Your name is up there with the best drivers in the empire!' }
  ],
  r3: [
    { who: 'brutus', text: 'Someone threw wheels and baskets on the track again. Watch the far turn. There’s a big one there. …I’m only telling you because I want to beat you properly.' }
  ],
  r3Done: [
    { who: 'lucius', text: 'Only the Emperor’s Cup left. Seven laps. Remember when you could barely steer around a chicken? Look how far you have come.' }
  ],
  podium: [
    { who: 'lucius', text: 'A place on the podium in the Circus Maximus! That is something most drivers only dream about.' },
    { who: 'lucius', text: 'The champion’s crown is still waiting for you, though. Restart the championship whenever you like and try again.' }
  ],
  nopodium: [
    { who: 'lucius', text: 'Not this time. The Championship needs a top three finish overall. Every champion lost before they won. Let’s restart the championship and go again!' }
  ],
  legendIntro: [
    { who: 'lucius', text: 'Every star! You have earned every single star. And look, down on the track, in the moonlight… a glowing chariot.' },
    { who: 'diocles', text: 'I am Diocles. I won one thousand, four hundred and sixty-two races. I have heard about you, young [auriga]. Race me, if you dare.' }
  ],
  legendWin: [
    { who: 'diocles', text: 'Remarkable. You are truly [legendary]. The Circus will remember your name forever.' }
  ]
};

// Lucius's tips, shown on the start screen after two losses in a row (the help system, no difficulty setting).
export const TIPS = [
  'Let go of Urge on the turns and hold it on the straights. Your horses will last longer.',
  'Follow the golden line around the turning posts. It is the shortest way round.',
  'Tuck in right behind another chariot to ride their slipstream, then pass them with full stamina.',
  'Tap GO the moment the white cloth drops for a flying start.',
  'Bumping other chariots slows you both. Find a gap instead.',
  'Better horses help too. You can buy horses and chariot upgrades in the hub’s Stable tab.'
];

// ---------- Lucius's puzzle wall (one per circuit, optional, +10 Gems) ----------
export const PUZZLES = [
  { id: 'p1', circuit: 0, kind: 'grid', title: 'Who lives in which stall?',
    items: ['{A}', '{B}', 'Goat'], slots: ['Stall 1', 'Stall 2', 'Stall 3'],
    clues: ['The goat does not live in Stall 1.', '{A} lives next to the goat.', '{B} lives in the stall with the biggest number.'],
    answer: [0, 2, 1] }, // item index -> slot index : {A} stall1, {B} stall3, goat stall2
  { id: 'p2', circuit: 1, kind: 'number', title: 'The apple problem',
    text: 'Each horse eats 3 apples a day. How many apples do 4 horses eat in 5 days?', answer: 60,
    hint: 'First find how many apples 4 horses eat in one day. Then think about 5 days.' },
  { id: 'p3', circuit: 2, kind: 'number', title: 'The prize purse',
    text: 'The prize purse holds 3 gold coins worth 100 sesterces each, 4 silver coins worth 10 each, and 6 bronze coins worth 1 each. How many sesterces is that?', answer: 346,
    hint: 'Gold makes the hundreds, silver makes the tens, bronze makes the ones.' },
  { id: 'p4', circuit: 3, kind: 'grid', title: 'Four drivers, four colours',
    items: ['Pompilia', 'Tiberius', 'Gaius', 'Septimus'], slots: ['Reds', 'Blues', 'Greens', 'Whites'],
    clues: ['Tiberius drives for the Reds.', 'Pompilia does not drive for the Blues or the Greens.', 'Septimus’s colour is the colour of the sea.'],
    answer: [3, 0, 2, 1] },
  { id: 'p5', circuit: 0, kind: 'number', title: 'Lucius’s hens',
    text: 'Lucius has 3 hens. Each hen lays 2 eggs every day. How many eggs do they lay in one week?', answer: 42,
    hint: 'First find how many eggs all 3 hens lay in one day. A week has 7 days.' },
  { id: 'p6', circuit: 1, kind: 'grid', title: 'Breakfast for the horses',
    items: ['{A}', '{B}', 'Thunder'], slots: ['Oats', 'Hay', 'Apples'],
    clues: ['{A} eats the food that grows on trees.', '{B} does not eat oats.', 'Thunder will not touch hay.'],
    answer: [2, 1, 0] },
  { id: 'p7', circuit: 2, kind: 'number', title: 'The painted gates',
    text: 'Antioch has 12 starting gates. A third of them are painted red. Half of the rest are painted blue. How many gates are blue?', answer: 4,
    hint: 'A third of 12 is 4, so 4 are red. How many are left? Then take half.' },
  { id: 'p8', circuit: 3, kind: 'grid', title: 'Who finished where?',
    items: ['Brutus', 'Crumbus', 'Grumpia', 'Fabius'], slots: ['1st', '2nd', '3rd', '4th'],
    clues: ['Grumpia finished right after Brutus.', 'Crumbus did not finish first or last.', 'Fabius finished ahead of Brutus.'],
    answer: [2, 1, 3, 0] }
];

// Quick lap question before some races (Warm-up band), +2 Gems.
export function lapQuestion(laps) {
  const done = 1 + Math.floor(Math.random() * (laps - 1));
  const ans = laps - done;
  return { text: `In a ${laps}-lap race, ${done} egg${done > 1 ? 's have' : ' has'} tipped down. How many laps are left?`, answer: ans, options: shuffle([ans, ans + 1, ans > 1 ? ans - 1 : ans + 2]) };
}
function shuffle(a) { a = [...new Set(a)]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
