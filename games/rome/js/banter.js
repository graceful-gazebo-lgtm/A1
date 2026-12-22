// What the other drivers shout during a race. Each line has a clip in assets/voice (see ../../voice.js).
// passed: Avi has just overtaken them. passes: they have just overtaken Avi. bump: they touched wheels.
export const BANTER = {
  brutus: {
    passed: ['My wheel is loose! It is definitely my wheel!', 'The sun was in my eyes! Both of them!', 'I am LETTING you go first. It is called manners!'],
    passes: ['Wave to the crowd, little one! Oh wait, they are waving at ME.', 'Somebody has to drive behind me. Thank you for helping!'],
    bump: ['Careful! This cape was very expensive!'],
    spin: ['Ha! Did you just lose to a farm animal?'],
    last: ['Last lap? Good. Now I shall start trying.']
  },
  tiberius: {
    passed: ['What? Where did YOU come from?', 'My horses are only resting! At full speed!'],
    passes: ['Zoom! Say hello to the snails for me!'],
    bump: ['Hey! Mind the paint!']
  },
  crumbus: { passed: ['Wait for me! I stopped to check my buns!'], passes: ['Excuse me! Hot bread coming through!'], bump: ['Ow! You squashed my lunch!'] },
  grumpia: { passed: ['Fine! Go! My goats never liked racing anyway.'], passes: ['Move over! My goats run faster than you!'], bump: ['Watch it! I have been pushed by bigger goats than you.'], goat: ['Hey! That is MY goat! Say sorry to him!'] },
  fabius: { passed: ['Good for you! I have dropped my reins. And my shoe.'], passes: ['I passed somebody? I PASSED SOMEBODY! How do I stop?'], bump: ['Sorry! Sorry! That was probably me!'] },
  pompilia: { passed: ['Very neat steering. I am writing that down.'], passes: ['Smooth hands, tight turns. Watch and learn!'], bump: ['Kindly stay in your own lane!'] },
  septimus: { passed: ['Zzz... huh? Are we racing?'], passes: ['Did I pass someone? I was having a lovely dream.'], bump: ['Wah! I am awake! I am awake!'] },
  gaius: { passed: ['Hee hee! You went whoosh! Do it again!'], passes: ['Hee hee hee! Tag! You are it!'], bump: ['Boing! Hee hee! Bumper chariots!'] },
  diocles: {
    passed: ['Well driven. I have waited a very long time for someone to do that.'],
    passes: ['I won one thousand, four hundred and sixty-two races, little one. Not by standing still.'],
    last: ['The last lap. This is where legends are made.']
  },
  // Lucius shouts from the side of the track, except when he is driving
  lucius: {
    spin: ['That chicken has raced here longer than you have!'],
    goat: ['Goats have right of way. It is an old Roman law. Probably.'],
    last: ['Last lap! Breathe. Then go!']
  }
};

const HOLD = 0.8;   // seconds a new place must last before anyone comments on it
const SPACE = 7;    // seconds between two shouts
const QUIET = 4;    // nobody talks in the first seconds after the start

// tell({who, text}) shows and speaks one line. Call tick() with the running sim, and event() for race events.
export function createBanter(tell) {
  const used = new Set(), side = {}, since = {};
  let lastAt = -99;
  function shout(sim, who, kind) {
    const t = sim.t - sim.goT;
    if (t < QUIET || t - lastAt < SPACE || sim.player.finished) return false;
    const lines = ((BANTER[who] || {})[kind] || []).filter((l) => !used.has(who + l));
    if (!lines.length) return false;
    const text = lines[Math.floor(Math.random() * lines.length)];
    used.add(who + text); lastAt = t; tell({ who, text }); return true;
  }
  const racing = (sim, who) => sim.cars.some((c) => c.id === who);
  return {
    tick(sim) {
      if (sim.phase !== 'race') return;
      const me = sim.progress(sim.player);
      sim.cars.forEach((c) => {
        if (c.isPlayer || c.finished) return;
        const ahead = sim.progress(c) > me;
        if (side[c.id] === undefined) { side[c.id] = ahead; return; }
        if (ahead === side[c.id]) { since[c.id] = null; return; }
        if (since[c.id] == null) since[c.id] = sim.t;
        if (sim.t - since[c.id] >= HOLD) { side[c.id] = ahead; since[c.id] = null; shout(sim, c.id, ahead ? 'passes' : 'passed'); }
      });
    },
    event(sim, e) {
      if (e.type === 'bump') shout(sim, e.other, 'bump');
      else if (e.type === 'spin' && e.car && e.car.isPlayer) {
        if (e.kind === 'goat') { if (!(racing(sim, 'grumpia') && shout(sim, 'grumpia', 'goat'))) shout(sim, 'lucius', 'goat'); }
        else if (!(racing(sim, 'brutus') && shout(sim, 'brutus', 'spin'))) shout(sim, 'lucius', 'spin');
      } else if (e.type === 'lap' && e.player && sim.laps - e.lap === 1) {
        const who = ['brutus', 'diocles'].find((w) => racing(sim, w)) || 'lucius'; shout(sim, who, 'last');
      }
    }
  };
}
