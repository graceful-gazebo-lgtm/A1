// Voyage of the Gods: islands, story text, cards, trophies.
// Story text: [[word|definition]] makes a tappable vocabulary word.
// Pages are shown one at a time. A page with `choices` shows buttons; each choice adds its own reply line.
window.G = window.G || {};
G.games = G.games || {};

G.ISLANDS = [
  {
    id: 'delos', name: 'Delos', who: 'Apollo', char: 'apollo', game: 'lyre', x: 522, y: 515, token: 'Golden lyre string',
    howTo: 'Round 1: Apollo plays a tune, then you play it back. Round 2: read a famous tune from its letter names. Round 3: read real music notes on a staff. The strings are a real C major scale, just like the white keys on a piano.',
    rounds: ['4-note tunes', '6-note tunes', 'A whole melody, names hidden'],
    story: [
      { who: 'glaukos', text: "Delos! The island where Apollo was born. Every stone here hums a little. Hear it?" },
      { who: 'apollo', text: "Ah, a sailor with [[curious|eager to know or learn something]] eyes. I am Apollo, god of music and light. Odysseus could never carry a tune. Can you?",
        choices: [
          { label: 'I play the piano!', reply: "A pianist! Then my lyre will feel like home. Eight strings, eight notes, C to C." },
          { label: 'I can try.', reply: "Trying is the first note of every song. Listen closely." }
        ] },
      { who: 'apollo', text: "Play back what I play, and the golden string of my lyre is yours." }
    ],
    win: "Bravo! The Muses will be jealous. Take this golden string, and remember: music is just patterns that make you happy.",
    ends: 'befriended'
  },
  {
    id: 'thebes', name: 'Thebes Road', who: 'The Sphinx', char: 'sphinx', game: 'riddles', x: 375, y: 392, token: 'Riddle stone', card: 'sphinx',
    howTo: 'The Sphinx asks riddles. Tap the answer you think is right. Wrong answers just get a clue, so think it through.',
    rounds: ['5 riddles', '5 harder riddles', '5 riddle-master riddles'],
    story: [
      { who: 'glaukos', text: "Careful. That rock ahead has a lion's body, an eagle's wings and a woman's face. And it is looking at us." },
      { who: 'sphinx', text: "No one passes the road to Thebes without answering my riddles. Many have tried. Many have [[stammered|spoken with pauses and repeated sounds because of nerves]]." },
      { who: 'sphinx', text: "Are you afraid, little sailor?",
        choices: [
          { label: 'Not even a little.', reply: "Bold. I like bold. Bold is delicious. I mean... bold is interesting." },
          { label: 'A little. But I love riddles.', reply: "Honest. Honesty is rare on this road. Let us begin." }
        ] }
    ],
    win: "Hmph. You think like a lion and remember like an elephant. The road is yours. And... could you tell me another riddle sometime?",
    ends: 'befriended'
  },
  {
    id: 'helicon', name: 'Mount Helicon', who: 'Pegasus', char: 'pegasus', game: 'pegasus', x: 248, y: 335, token: 'Silver feather', card: 'pegasus',
    howTo: 'Drag left and right to steer Pegasus. Grab laurel leaves. When a sum appears, three answer clouds float up and wait for you. Take your time, then tap the right cloud to fly into it.',
    rounds: ['Sums within 20', 'Adding and taking away', 'Sums within 100'],
    story: [
      { who: 'glaukos', text: "Mount Helicon, home of the Muses. And look up! That's Pegasus, the winged horse, doing loop-the-loops." },
      { who: 'pegasus', text: "Neeeigh! A visitor! Do you want a ride? Most people fall off. It's very funny. For me." },
      { who: 'glaukos', text: "Pegasus loves riddles of numbers. The cloud gates only open for the right answer. Ready to [[soar|fly high and smoothly]]?",
        choices: [
          { label: 'Up, up and away!', reply: "Hold on to the mane. Not the wings. Never the wings." },
          { label: 'Is there a seatbelt?', reply: "A what? Just hold on to the mane." }
        ] }
    ],
    win: "You didn't fall off once! Take one of my silver feathers. When you need me, I'll be in the clouds.",
    ends: 'befriended'
  },
  {
    id: 'aeaea', name: 'Aeaea', who: 'Circe', char: 'circe', game: 'circe', x: 573, y: 178, token: 'Potion of undoing',
    howTo: 'First, use the clues to work out which sailor drank which potion. Each sailor drank just one potion: drag each bottle onto the sailor who drank it. Then pour the cure: tap vials of 100, 10 and 1 drops until you hit the exact number.',
    rounds: ['Easy clues, small cure', 'Trickier clues, bigger cure', 'Tough clues, top-up cure'],
    story: [
      { who: 'glaukos', text: "Aeaea. Circe's island. Odysseus told you about this place, remember? She turned his crew into pigs." },
      { who: 'circe', text: "Another of Odysseus's sailors! I'll be honest, that was a long time ago and I've [[mellowed|become calmer and gentler with time]]. Mostly." },
      { who: 'circe', text: "But this morning, some fishermen came for lunch and drank from my potion shelf without asking. Now they oink. Can you work out who drank what, and mix the cure?",
        choices: [
          { label: 'I love a mystery.', reply: "Excellent. Here are the clues the pigs gave me. Well, the oinks. I translated." },
          { label: 'Will I turn into a pig?', reply: "Only if you drink something. Don't drink anything." }
        ] }
    ],
    win: "Clever, clever sailor. The fishermen are fishermen again, and only a little bit muddy. Take a bottle of my Potion of Undoing. Just in case.",
    ends: 'befriended'
  },
  {
    id: 'cyclops', name: 'Cyclops Isle', who: 'Polyphemus', char: 'polyphemus', game: 'cyclops', x: 705, y: 243, token: 'Tuft of wool', card: 'polyphemus',
    howTo: 'Polyphemus pats the ground, feeling for sailors. Red squares show where he will pat next. Hide under sheep, wait if you need to, and reach the boat.',
    rounds: ['Two easy caves', 'Two trickier caves', 'Two very tricky caves'],
    story: [
      { who: 'glaukos', text: "Uh oh. This is the island of Polyphemus, the Cyclops. The one Odysseus tricked by saying his name was Nobody." },
      { who: 'polyphemus', text: "WHO GOES THERE? I smell... a SAILOR! Are you one of NOBODY'S sailors?",
        choices: [
          { label: 'Who, me? No-body.', reply: "NOBODY?! NOT AGAIN! Sheep, guard the exit! Nobody escapes this time!" },
          { label: "I'm Avi.", reply: "AVI? Never heard of you. Doesn't matter. Nobody leaves my cave!" }
        ] },
      { who: 'glaukos', text: "He can't see well, but he pats around with those huge hands. Sheep are our friends today. Stay [[stealthy|quiet and careful so no one notices you]]." }
    ],
    win: "Where did he GO? NOBODY ESCAPED AGAIN! ...Fine. Fine! I'm going back to bed.",
    ends: 'defeated'
  },
  {
    id: 'gorgon', name: "Gorgon's Isle", who: 'Medusa', char: 'medusa', game: 'medusa', x: 752, y: 330, token: 'Bronze mirror shard', card: 'medusa',
    howTo: "Medusa's stare shoots across the garden in straight lines. Tap Athena's shields to turn them, bouncing the stare until it reaches the great mirror.",
    rounds: ['Two warm-up gardens', 'Two twisty gardens', 'Two maze gardens'],
    story: [
      { who: 'glaukos', text: "Don't look directly at anything with snakes for hair. Seriously. All these statues used to be visitors." },
      { who: 'medusa', text: "Ssso. Another sightseer. Do you like my garden? I call it Ssstatues of People Who Looked." },
      { who: 'athena', text: "Avi, it's Athena. I've left my polished bronze shields in her garden. Angle them so her own stare bounces back at her. She'll freeze, but only for a hundred years or so.",
        choices: [
          { label: 'Only a hundred?', reply: "Give or take. Gorgons are very [[resilient|able to recover quickly from trouble]]." },
          { label: "Got it. Don't look.", reply: "Good. Look at the shields, never at her." }
        ] }
    ],
    win: "Ssstop! What's thaaat... is that ME? I look... rocky.  (Medusa freezes into a statue, mid-hiss, with one snake sticking its tongue out.)",
    ends: 'defeated'
  },
  {
    id: 'lerna', name: 'Lerna', who: 'The Hydra', char: 'hydra', game: 'hydra', x: 290, y: 478, token: 'Torch of Lerna', card: 'hydra',
    howTo: 'Get the Hydra down to exactly 0 heads. CLUB: knocks off 3 heads, then 1 grows back (2 fewer). SWORD: cuts off 1 head, then 2 grow back (1 more). TORCH: burns 1 head and nothing grows back, but you only have a few. Watch the sum after every swing, and save a torch for the very last head!',
    rounds: ['Small Hydras', 'Bigger Hydras', 'Huge Hydras, few moves'],
    story: [
      { who: 'glaukos', text: "The swamp of Lerna. Smells like old socks and bad decisions. That's where the Hydra lives." },
      { who: 'hydra', text: "HISS! Hiss! Hiss? Hello! Hi! Go away! (Each head says something different. They do not agree on anything.)" },
      { who: 'glaukos', text: "Cut off one head and two grow back. It's a [[conundrum|a confusing and difficult problem]]. You'll have to plan every move like a math problem.",
        choices: [
          { label: 'Math is my weapon!', reply: "Then count carefully, hero." },
          { label: 'How many heads is too many?', reply: "Any number above zero, honestly." }
        ] }
    ],
    win: "(All the heads try to escape in different directions at once, and the Hydra ties itself into a big, grumpy knot.)",
    ends: 'defeated'
  },
  {
    id: 'crete', name: 'Crete', who: 'The Minotaur', char: 'minotaur', game: 'maze', x: 500, y: 708, token: "Ariadne's thread spool", card: 'minotaur',
    howTo: "Use the arrows to walk through the Labyrinth. Ariadne's thread shows where you've been. The Minotaur takes one step after every few of your moves, so plan ahead and use ⏳ to wait. Don't let him see you down a straight corridor. Find the exit.",
    rounds: ['The outer maze', 'The middle maze', 'The heart of the Labyrinth'],
    story: [
      { who: 'ariadne', text: "Welcome to Crete. I'm Ariadne, princess of the palace. Under it is the Labyrinth, and in the Labyrinth is... my half-brother. The Minotaur." },
      { who: 'ariadne', text: "Take this ball of thread. Tie one end at the door and it will lead you home. Inside, it is easy to get [[disoriented|confused about where you are]]." },
      { who: 'minotaur', text: "(From deep below) MOOOOOO-RRRRR!",
        choices: [
          { label: 'Was that a moo?', who: 'ariadne', reply: "Please don't tell him it sounded like a moo. He's very sensitive about it." },
          { label: "Let's go.", who: 'ariadne', reply: "Stay out of his sight lines. Good luck!" }
        ] }
    ],
    win: "(The Minotaur charges into a dead end, bonks his horns, and sits down to sulk. Avi follows the thread back out into the sunshine.)",
    ends: 'defeated'
  },
  {
    id: 'strait', name: 'Strait of Messina', who: 'Scylla and Charybdis', char: 'scylla', game: 'strait', x: 622, y: 615, token: 'Whirlpool shell', card: 'scylla',
    howTo: "Tap the top, middle or bottom of the sea to change lanes. Dodge rocks and Scylla's grabbing heads (watch for the warning shadows). At the whirlpool, tap DASH when the water is calm.",
    rounds: ['A calm-ish crossing', 'A rough crossing', 'The legendary crossing'],
    story: [
      { who: 'glaukos', text: "The Strait of Messina. On one side, Scylla: six heads on long necks. On the other, Charybdis: a whirlpool that swallows the sea." },
      { who: 'scylla', text: "Ooooh, a little boat! I just want to give it a [[nibble|a tiny bite]]. Six nibbles." },
      { who: 'glaukos', text: "Odysseus said the trick is to keep moving, and to cross the whirlpool only when it's calm. Ready, captain?",
        choices: [
          { label: 'Full speed ahead!', reply: "That's the spirit. Mostly full speed. Some steering too." },
          { label: 'Can we go around?', reply: "Around is the open ocean for a month. Through it is!" }
        ] }
    ],
    win: "Scylla's heads tangle up with each other, and Charybdis burps out a seashell. You made it through!",
    ends: 'defeated'
  }
];

G.FEAST = {
  id: 'olympus', name: 'Mount Olympus', who: 'The gods', char: 'hermes', icon: '🏛️', game: 'feast', x: 308, y: 112,
  howTo: 'Each god orders a plate with two or three clues. Work out how many of each food they want and build the plate with the + and − buttons. For dessert, seat the gods so every clue is true. No timer: take your time and think!',
  rounds: ['Plates with 2 clues', 'Plates with 3 clues', 'Plates + seating plan'],
  story: [
    { who: 'hermes', text: "Make way, make way! Hermes here, messenger of the gods and tonight's party host. Avi, Athena says you've earned your seat at the feast!" },
    { who: 'athena', text: "You sailed farther than any young sailor ever has. Odysseus would be proud. But at Olympus, newcomers serve the first feast. It's [[tradition|something people have done the same way for a very long time]]." },
    { who: 'hermes', text: "The gods are picky eaters. Each one gives you clues about their order instead of just saying it. Gods love a puzzle!",
      choices: [
        { label: "Let's party!", reply: "That's the spirit! Music, please!" },
        { label: 'What does Zeus eat?', reply: "Anything with lightning sauce. He'll tell you." }
      ] }
  ],
  win: "The gods cheer! Zeus places a laurel crown on your head, Apollo plays your favorite tune, and everyone dances, even the Sphinx.",
  ends: 'feast'
};

G.BONUS = {
  id: 'underworld', name: 'Underworld Gate', who: 'Cerberus', char: 'cerberus', game: 'lullaby', x: 222, y: 580, token: 'Spiked collar', card: 'cerberus',
  howTo: 'Each of the three heads wants its own lullaby. Round 1: listen and play it back. Round 2: read it from letter names. Round 3: read it from notes on a staff. When all three heads are asleep, you win.',
  rounds: ['One sleepy head', 'Two sleepy heads', 'All three heads'],
  story: [
    { who: 'glaukos', text: "The gate to the Underworld. Guarded by Cerberus, a three-headed dog the size of a house." },
    { who: 'cerberus', text: "WOOF! Woof! woof? (Big head, medium head, small head.)" },
    { who: 'apollo', text: "Psst, Avi. Remember my lyre? Every dog loves a [[lullaby|a soft, gentle song to help someone fall asleep]]. Even this one.",
      choices: [
        { label: 'Good boy?', who: 'cerberus', reply: "WOOF. (He wags his tail so hard the gate rattles.)" },
        { label: 'Time for bed, doggies.', who: 'cerberus', reply: "Three huge yawns. Three tails thump. Play softly..." }
      ] }
  ],
  win: "Zzzzz. Zzzzz. zzz. All three heads are fast asleep, and one is snoring in harmony.",
  ends: 'befriended'
};

G.INTRO = [
  { who: 'narrator', bg: 'ithaca', text: "Ithaca, a rocky island in the wine-dark sea. Avi was the youngest sailor on Odysseus's ship, and he heard every one of Odysseus's stories. Twice." },
  { who: 'odysseus', bg: 'ithaca', text: "Avi! My adventuring days are done. My knees creak louder than my ship. But yours are just beginning. I want you to have my old boat." },
  { who: 'narrator', bg: 'ithaca', text: "The boat was small. It leaked, a little. Avi loved it [[immediately|right away, at once]]." },
  { who: 'athena', bg: 'ithaca', text: "Young sailor! I am Athena, goddess of wisdom. I looked after Odysseus for twenty years. Now I'd like to see what YOU can do." },
  { who: 'athena', bg: 'ithaca', text: "Sail to nine islands. Face the god or creature on each, and win its token. Bring all nine to Mount Olympus, and you'll earn a seat at the Feast of the Gods." },
  { who: 'glaukos', bg: 'ithaca', text: "And I'm Glaukos, Athena's owl. I'm coming too. Someone has to make sure you don't sail into a cliff. Also, I get seasick, so no loop-the-loops.",
    choices: [
      { label: "Let's sail!", reply: "Anchors up! First stop: Delos." },
      { label: 'Do owls get seasick?', reply: "This one does. Next question. First stop: Delos!" }
    ] }
];

G.ENDING = [
  { who: 'narrator', bg: 'olympus', text: "That night, Avi sat at the Feast of the Gods with a laurel crown on his head and Glaukos nibbling crumbs on his shoulder." },
  { who: 'hermes', bg: 'olympus', text: "And now, our special guests! Avi, I think you know everybody. Please keep your fingers away from the Hydra." },
  { who: 'athena', bg: 'olympus', text: "Odysseus was clever. But you, Avi, are clever AND kind. That is rarer than ambrosia." },
  { who: 'narrator', bg: 'olympus', text: "Far away, under the earth, a very large dog was having a very loud dream. Maybe it was time for one more voyage..." }
];

// Everyone Avi met comes to the feast and remembers the answer he picked on their island (S.picks[island] = 0 or 1).
// picks[0] and picks[1] follow the two story choices; any is used when no answer was saved (games started before this).
G.GUESTS = [
  { from: 'delos',
    picks: [
      [{ who: 'apollo', text: "There's my pianist! Tonight I'll play the melody and you play the chords. The Muses are already fighting over the front row." }],
      [{ who: 'apollo', text: "You said, 'I can try.' Remember? And trying was the first note. Listen to you now. You're the whole song!" }]
    ],
    any: [{ who: 'apollo', text: "My favorite sailor! Sit by me. The Muses want to hear you play, and they never stop talking for anybody." }] },
  { from: 'thebes',
    picks: [
      [{ who: 'sphinx', text: "You told me you were not afraid. Not even a little. ...I was. No one had ever answered them all before." }],
      [{ who: 'sphinx', text: "You told me you were a little afraid, and then you did it anyway. That is the answer to the hardest riddle I know." }]
    ],
    any: [{ who: 'sphinx', text: "A riddle for you, sailor. What wears a crown and has honey cake on its nose? ...Go and find a mirror." }] },
  { from: 'helicon',
    picks: [
      [{ who: 'pegasus', text: "Neeeigh! Up, up and away! One more ride after dessert? I only do loop-the-loops on a full stomach. YOUR full stomach." }],
      [{ who: 'pegasus', text: "Neeeigh! Look, I made you a seatbelt! It's a string of figs. Please don't eat it while we're flying." }]
    ],
    any: [{ who: 'pegasus', text: "Neeeigh! You're the one who didn't fall off! I've told everyone. They don't believe me." }] },
  { from: 'aeaea',
    picks: [
      [{ who: 'circe', text: "You love a mystery? Here's one. Somebody has eaten my last honey cake. My only clue is the crumbs on your chin." }],
      [{ who: 'circe', text: "Drink up, dear! It's only grape juice, and it will not turn you into a pig. I'm almost sure." }]
    ],
    any: [{ who: 'circe', text: "The fishermen say hello. One of them still oinks when he laughs. I think he does it on purpose." }] },
  { from: 'cyclops',
    picks: [
      [{ who: 'polyphemus', text: "Excuse me. Is this seat taken?" }, { who: 'glaukos', text: "Nobody is sitting there." }, { who: 'polyphemus', text: "NOBODY?! WHERE?! WHERE IS HE?!" }],
      [{ who: 'polyphemus', text: "AVI! I remember you! You told me your REAL name. Nobody ever does that!" }, { who: 'glaukos', text: "Oh dear. Here we go again." }, { who: 'polyphemus', text: "NOBODY?! WHERE?!" }]
    ],
    any: [{ who: 'polyphemus', text: "Excuse me. Is this seat taken?" }, { who: 'glaukos', text: "Nobody is sitting there." }, { who: 'polyphemus', text: "NOBODY?! WHERE?! WHERE IS HE?!" }] },
  { from: 'gorgon',
    picks: [
      [{ who: 'glaukos', text: "The gods carried Medusa's statue in, so she wouldn't miss the party. Don't worry. She's facing the wall." }, { who: 'medusa', text: "Only a hundred yearsss, you said. Ssso ssave me some cake. I'll be hungry." }],
      [{ who: 'glaukos', text: "The gods carried Medusa's statue in, so she wouldn't miss the party. Don't worry. She's facing the wall." }, { who: 'medusa', text: "You never looked at me. Not once. How rude. ...And how sssmart." }]
    ],
    any: [{ who: 'glaukos', text: "The gods carried Medusa's statue in, so she wouldn't miss the party. Don't worry. She's facing the wall." }, { who: 'medusa', text: "Sssomebody has hung a napkin on my best snake. I can feel it." }] },
  { from: 'lerna',
    picks: [
      [{ who: 'hydra', text: "It's the math boy! Seven heads, three figs each. That's twenty-one! Twenty! No, twenty-one! (They still don't agree on anything.)" }],
      [{ who: 'hydra', text: "You asked how many heads is too many. We've been talking about it. One! None! Eight! Him! (They still don't agree on anything.)" }]
    ],
    any: [{ who: 'hydra', text: "I want figs! I want olives! I want HIS olives! (They still don't agree on anything.)" }] },
  { from: 'crete',
    picks: [
      [{ who: 'minotaur', text: "Avi. My sister told me you asked if that was a moo. ...Was it a good one? I've been practicing." }],
      [{ who: 'minotaur', text: "MOOO-RRR! I got out of the Labyrinth all by myself! I followed the smell of cheese pie." }]
    ],
    any: [{ who: 'minotaur', text: "MOOO-RRR! I got out of the Labyrinth all by myself! I followed the smell of cheese pie." }] },
  { from: 'strait',
    picks: [
      [{ who: 'scylla', text: "Ooooh, it's Captain Full Speed! Are you going to finish that bread? We'd only take a nibble. Six nibbles." }],
      [{ who: 'scylla', text: "You wanted to go around us! But then who would have visited? Pass the bread, please. Just a nibble. Six nibbles." }]
    ],
    any: [{ who: 'scylla', text: "Ooooh, the little boat boy! Are you going to finish that bread? We'd only take a nibble. Six nibbles." }] }
];
// The ending = the feast opens, each guest says hello, then Athena and the last page.
G.endingPages = (picks) => {
  const guests = [];
  G.GUESTS.forEach((g) => (g.picks[(picks || {})[g.from]] || g.any).forEach((p) => guests.push(Object.assign({ bg: 'olympus' }, p))));
  return [...G.ENDING.slice(0, 2), ...guests, ...G.ENDING.slice(2)];
};

// Characters: id -> display name and placeholder look.
G.CHARS = {
  narrator: { name: '', emoji: '📜', color: '#5b4a3a' },
  avi: { name: 'Avi', emoji: '🧒', color: '#2a7ab0' },
  glaukos: { name: 'Glaukos', emoji: '🦉', color: '#8a6d4b' },
  odysseus: { name: 'Odysseus', emoji: '🧔', color: '#7a5a3a' },
  athena: { name: 'Athena', emoji: '🛡️', color: '#5a6fa8' },
  apollo: { name: 'Apollo', emoji: '☀️', color: '#e0a526' },
  sphinx: { name: 'The Sphinx', emoji: '🦁', color: '#c48a3a' },
  pegasus: { name: 'Pegasus', emoji: '🪽', color: '#9fb8d8' },
  circe: { name: 'Circe', emoji: '🧪', color: '#7a4fa0' },
  polyphemus: { name: 'Polyphemus', emoji: '👁️', color: '#8a7a5a' },
  medusa: { name: 'Medusa', emoji: '🐍', color: '#4f8a5a' },
  hydra: { name: 'The Hydra', emoji: '🐉', color: '#3f7a4a' },
  ariadne: { name: 'Ariadne', emoji: '🧶', color: '#b0506a' },
  minotaur: { name: 'The Minotaur', emoji: '🐂', color: '#7a3f2a' },
  scylla: { name: 'Scylla', emoji: '🐙', color: '#6a3f7a' },
  hermes: { name: 'Hermes', emoji: '👟', color: '#3fa0a0' },
  cerberus: { name: 'Cerberus', emoji: '🐕', color: '#3a3040' },
  poseidon: { name: 'Poseidon', emoji: '🔱', color: '#2a6a9a' }
};

// Book of Beasts: 10 cards.
G.CARDS = [
  { id: 'sphinx', name: 'The Sphinx', say: 'SFINKS', from: 'thebes', stats: { strength: 7, wisdom: 10, sneakiness: 5 },
    facts: ['She had the body of a lion, the wings of an eagle and the head of a woman.', 'In the myth, she guarded the road to Thebes and asked travelers a riddle.', 'The hero Oedipus solved her riddle: what walks on four legs, then two, then three? A person (crawling baby, adult, old person with a cane).'],
    note: "She pretended she wasn't impressed. She was SO impressed." },
  { id: 'pegasus', name: 'Pegasus', say: 'PEG-uh-sus', from: 'helicon', stats: { strength: 6, wisdom: 6, sneakiness: 4 },
    facts: ['Pegasus was a winged horse, white as a cloud.', 'Myths say a spring of water burst out on Mount Helicon where his hoof struck the ground.', 'Zeus turned Pegasus into a group of stars. You can still find the constellation Pegasus in the autumn sky.'],
    note: 'Best ride ever. Nine out of ten. One point off for the loop-the-loop.' },
  { id: 'polyphemus', name: 'Polyphemus', say: 'pol-ee-FEE-mus', from: 'cyclops', stats: { strength: 10, wisdom: 2, sneakiness: 1 },
    facts: ['Polyphemus was a Cyclops, a giant with one eye in the middle of his forehead.', 'He was a son of Poseidon, god of the sea, and kept sheep in a cave.', 'Odysseus escaped his cave by hiding his men under the bellies of the sheep.'],
    note: 'Fooled by the sheep trick. Twice. Same family!' },
  { id: 'medusa', name: 'Medusa', say: 'meh-DOO-sah', from: 'gorgon', stats: { strength: 6, wisdom: 7, sneakiness: 8 },
    facts: ['Medusa was a Gorgon, with living snakes instead of hair.', 'Anyone who looked straight at her face was turned to stone.', 'The hero Perseus used a polished shield as a mirror, so he never had to look at her directly.'],
    note: "Her snakes have names. I asked. They hissed. I'll guess Steve." },
  { id: 'hydra', name: 'The Hydra', say: 'HY-druh', from: 'lerna', stats: { strength: 9, wisdom: 3, sneakiness: 4 },
    facts: ['The Hydra was a giant water serpent with many heads that lived in the swamp of Lerna.', 'When one head was cut off, two grew back in its place.', 'Heracles beat it with help from his nephew Iolaus, who sealed each neck with a burning torch.'],
    note: 'All those heads and not one good idea between them.' },
  { id: 'minotaur', name: 'The Minotaur', say: 'MIN-oh-tor', from: 'crete', stats: { strength: 10, wisdom: 3, sneakiness: 6 },
    facts: ['The Minotaur had the body of a man and the head of a bull.', 'He lived in the Labyrinth, a maze built by the inventor Daedalus under the palace of King Minos on Crete.', 'Princess Ariadne gave the hero Theseus a ball of thread so he could find his way out.'],
    note: "I didn't say it sounded like a moo. I THOUGHT it." },
  { id: 'scylla', name: 'Scylla', say: 'SIL-uh', from: 'strait', stats: { strength: 9, wisdom: 4, sneakiness: 7 },
    facts: ['Scylla was a sea monster with six heads on long necks.', 'She lived in a cave on one side of a narrow sea strait.', 'Sailors who steered away from her drifted toward Charybdis, so they were stuck "between Scylla and Charybdis", which still means choosing between two bad options.'],
    note: 'Six heads, zero manners.' },
  { id: 'charybdis', name: 'Charybdis', say: 'kuh-RIB-dis', from: 'strait', stats: { strength: 10, wisdom: 1, sneakiness: 3 },
    facts: ['Charybdis was a sea monster that swallowed huge amounts of water three times a day.', 'Her swallowing made a giant whirlpool that could sink a ship.', 'Some people think the myth came from real whirlpools in the Strait of Messina, between Italy and Sicily.'],
    note: 'Burped out a seashell for me. I think that means we are friends now.' },
  { id: 'sirens', name: 'The Sirens', say: 'SY-renz', from: 'sail2', stats: { strength: 2, wisdom: 6, sneakiness: 10 },
    facts: ['The Sirens sang songs so beautiful that sailors steered toward them and crashed on the rocks.', 'Odysseus plugged his crew\'s ears with beeswax so they couldn\'t hear.', 'He had himself tied to the mast so he could hear the song safely.'],
    note: 'Their songs are catchy. Too catchy. I hummed one for an hour.' },
  { id: 'cerberus', name: 'Cerberus', say: 'SUR-ber-us', from: 'underworld', stats: { strength: 10, wisdom: 4, sneakiness: 2 },
    facts: ['Cerberus was a giant three-headed dog who guarded the gate of the Underworld.', 'His job was to stop the dead from leaving, not to stop the living from visiting.', 'In one myth, the musician Orpheus played his lyre so sweetly that Cerberus fell asleep.'],
    note: 'Best boy. Three times the good boy.' }
];

// Trophies (ids agreed with the hub thread).
G.TROPHIES = [
  { id: 'first_voyage', name: 'First Voyage', desc: 'Win the golden string on Delos.' },
  { id: 'riddle_master', name: 'Riddle Master', desc: 'Answer every Sphinx riddle in a round right on the first try.' },
  { id: 'cloud_rider', name: 'Cloud Rider', desc: 'Get all 3 stars with Pegasus.' },
  { id: 'potion_pro', name: 'Potion Pro', desc: 'Solve a Circe round with no wrong checks.' },
  { id: 'woolly_escape', name: 'Woolly Escape', desc: 'Get through a Cyclops round without being caught.' },
  { id: 'mirror_master', name: 'Mirror Master', desc: 'Solve a Medusa garden in the fewest shield turns.' },
  { id: 'hydra_tamer', name: 'Hydra Tamer', desc: 'Beat every Hydra in a round in the fewest moves.' },
  { id: 'thread_runner', name: 'Thread Runner', desc: 'Escape a Labyrinth without being seen.' },
  { id: 'steady_captain', name: 'Steady Captain', desc: 'Cross the strait without a single bump.' },
  { id: 'feast_of_olympus', name: 'Feast of Olympus', desc: 'Finish the feast on Olympus.' },
  { id: 'hoplite', name: 'Hoplite', desc: 'Earn 18 stars.' },
  { id: 'beast_keeper', name: 'Beast Keeper', desc: 'Collect all 10 Book of Beasts cards.' }
];

// Route order and sail runs. A leg is sailed (run) when it ends at these islands.
G.HOME = { x: 86, y: 376 }; // Ithaca on the sea map
G.ROUTE = ['delos', 'thebes', 'helicon', 'aeaea', 'cyclops', 'gorgon', 'lerna', 'crete', 'strait'];
G.SAIL_LEGS = { gorgon: 'storm', strait: 'sirens' }; // storm after the Cyclops; Sirens' sea before the strait
G.FEAST_STARS = 16;
G.GEMS = { perNewStar: 14, perReplayRound: 2, potPerIsland: 5, sailAgainMax: 5 }; // about 500 Gems for a full 3-star playthrough (hub rule)

// How-to-play cards shown before each mini-game: goal, how it works, and what each round adds.
G.BRIEF = {
  lyre: { title: "Apollo's lyre", goal: 'Play each tune on the lyre without a wrong note.',
    how: ['Tap the strings to play. They are the notes C D E F G A B C, like the white keys on a piano.', 'Tap 🔊 Hear it to listen to the tune again as often as you like.', 'A wrong note just means that tune starts over.'],
    rounds: ['Listen to Apollo, then play the same notes back.', 'Read the tune from its letter names and play it.', 'Read real notes on a music staff and play them.'] },
  riddles: { title: "The Sphinx's riddles", goal: 'Answer all of the Sphinx\'s riddles.',
    how: ['Read the riddle slowly. Every word is a clue.', 'Tap the answer you think is right.', 'A wrong answer gets you an extra clue, so keep thinking.'],
    rounds: ['Warm-up riddles.', 'Trickier riddles.', 'The Sphinx\'s hardest riddles.'] },
  pegasus: { title: 'Flying with Pegasus', goal: 'Fly through 5 clouds with the right answers.',
    how: ['A sum appears at the top. Three answer clouds float up and wait for you.', 'Take your time and work it out. Then tap the cloud with the right answer and Pegasus flies into it.', 'Drag left and right to steer and catch laurel leaves 🌿 for fun.'],
    rounds: ['Adding and taking away across a ten.', 'Bigger two-digit sums and missing numbers.', 'Hundreds, doubles, halves and times tables.'] },
  circe: { title: "Circe's potion lab", goal: 'Find out who drank which potion, then mix the cure.',
    how: ['Part 1: read the clues. Each fisherman drank exactly one potion. Drag each bottle onto the fisherman who drank it, then tap Check.', 'Part 2: the cure needs an exact number of drops. Tap the jars of 100, 10 and 1 drops until you hit the number, then pour.', 'Undo takes back your last jar.'],
    rounds: ['Easy clues and a cure under 100 drops.', 'More "did not" clues and a cure in the hundreds.', 'Tricky "neither" clues, and Circe has already poured some drops.'] },
  cyclops: { title: 'Sneak past Polyphemus', goal: 'Reach the boat ⛵ without getting patted by the Cyclops.',
    how: ['You take turns. Tap a square next to Avi to move there, or tap ⏳ to wait.', 'RED squares show where his hand will land on your next move. Do not step on red!', 'Sheep squares are always safe hiding places. Boulders block the way.'],
    rounds: ['His hand sweeps back and forth in one line.', 'One sweeping hand, but boulders block some paths.', 'Two hands sweep at once.'] },
  medusa: { title: "Medusa's garden", goal: 'Bounce Medusa\'s stare into the round mirror.',
    how: ['Her stare travels in a straight line along the green arrow.', 'Tap a shield to turn it. A shield bounces the stare around a corner.', 'When the path reaches the mirror, tap "Medusa, look here!"'],
    rounds: ['Small gardens with a couple of shields.', 'Twistier gardens. Statues block the stare.', 'Big maze gardens with many bounces.'] },
  hydra: { title: 'The Hydra of Lerna', goal: 'Get the Hydra down to exactly 0 heads.',
    how: ['CLUB: knocks off 3 heads, then 1 grows back. That is 2 fewer.', 'SWORD: cuts off 1 head, then 2 grow back. That is 1 more!', 'TORCH: burns 1 head and nothing grows back. You only have a few, and only a torch can finish the very last head.'],
    rounds: ['Small Hydras. The first swing shows you how.', 'Bigger Hydras. Plan a few swings ahead.', 'Huge Hydras, and only a few moves allowed.'] },
  maze: { title: 'The Labyrinth', goal: 'Find the way out without the Minotaur seeing you.',
    how: ['Use the arrows (or tap the next square) to walk. Ariadne\'s red thread shows where you have been.', 'The Minotaur takes one step after every few of your moves. The message counts down to his next step.', 'He can see straight down a corridor: stay off the red squares. Tap ⏳ to wait a turn.'],
    rounds: ['A small maze. He steps every 3 moves.', 'A bigger maze. He steps every 2 moves.', 'The heart of the Labyrinth.'] },
  feast: { title: 'The feast on Olympus', goal: 'Serve every god exactly what they asked for.',
    how: ['Each god gives clues about their plate. Work out how many of each food they want.', 'Use the + and − buttons to build the plate, then tap Serve.', 'If a clue is wrong it wiggles red. Fix it and serve again. There is no timer.'],
    rounds: ['Plates with 2 clues.', 'Plates with 3 clues.', 'Plates, then seating plans: put each god in a chair so every clue is true.'] },
  lullaby: { title: "Cerberus's lullaby", goal: 'Sing all three heads to sleep.',
    how: ['Each head wants its own lullaby. Play it on the lyre strings.', 'Tap 🔊 Hear it to listen again.', 'A wrong note wakes that head up, and its lullaby starts over.'],
    rounds: ['Listen, then play it back.', 'Read the lullaby from letter names.', 'Read the lullaby from notes on a staff.'] }
};
