// Race rules for Circus Maximus, as pure maths (no drawing), so they can be tested in node.
// Every chariot has s (metres along the centre line since the start) and d (sideways, + = outward).
// The horses always run; the driver steers, urges (uses stamina) and, from Rome on, has a last-lap burst.

export const TUNE = {
  urge: 1.22, burst: 1.34, trot: 0.62, sand: 0.8, puddle: 0.84, draft: 1.035,
  accelUp: 3.0, accelDown: 5.0, drain: 1.2, refill: 0.45, draftRefill: 0.9,
  trotTime: 2.8, burstTime: 4.0, perfectStart: 0.55, autoStart: 0.7, launch: 1.8, launchV: 9,   // launch: extra pull away from a standstill, fading out by launchV m/s
  len: 4.6, back: 0.9 // a team takes up from s-back to s+len (horses in front of the axle)
};

// Speed and handling from horses (1..5 each) and chariot level (1..5).
export function teamStats(st, level) {
  return {
    base: 14.6 + 1.0 * st.spd + 0.45 * (level - 1),
    staMax: 3.5 + 1.1 * st.sta + 0.15 * (level - 1),
    lat: 4.4 + 0.55 * st.han + 0.1 * (level - 1),
    han: st.han,
    bumpK: 1 - 0.04 * (level - 1) // sturdier chariots lose less speed in bumps
  };
}

// Target times for trials and the burst lesson: [bronze, silver, gold] seconds.
export function targetTimes(track, laps, base, mode, burst) {
  const D = laps * track.P;
  const gold = D / (base * (burst ? 1.09 : 1.06)) + 2.0;
  let t = [gold * 1.14, gold * 1.06, gold];
  if (mode === 'relaxed' || mode === 'off') t = t.map((x) => x * 1.25);
  return t;
}

let seedN = 1;
function rnd() { seedN = (seedN * 16807) % 2147483647; return (seedN - 1) / 2147483646; }

export class Sim {
  // cfg: { track, laps, player:{stats, width, burst}, rivals:[{id, base, staMax, lat, width, skill, steady, lane}], ghost:{time},
  //        goal:{kind,...}, hazards:{sand, rain, debris, wind, animals}, help, seed }
  constructor(cfg) {
    this.cfg = cfg; this.track = cfg.track; this.laps = cfg.laps;
    seedN = cfg.seed || (Date.now() % 100000) + 1;
    const T = this.track, W = T.W;
    this.t = 0; this.phase = 'ready'; this.dropAt = 1.3 + rnd() * 1.3; this.goT = null;
    this.events = [];
    this.cars = [];
    const startS = T.startS - 2.6 - TUNE.len - 0.4;
    const n = 1 + cfg.rivals.length;
    // lanes: player in lane 2 of 4 for a fair start; rivals fill the rest
    const laneD = (i) => -W / 2 + (i + 0.5) * (W / 4);
    const lanes = n === 1 ? [1] : n === 2 ? [1, 2] : [1, 0, 2, 3];
    const P = cfg.player;
    this.player = this.addCar({ id: 'avi', isPlayer: true, base: P.stats.base, staMax: P.stats.staMax, lat: P.stats.lat, han: P.stats.han, bumpK: P.stats.bumpK, width: P.width, s: startS, d: laneD(lanes[0]) });
    cfg.rivals.forEach((r, i) => this.addCar(Object.assign({}, r, { s: startS, d: laneD(lanes[i + 1]) })));
    if (cfg.ghost) this.ghost = { s: startS, d: 0, v: 0, time: cfg.ghost.time };
    // goal objects
    const g = cfg.goal || {};
    this.goal = { kind: g.kind, count: 0, total: g.total || 0, draft: 0 };
    this.items = [];
    const P0 = T.P, first = T.startS + 30;
    if (g.kind === 'wreaths') {
      for (let i = 0; i < g.total; i++) { const s = first + (i + 0.3) * (P0 * this.laps - 50) / g.total; this.items.push({ kind: 'wreath', s, d: T.lineD(s), alive: true }); }
    }
    if (g.kind === 'gates') {
      const pattern = [-3.5, 1.5, 4, -1, -4, 2.5];
      for (let i = 0; i < g.total; i++) { const s = first + (i + 0.3) * (P0 * this.laps - 50) / g.total; this.items.push({ kind: 'gate', s, d: Math.max(-W / 2 + 2.6, Math.min(W / 2 - 2.6, pattern[i % pattern.length])), w: 4.6, alive: true }); }
    }
    // inside marks at every apex (counted for the lesson and the Tight Turner trophy)
    this.apexList = [];
    for (let lap = 0; lap < this.laps; lap++) for (const a of T.apexes()) { const s = lap * P0 + a; if (s > T.startS) this.apexList.push({ s, done: false }); }
    this.inside = { hits: 0, total: this.apexList.length };
    const H = cfg.hazards || {};
    this.zones = [];
    if (H.sand || H.rain) {
      const kind = H.sand ? 'sand' : 'puddle';
      const spots = [0.18, 0.42, 0.55, 0.7, 0.86, 0.95];
      spots.forEach((f, i) => { const s = f * P0; this.zones.push({ kind, s, len: 9, d: [-4, 3, -1, 4.5, -3.5, 1][i], w: 4.2 }); });
    }
    if (H.debris) {
      [0.3, 0.5, 0.78, 0.92, 0.62].forEach((f, i) => this.items.push({ kind: ['wheel', 'basket', 'barrel', 'crates', 'column'][i], s: f * P0, d: [-2, 3.5, -4.5, 1, 4][i], loop: true, alive: true, hitCd: 0 }));
    }
    if (H.clutter) {   // things left lying on the track: drive round them or lose speed
      const kinds = H.clutter === 'village' ? ['hay', 'sheaves', 'amphorae'] : H.clutter === 'alexandria' ? ['amphorae', 'sacks', 'crates'] : H.clutter === 'antioch' ? ['barrel', 'basket', 'wheel'] : ['column', 'amphorae', 'barrel'];
      [0.24, 0.57, 0.83].forEach((f, i) => this.items.push({ kind: kinds[i], s: f * P0, d: [2.6, -3.2, 0.6][i], loop: true, alive: true, hitCd: 0 }));
    }
    this.wind = !!H.wind;
    this.animals = [];
    if (H.animals) for (let i = 0; i < 5; i++) this.animals.push({ kind: i < 4 ? 'chicken' : 'goat', s: (0.12 + 0.19 * i + rnd() * 0.08) * P0, d: (rnd() < 0.5 ? -1 : 1) * (W / 2 + 0.5 + rnd() * 2), dir: rnd() < 0.5 ? -1 : 1, wait: rnd() * 6, startled: 0, y: 0 });
    this.chickenStartled = false;
    this.help = cfg.help || 0;
  }
  addCar(o) {
    const car = Object.assign({ v: 0, vd: 0, stamina: o.staMax, trot: 0, urge: false, burstT: 0, burstUsed: false, finished: false, finishT: 0, bumps: 0, bumpCd: {}, drafting: false,
      draftT: 0, react: o.isPlayer ? null : 0.12 + rnd() * 0.35, started: false, lane: o.lane || 0, scrape: 0, sandT: 0 }, o);
    car.width = o.width || 2.0;
    this.cars.push(car);
    return car;
  }
  progress(c) { return c.s - this.track.startS; }
  lapsDone(c) { return Math.max(0, Math.floor(this.progress(c) / this.track.P)); }
  curLap(c) { return Math.min(this.laps, this.lapsDone(c) + 1); }
  emit(type, data) { this.events.push(Object.assign({ type }, data || {})); }
  places() {
    return [...this.cars].sort((a, b) => (a.finished && b.finished) ? a.finishT - b.finishT : a.finished ? -1 : b.finished ? 1 : this.progress(b) - this.progress(a));
  }
  placeOf(c) { return this.places().indexOf(c) + 1; }

  // input: {steer: -1..1, urge: bool, burst: bool, go: bool}
  step(dt, input) {
    this.t += dt;
    const T = this.track, W = T.W;
    if (this.phase === 'ready') {
      if (input.go) { input.go = false; if (!this.earlyWarned) { this.earlyWarned = true; this.emit('early'); } }   // an early tap is forgotten, so it cannot turn into a flying start
      this.urgeHeld = !!input.urge;
      if (this.t >= this.dropAt) { this.phase = 'race'; this.goT = this.t; this.emit('drop'); }
      return;
    }
    const since = this.t - this.goT;
    // ---- start: player taps GO after the cloth drops (or the horses go by themselves)
    const p = this.player;
    if (!input.urge) this.urgeHeld = false;
    const go = input.go || (input.urge && !this.urgeHeld);   // pressing URGE after the drop starts the team too
    if (!p.started && (go || since >= TUNE.autoStart)) {
      p.started = true;
      if (go && since <= TUNE.perfectStart) { p.v = 8; this.emit('perfectStart'); } else this.emit('start');
    }
    for (const c of this.cars) if (!c.isPlayer && !c.started && since >= c.react) { c.started = true; }

    const leader = this.places()[0];
    for (const c of this.cars) {
      if (!c.started) continue;
      const last = this.curLap(c) === this.laps;
      // ---- decide urge and steering
      let steer = 0;
      if (c.isPlayer) {
        steer = input.steer || 0;
        c.urge = !!input.urge && !c.finished;
        if (input.burst && last && this.cfg.player.burst && !c.burstUsed && !c.finished) { c.burstUsed = true; c.burstT = TUNE.burstTime; this.emit('burst'); }
      } else steer = this.ai(c, dt, last);
      if (c.spin > 0) { c.spin -= dt; steer = 0; c.urge = false; }   // spinning out after hitting an animal
      c.steerIn = c.steerIn == null ? steer : c.steerIn + (steer - c.steerIn) * Math.min(1, dt * 10);
      // ---- stamina
      const draftNow = this.draftingFor(c);
      if (draftNow !== c.drafting) { c.drafting = draftNow; if (c.isPlayer) this.emit(draftNow ? 'draftOn' : 'draftOff'); }
      if (c.drafting) { c.draftT += dt; if (c.isPlayer && this.goal.kind === 'draft' && c.draftingBehind && c.draftingBehind.id === 'lucius') this.goal.draft += dt; }
      if (c.trot > 0) { c.trot -= dt; if (c.trot <= 0) c.stamina = c.staMax * 0.12; }
      else if (c.urge && c.burstT <= 0) {
        c.stamina -= TUNE.drain * dt;
        if (c.stamina <= 0) { c.stamina = 0; c.trot = TUNE.trotTime; if (c.isPlayer) this.emit('empty'); }
      } else c.stamina = Math.min(c.staMax, c.stamina + (TUNE.refill + 0.03 * (this.cfg.player.level || 1)) * dt);
      if (c.drafting && c.trot <= 0) c.stamina = Math.min(c.staMax, c.stamina + TUNE.draftRefill * dt);
      // ---- speed
      let target = c.base;
      if (c.burstT > 0) { target *= TUNE.burst; c.burstT -= dt; }
      else if (c.trot > 0) target *= TUNE.trot;
      else if (c.urge) target *= TUNE.urge;
      if (c.drafting) target *= TUNE.draft;
      const zone = this.zoneAt(c);
      if (zone) { target *= zone.kind === 'sand' ? TUNE.sand : TUNE.puddle; if (c.isPlayer && !c.inZone) this.emit(zone.kind); }
      c.inZone = !!zone;
      if (c.spin > 0) target = c.base * 0.3;
      if (c.finished) target = c.base * 0.55;
      const a = target > c.v ? TUNE.accelUp * (1 + TUNE.launch * Math.max(0, 1 - c.v / TUNE.launchV)) : TUNE.accelDown;   // horses dig in hardest from a standstill
      c.v += Math.sign(target - c.v) * Math.min(Math.abs(target - c.v), a * dt);
      // ---- sideways: steering, drift on turns, wind
      const lat = c.lat * (c.trot > 0 ? 0.7 : 1);
      const want = steer * lat;
      c.vd += (want - c.vd) * Math.min(1, dt * 5); // the chariot follows the horses a moment later
      let dd = c.vd * dt;
      if (T.isCurve(c.s)) dd += (c.v * c.v / T.R) * 0.016 * (1.3 - 0.1 * c.han) * dt; // gentle outward drift; steering help keeps it small
      if (this.wind && T.at(c.s).seg === 2) dd += 0.9 * dt;
      if (c.s - TUNE.back < T.startS - 2.1) { dd = 0; c.vd = 0; } // still inside the starting stall: go straight out
      c.d += dd;
      // walls: the inner curb by the spina and the outer wall
      const minD = -W / 2 + 0.2 + c.width / 2, maxD = W / 2 - 0.1 - c.width / 2;
      if (c.d < minD) { c.d = minD; c.vd = Math.max(0, c.vd); this.scrape(c, dt, true); }
      else if (c.d > maxD) { c.d = maxD; c.vd = Math.min(0, c.vd); this.scrape(c, dt, false); }
      else c.scrape = Math.max(0, c.scrape - dt);
      // ---- move along
      const before = c.s;
      c.s += c.v * T.progressRate(c.s, c.d) * dt;
      if (c.isPlayer) this.checkItems(c, before);
      // laps and finish
      const lb = Math.floor((before - T.startS) / T.P), la = Math.floor((c.s - T.startS) / T.P);
      if (la > lb && la >= 1 && !c.finished) {
        if (la >= this.laps) { c.finished = true; c.finishT = this.t - this.goT; this.emit('finish', { id: c.id, player: c.isPlayer, place: this.cars.filter((x) => x.finished).length }); }
        else if (c.isPlayer || c === leader) this.emit('lap', { id: c.id, lap: la, player: c.isPlayer });
      }
    }
    this.collide(dt);
    if (this.ghost) {
      const g = this.ghost; const D = this.laps * T.P + (T.startS - g.s);
      const vAvg = D / Math.max(10, g.time - 1.2);
      if (since > 0.6) g.s += Math.min(vAvg, (since - 0.6) * 6) * dt; g.d = T.lineD(g.s);
    }
    this.stepAnimals(dt);
    if (p.finished && this.phase === 'race') { this.phase = 'done'; this.doneT = this.t; }
  }

  scrape(c, dt, inner) {
    c.v *= 1 - 0.55 * dt;
    if (c.isPlayer && c.scrape <= 0) this.emit('scrape', { inner, post: inner && this.track.isCurve(c.s) });
    c.scrape = 0.4;
  }
  zoneAt(c) {
    if (!this.zones.length) return null;
    const s = this.track.wrap(c.s);
    for (const z of this.zones) if (Math.abs(s - z.s) < z.len / 2 && Math.abs(c.d - z.d) < z.w / 2 + c.width / 2 - 0.4) return z;
    return null;
  }
  draftingFor(c) {
    c.draftingBehind = null;
    for (const o of this.cars) {
      if (o === c) continue;
      const ds = o.s - c.s;
      if (ds > TUNE.len + 0.4 && ds < TUNE.len + 9 && Math.abs(o.d - c.d) < 1.7 && o.v > 8) { c.draftingBehind = o; return true; }
    }
    return false;
  }
  checkItems(c, before) {
    const T = this.track, P = T.P;
    for (const it of this.items) {
      if (!it.alive) continue;
      if (it.loop) { // debris sits on every lap
        const s0 = T.wrap(before), s1 = T.wrap(c.s), crossed = s0 <= it.s && s1 >= it.s && s1 - s0 < 50;
        it.hitCd = Math.max(0, it.hitCd - 0.016);
        if (crossed && Math.abs(c.d - it.d) < c.width / 2 + 0.6) { c.v *= 0.72 * (c.bumpK || 1) + (1 - (c.bumpK || 1)); c.bumps++; this.emit('debris', { item: it }); }
        continue;
      }
      if (before <= it.s && c.s >= it.s) {
        if (it.kind === 'wreath') { if (Math.abs(c.d - it.d) < 1.8) { it.alive = false; this.goal.count++; this.emit('wreath', { item: it }); } else { it.missed = true; this.emit('miss', { item: it }); } }
        if (it.kind === 'gate') { if (Math.abs(c.d - it.d) < it.w / 2) { it.alive = false; this.goal.count++; this.emit('gate', { item: it }); } else { it.missed = true; it.alive = false; this.emit('gateMiss', { item: it }); } }
      }
    }
    for (const a of this.apexList) {
      if (!a.done && before <= a.s && c.s >= a.s) {
        a.done = true;
        if (c.d < -T.W / 2 + 3.6) { this.inside.hits++; if (this.goal.kind === 'inside') this.goal.count++; this.emit('inside'); }
        else this.emit('insideMiss');
      }
    }
  }
  collide(dt) {
    const cars = this.cars.filter((c) => c.started);
    for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) {
      const a = cars[i], b = cars[j];
      const ds = b.s - a.s, dd = b.d - a.d, minD = (a.width + b.width) / 2 + 0.15;
      if (Math.abs(ds) > TUNE.len + TUNE.back || Math.abs(dd) > minD) continue;
      const key = a.id + b.id;
      if (Math.abs(ds) < 3.2) {
        // side by side: push apart
        const push = (minD - Math.abs(dd)) / 2 + 0.02, sg = dd >= 0 ? 1 : -1;
        a.d -= sg * push; b.d += sg * push; a.vd = -sg * 1.2; b.vd = sg * 1.2;
        if (!(a.bumpCd[key] > this.t)) {
          a.bumpCd[key] = this.t + 0.7;
          a.v *= 1 - 0.07 * (a.bumpK || 1); b.v *= 1 - 0.07 * (b.bumpK || 1);
          if (a.isPlayer) a.bumps++; if (b.isPlayer) b.bumps++;
          if (a.isPlayer || b.isPlayer) this.emit('bump', { other: a.isPlayer ? b.id : a.id });
        }
      } else {
        // nose to tail: the one behind can't drive through
        const back = ds > 0 ? a : b, front = ds > 0 ? b : a;
        back.v = Math.min(back.v, front.v * 0.985);
        back.s = Math.min(back.s, front.s - (TUNE.len + TUNE.back) + 0.01);
        if (back.isPlayer && !(back.bumpCd[key] > this.t)) { back.bumpCd[key] = this.t + 1.2; back.bumps++; this.emit('bump', { other: front.id, rear: true }); }
      }
    }
  }
  // rival driving: follow the golden line, pass slower chariots, manage stamina
  ai(c, dt, last) {
    const T = this.track, W = T.W;
    const p = this.player;
    // target speed: base with a little wobble, eased by the help system and gently rubber-banded
    let k = 1 + 0.012 * Math.sin(this.t * 0.4 + c.s * 0.01 + c.lane);
    if (!c.steady) {
      k *= 1 - 0.03 * Math.min(3, this.help);
      const gap = this.progress(c) - this.progress(p);
      if (gap > 35) k *= 0.975; else if (gap < -45) k *= 1.025;
    }
    c.base = c.base0 ? c.base0 * k : (c.base0 = c.base) * k;
    // urge: on straights with stamina to spare, all-out on the last lap
    if (c.steady) c.urge = false;
    else {
      const frac = c.stamina / c.staMax;
      if (last) c.urge = frac > 0.04;
      else if (c.urge) c.urge = frac > 0.15 && !(T.isCurve(c.s) && frac < 0.4);
      else c.urge = frac > 0.55 && !T.isCurve(c.s);
    }
    // lane choice
    let want = c.steady ? T.lineD(c.s) : T.lineD(c.s) + (c.laneOff || 0);
    // out of the gates everyone holds their own lane, then eases across over the next 30 m (no pile-up on the line)
    if (c.d0 === undefined) c.d0 = c.d;
    const open = Math.min(1, Math.max(0, (c.s - T.startS - 4) / 30));
    if (open < 1) want = c.d0 + (want - c.d0) * open * open;
    if (!c.steady) {
      if (c.laneOff === undefined) c.laneOff = (c.lane - 1) * 1.6;
      c.laneOff *= 1 - 0.04 * dt; // drift toward the golden line over the race
      for (const o of this.cars) {
        if (o === c) continue;
        const ds = o.s - c.s;
        if (ds > 0 && ds < TUNE.len + 7 && Math.abs(o.d - c.d) < (o.width + c.width) / 2 + 0.6 && o.v <= c.v + 0.5) {
          // blocked: go round on the side with more room
          const roomOut = W / 2 - o.d, roomIn = o.d + W / 2;
          want = roomOut > roomIn ? o.d + (o.width + c.width) / 2 + 0.9 : o.d - (o.width + c.width) / 2 - 0.9;
        }
        if (Math.abs(ds) < 4 && Math.abs(o.d - c.d) < (o.width + c.width) / 2 + 0.5) want = c.d + (c.d >= o.d ? 1.5 : -1.5);
      }
    }
    const err = want - c.d;
    return Math.max(-1, Math.min(1, err * 0.7));
  }
  stepAnimals(dt) {
    const T = this.track, W = T.W, p = this.player;
    for (const a of this.animals) {
      if (a.startled > 0) { a.startled -= dt; a.y = Math.max(0, Math.sin((1 - a.startled) * Math.PI) * 1.2); a.d += a.dir * 6 * dt; continue; }
      a.wait -= dt;
      if (a.wait < 0) { a.d += a.dir * 1.3 * dt; if (Math.abs(a.d) > W / 2 + 3) { a.dir *= -1; a.wait = 2 + rnd() * 6; a.s = T.wrap(a.s + 20 + rnd() * 40); } }
      if (Math.abs(a.d) < W / 2 + 1) {
        // any chariot that runs into an animal spins out; a near miss by Avi only sends it flapping away
        for (const c of this.cars) {
          if (!c.started || c.finished) continue;
          const ds = T.wrap(a.s - c.s + T.P / 2) - T.P / 2, dd = Math.abs(a.d - c.d);
          if (ds > -0.6 && ds < TUNE.len + 0.6 && dd < c.width / 2 + 0.35 && !(c.spin > 0) && !(c.spinSafe > this.t)) {
            c.spin = 1.25; c.spinSafe = this.t + 6; c.v *= 0.4; c.vd = 0; c.bumps++;
            a.startled = 1; a.dir = a.d > c.d ? 1 : -1;
            this.emit('spin', { car: c, kind: a.kind }); if (c.isPlayer) { this.chickenStartled = true; this.emit('chicken'); }
            break;
          }
          if (c.isPlayer && ds > -TUNE.back && ds < TUNE.len + 1.5 && dd < c.width / 2 + 1.6) { a.startled = 1; a.dir = a.d > c.d ? 1 : -1; this.emit('chicken'); break; }
        }
      }
    }
  }
  result() {
    const p = this.player, places = this.places();
    const place = places.indexOf(p) + 1;
    const others = this.cars.filter((c) => c !== p);
    let margin = 0;
    if (place === 1 && others.length) {
      const second = places[1];
      margin = second.finished ? second.finishT - p.finishT : (this.progress(p) - this.progress(second)) / Math.max(8, second.v);
    }
    return {
      place, time: p.finishT, bumps: p.bumps, draft: p.draftT, goalCount: this.goal.count, goalDraft: this.goal.draft,
      insideHits: this.inside.hits, insideTotal: this.inside.total, chicken: this.chickenStartled, margin,
      order: places.map((c) => c.id)
    };
  }
}
