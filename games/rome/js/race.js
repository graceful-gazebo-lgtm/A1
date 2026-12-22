// Draws and runs one race: three.js scene + the rules in sim.js + camera, sound and effects.
import * as THREE from '../../../vendor/three.module.min.js';
import * as M from './models.js';
import * as G from './glbmodels.js';
import { buildArena, preloadCrowd, preloadGround } from './track.js';
import { Sim, TUNE } from './sim.js';
import { buildAviDriver } from './avi.js';
import { sfx, startRaceLoops, stopRaceLoops, raceLoops, crowdSwell } from './sfx.js';

const damp = (k, dt) => 1 - Math.exp(-k * dt);

// cfg: { track, arenaId, laps, sim (Sim config without track), player:{team:[horse defs], level, paint, emblem, plume, blanket, tunic, laurel},
//        rivals:[{id, def, color, team, level, paint}], night, insideMarks }
// hooks: { onHud(h), onEvent(e), onFinish(result), onReady() }
export async function createRace(container, cfg, hooks) {
  const canvas = document.createElement('canvas'); canvas.className = 'race-canvas';
  container.prepend(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  let pr = Math.min(window.devicePixelRatio || 1, 2);   // full sharpness on a recent iPad; steps down below if frames drop
  renderer.setPixelRatio(pr);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(62, 16 / 10, 0.3, 1600);
  const track = cfg.track;
  await G.preloadKit(); await preloadCrowd(); await preloadGround();
  if (cfg.arenaId !== 'village') { await G.preloadArenaRC(); await G.preloadProps(['amphorae', 'laurel', 'obs_wheel', 'obs_basket', 'obs_barrel', 'obs_crates', 'obs_sacks', 'obs_column']); } else await G.preloadProps();
  const arena = buildArena(scene, track, cfg.arenaId, { night: cfg.night });

  const sim = new Sim(Object.assign({ track, laps: cfg.laps }, cfg.sim));

  // ---------- chariot teams ----------
  const shadowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,0.45)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false });
  async function buildTeam(o, isPlayer, ghost) {
    const root = new THREE.Group();
    // sculpted Blender models first; the old procedural ones if a file fails to load
    const tryG = async (f, fb) => { try { return await f(); } catch (e) { console.warn('[rome] model fallback', e); return fb(); } };
    const em = o.emblem || 'none', paint = o.paint || '#c43c2c';
    const chariot = await tryG(() => G.buildChariotGLB(o.level || 1, paint, em, em !== 'none' ? M.emblemTexture(em, paint) : null, isPlayer ? 0 : /Brutus/.test((o.def || {}).short || '') ? 2 : 1), () => M.buildChariot(o.level || 1, paint, em));
    root.add(chariot);
    const horses = [];
    const n = o.team.length, sp = n === 4 ? 0.68 : 0.86;
    // the horses hang from a pivot at the front of the chariot, so they can turn first and pull the chariot round
    const PZ = 1.0, pivot = new THREE.Group(); pivot.position.set(0, 0, PZ); root.add(pivot);
    for (let i = 0; i < n; i++) {
      const h = o.team[i], ho = { plume: o.plume, blanket: o.blanket, lod: !isPlayer };   // rivals get the light horse (3,900 triangles instead of 14,800)
      const hm = await tryG(() => G.buildHorseGLB(h, ho), () => M.buildHorse(h, ho));
      hm.position.set((i - (n - 1) / 2) * sp, 0, 2.95 - PZ); pivot.add(hm); horses.push(hm);
    }
    pivot.add(G.buildYoke(n, sp, 2.95 - PZ));   // shaped yoke on the neck collars, and the pole
    // reins from the driver's hands to the horses
    const reinMat = new THREE.LineBasicMaterial({ color: '#3a2414' });
    const reinGeo = new THREE.BufferGeometry(); reinGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(12), 3));
    const reins = new THREE.LineSegments(reinGeo, reinMat); reins.frustumCulled = false; root.add(reins);
    // driver
    let driver = null;
    const floorY = chariot.userData.floorY || chariot.userData.wheelR + 0.05;
    if (isPlayer) driver = await buildAviDriver({ tunic: o.tunic, laurel: o.laurel });
    const dz = chariot.userData.driverZ == null ? -0.05 : chariot.userData.driverZ;
    if (driver) { driver.group.position.set(0, floorY, dz); root.add(driver.group); }
    else {
      const dc = o.tunic || o.paint || '#c43c2c';
      const d = await tryG(() => G.buildDriverGLB(o.def || {}, dc), () => M.buildDriver(o.def || {}, dc)); d.position.set(0, floorY, dz); d.scale.setScalar(d.userData.rc ? 0.95 : 0.85); root.add(d);
      const arms = d.userData.arms || [];
      let cheerT = 0;
      driver = { group: d, tick: (dt, lean, t, urge) => {
        d.rotation.z = -lean * 0.2; d.position.y = floorY + Math.abs(Math.sin(t * 0.9)) * 0.025;
        cheerT = Math.max(0, cheerT - dt);
        const pose = d.userData.poseArm;
        for (let i = 0; i < 2; i++) {
          const ax = cheerT > 0 ? -2.8 + Math.sin(t * 2 + i) * 0.3 : -1.0 + (urge ? Math.sin(t * 1.6 + i * Math.PI) * 0.25 : Math.sin(t * 0.5 + i) * 0.05);
          if (pose) pose(i, ax, cheerT > 0 ? -0.25 : -0.55); else if (arms[i]) arms[i].rotation.x = ax;
        }
      }, cheer() { cheerT = 2.5; } };
    }
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(n === 4 ? 4.2 : 2.8, 6.6), shadowMat); sh.rotation.x = -Math.PI / 2; sh.position.set(0, 0.06, 1.6); root.add(sh);
    if (ghost) root.traverse((m) => { if (m.isMesh && m !== sh) { m.material = m.material.clone(); m.material.transparent = true; m.material.opacity = 0.35; m.material.depthWrite = false; } });
    scene.add(root);
    return { root, chariot, horses, driver, pivot, reins, PZ, floorY, sp, n, hy: 0, cy: 0, wheels: chariot.userData.wheels, wheelR: chariot.userData.wheelR };
  }
  const visuals = new Map();
  visuals.set(sim.player, await buildTeam(cfg.player, true));
  for (let i = 0; i < cfg.rivals.length; i++) visuals.set(sim.cars[i + 1], await buildTeam(cfg.rivals[i], false, cfg.rivals[i].def && cfg.rivals[i].def.ghost));
  let ghostVis = null;
  if (sim.ghost) ghostVis = await buildTeam(Object.assign({}, cfg.player, { tunic: '#ffffff' }), false, true);

  // ---------- goal items, hazards ----------
  const itemVis = [];
  for (const it of sim.items) {
    let o;
    if (it.kind === 'wreath') o = G.buildWreathRC() || M.buildWreath();
    else if (it.kind === 'gate') { o = new THREE.Group(); const a = M.buildCone(), b = M.buildCone(); a.position.x = -it.w / 2; b.position.x = it.w / 2; o.add(a, b); o.userData.cones = [a, b]; }
    else o = G.prop({ hay: 'haystack', sheaves: 'sheaves', amphorae: 'amphorae' }[it.kind] || 'obs_' + it.kind, it.kind === 'hay' ? 0.6 : 1) || M.buildDebris(it.kind === 'wheel' ? 'wheel' : 'basket');
    const p = track.pos(it.s, it.d); o.position.set(p.x, o.position.y, p.z); o.rotation.y = track.heading(it.s);
    if (it.kind === 'gate') { o.rotation.y = track.heading(it.s) + Math.PI / 2; }
    scene.add(o); itemVis.push({ it, o, pop: 0 });
  }
  for (const z of sim.zones) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(1, 20), new THREE.MeshLambertMaterial({ color: z.kind === 'sand' ? '#f4dca0' : '#6a8ab0', transparent: true, opacity: z.kind === 'sand' ? 0.9 : 0.75, depthWrite: false }));
    const p = track.pos(z.s, z.d); m.position.set(p.x, 0.05, p.z); m.rotation.set(-Math.PI / 2, 0, track.heading(z.s)); m.scale.set(z.w / 2 + 0.3, z.len / 2, 1);
    scene.add(m);
    if (z.kind === 'sand') for (let i = 0; i < 6; i++) { const r = M.mesh(new THREE.SphereGeometry(0.5, 6, 4), '#ead09a', p.x + (Math.random() - 0.5) * z.w, 0, p.z + (Math.random() - 0.5) * z.len * 0.6); r.scale.set(1.2, 0.35, 1.2); scene.add(r); }
  }
  if (cfg.insideMarks) {
    for (const a of track.apexes()) for (let k = -2; k <= 2; k++) {
      const s = a + k * 3, p = track.pos(s, -track.W / 2 + 2.0);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.2), new THREE.MeshBasicMaterial({ color: '#7fffb0', transparent: true, opacity: 0.7, depthWrite: false }));
      m.position.set(p.x, 0.06, p.z); m.rotation.set(-Math.PI / 2, 0, track.heading(s)); scene.add(m);
    }
  }
  // rain
  let rain = null;
  if (cfg.sim.hazards && cfg.sim.hazards.rain) {
    const n = 700, pos = new Float32Array(n * 6);
    for (let i = 0; i < n; i++) { const x = (Math.random() - 0.5) * 60, y = Math.random() * 30, z = (Math.random() - 0.5) * 60; pos.set([x, y, z, x + 0.1, y + 0.9, z], i * 6); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    rain = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#a8c0ff', transparent: true, opacity: 0.45 }));
    scene.add(rain);
  }
  // dust
  const DUST = 260, dustPos = new Float32Array(DUST * 3), dustVel = new Float32Array(DUST * 3), dustLife = new Float32Array(DUST);
  const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustCol = { village: '#d8b888', alexandria: '#f0e0b8', antioch: '#8a8070', rome: '#e8d0a0' }[cfg.arenaId];
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: dustCol, size: 1.1, map: shadowTexSoft(), transparent: true, opacity: 0.5, depthWrite: false }));
  scene.add(dust); let dustI = 0;
  for (let i = 0; i < DUST; i++) dustPos[i * 3 + 1] = -10;
  function emitDust(x, z, k) {
    const i = dustI++ % DUST; dustPos[i * 3] = x + (Math.random() - 0.5) * 1.2; dustPos[i * 3 + 1] = 0.2; dustPos[i * 3 + 2] = z + (Math.random() - 0.5) * 1.2;
    dustVel[i * 3] = (Math.random() - 0.5) * 1.5; dustVel[i * 3 + 1] = 0.8 + Math.random() * k; dustVel[i * 3 + 2] = (Math.random() - 0.5) * 1.5; dustLife[i] = 1.2;
  }

  function shadowTexSoft() { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }
  // ---------- loop ----------
  const input = { steer: 0, urge: false, burst: false, go: false };
  let phase = 'intro', introT = 0, finishT = 0, paused = false, alive = true, last = performance.now(), acc = 0;
  let camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), camInit = false, shake = 0, fov = 62;
  const tmp = new THREE.Vector3(), fwd = new THREE.Vector3(), wantPos = new THREE.Vector3(), wantLook = new THREE.Vector3();
  let fpsT = 0, fpsN = 0, slowN = 0, hudT = 0, startedLoops = false, clothDrop = 0, gatesOpen = 0;
  let lastLeaderLaps = 0;

  function resize() {
    const w = container.clientWidth, h = container.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  resize();

  function placeTeam(car, vis, s, d, v, vd, dt) {
    const p = track.pos(s, d);
    vis.root.position.set(p.x, 0, p.z);
    // steering: the horses turn first, the driver leans and pulls the reins that way, the chariot follows behind
    // (+steer = right on screen = outward; a right turn is a negative change of rotation.y)
    const st = car ? Math.max(-1, Math.min(1, (car.steerIn != null ? car.steerIn : (vd || 0) / (car.lat || 6)))) : 0;
    const want = -st * (v > 2 ? 0.42 : 0.15);
    vis.hy += (want - vis.hy) * damp(9, dt);
    vis.cy += (vis.hy * 0.55 - vis.cy) * damp(3.2, dt);
    // a spin-out after hitting an animal: one and a half quick turns, easing out
    const sp = car && car.spin > 0 ? 1 - Math.pow(car.spin / 1.25, 2) : 1;
    vis.baseH = track.heading(s) + vis.cy;
    vis.root.rotation.y = vis.baseH + (sp < 1 ? sp * Math.PI * 4 : 0);
    vis.pivot.rotation.y = vis.hy - vis.cy;
    for (const h of vis.horses) h.tick(dt, v, !!(car && car.trot > 0));
    // the chariot rattles over the sand, hops now and then, and leans a little as it is pulled round
    if (vis.y0 == null) { vis.y0 = vis.chariot.position.y; vis.bt = Math.random() * 9; vis.roll = 0; }
    const kk = Math.min(1, v / 10); vis.bt += dt * (4 + v * 1.1);
    vis.chariot.position.y = vis.y0 + (Math.sin(vis.bt * 1.9) * 0.012 + Math.pow(Math.max(0, Math.sin(vis.bt * 0.63)), 8) * 0.05) * kk;
    vis.roll += (st * 0.06 * kk - vis.roll) * damp(4, dt);
    vis.chariot.rotation.z = vis.roll + Math.sin(vis.bt * 1.3) * 0.01 * kk;
    const wv = 15 * Math.tanh(v / vis.wheelR / 15);   // drawn spin levels off: faster than this and the spokes seem to stop or turn backwards
    for (const w of vis.wheels) w.rotation.x += wv * dt;
    const curveLean = track.isCurve(s) ? Math.min(1, v / 20) * 0.6 : 0;
    vis.driver.tick(dt, curveLean - st * 0.9, performance.now() / 120, car && car.urge);
    vis.driver.group.rotation.y = (vis.hy - vis.cy) * 0.8;
    // reins: two lines from the driver's hands to the horses' bridles, which swing with the horses
    const a = vis.reins.geometry.attributes.position, hy = vis.hy - vis.cy, cz = Math.cos(hy), sz = Math.sin(hy);
    const hz = 2.95 + 0.95 - vis.PZ, hx = (vis.n - 1) / 2 * vis.sp * 0.6;
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1, bx = side * hx, bz = hz; // bridle in pivot space -> chariot space
      a.setXYZ(i * 2, side * 0.12 + st * -0.08, vis.floorY + 0.75, 0.3);
      a.setXYZ(i * 2 + 1, bx * cz + bz * sz, 1.75, vis.PZ - bx * sz + bz * cz);
    }
    a.needsUpdate = true;
    return p;
  }

  // The rules tick 60 times a second but the screen does not draw in step with them, so every drawn
  // frame blends the last two ticks. Without this the teams judder whenever a frame holds 0 or 2 ticks.
  let alpha = 1;
  function snap() {
    for (const c of sim.cars) { c._ps = c.s; c._pd = c.d; }
    if (sim.ghost) sim.ghost._ps = sim.ghost.s;
    for (const a of sim.animals) { a._ps = a.s; a._pd = a.d; a._py = a.y; }
  }
  const mix = (a, b) => (a == null || Math.abs(b - a) > 3 ? b : a + (b - a) * alpha);

  function step(dt) {
    if (phase === 'intro') {
      introT += dt;
      if (introT > 2.6) { phase = 'ready'; hooks.onEvent({ type: 'ready' }); }
    } else if (phase === 'ready' || phase === 'race' || phase === 'finish') {
      const was = sim.phase;
      sim.step(dt, input);
      input.burst = false;
      if (was === 'ready' && sim.phase === 'race') { phase = 'race'; clothDrop = 0.001; }
      if (sim.phase === 'done' && phase === 'race') { phase = 'finish'; finishT = 0; }
      for (const e of sim.events) handleEvent(e);
      sim.events.length = 0;
      if (phase === 'finish') { finishT += dt; if (finishT > 3.2) { phase = 'over'; hooks.onFinish(sim.result()); } }
    }
  }
  function handleEvent(e) {
    switch (e.type) {
      case 'drop': sfx.horn(); setTimeout(() => sfx.gate_open(), 120); crowdSwell(1); if (!startedLoops) { startRaceLoops(); startedLoops = true; } break;
      case 'perfectStart': sfx.hyah(); sfx.good(); break;
      case 'start': sfx.hyah(); break;
      case 'bump': sfx.bump(); shake = 0.6; break;
      case 'debris': sfx.bump(); shake = 0.8; break;
      case 'spin': if (e.car && e.car.isPlayer) { sfx.bump(); sfx.whinny(); shake = 1.0; } break;
      case 'scrape': sfx.scrape(); shake = 0.3; break;
      case 'wreath': sfx.wreath(); break;
      case 'gate': sfx.gate(); break;
      case 'gateMiss': case 'miss': sfx.miss(); break;
      case 'inside': sfx.good(); break;
      case 'lap': if (e.player) { sfx.clunk(); crowdSwell(0.5); } break;
      case 'burst': sfx.burst(); sfx.whinny(); break;
      case 'empty': sfx.whinny(); break;
      case 'chicken': sfx.chicken(); break;
      case 'puddle': sfx.splash(); break;
      case 'finish': if (e.player) { crowdSwell(1.5); } break;
    }
    hooks.onEvent(e);
  }

  function render(dt) {
    const t = performance.now() / 1000;
    // teams
    for (const car of sim.cars) {
      const vis = visuals.get(car);
      const p = placeTeam(car, vis, mix(car._ps, car.s), mix(car._pd, car.d), car.v, car.vd, dt);
      if (car.v > 6 && Math.random() < car.v * dt * 1.5) emitDust(p.x, p.z, car.v / 14);
    }
    if (ghostVis) placeTeam(null, ghostVis, mix(sim.ghost._ps, sim.ghost.s), sim.ghost.d, sim.phase === 'race' ? 18 : 0, 0, dt);
    // dust
    for (let i = 0; i < DUST; i++) {
      if (dustLife[i] <= 0) continue;
      dustLife[i] -= dt; dustPos[i * 3] += dustVel[i * 3] * dt; dustPos[i * 3 + 1] += dustVel[i * 3 + 1] * dt; dustPos[i * 3 + 2] += dustVel[i * 3 + 2] * dt;
      if (dustLife[i] <= 0) dustPos[i * 3 + 1] = -10;
    }
    dustGeo.attributes.position.needsUpdate = true;
    // items
    for (const iv of itemVis) {
      const { it, o } = iv;
      if (it.kind === 'wreath') { o.rotation.y += dt * 2; if (!it.alive) { iv.pop += dt; o.scale.setScalar(Math.max(0, 1 - iv.pop * 4)); o.position.y = 1.6 + iv.pop * 6; } else if (it.missed) o.visible = false; }
      if (it.kind === 'gate' && it.missed && o.userData.cones) o.userData.cones.forEach((c) => { c.rotation.z = Math.min(1.4, c.rotation.z + dt * 6); });
    }
    // arena animation
    const A = arena.anim;
    A.flags.forEach((f, i) => { f.rotation.y = Math.sin(t * (sim.wind ? 5 : 3) + i) * (sim.wind ? 0.5 : 0.25); });
    A.flames.forEach((f, i) => { const k = 0.85 + Math.sin(t * 13 + i * 2.1) * 0.12 + Math.random() * 0.06; f.scale.set(k, 0.9 + (k - 0.85) * 2, k); });
    let leaderLaps = 0; for (const c of sim.cars) leaderLaps = Math.max(leaderLaps, sim.lapsDone(c)); leaderLaps = Math.min(sim.laps, leaderLaps);
    if (leaderLaps !== lastLeaderLaps) { lastLeaderLaps = leaderLaps; }
    A.counters.forEach((c) => { c.setLaps(Math.round(leaderLaps * 7 / sim.laps)); c.tick(dt); });
    if (A.judge) {
      if (phase === 'ready') { A.judge.cloth.position.y = 7.2 + Math.sin(t * 6) * 0.05; }
      if (clothDrop > 0) { clothDrop += dt; A.judge.cloth.position.y = Math.max(5.4, 7.2 - clothDrop * 5); A.judge.cloth.rotation.z = clothDrop * 4; }
    }
    // the sculpted starting gates stand across the track: they fade away as Avi's team charges through, before the camera reaches the stonework
    if (A.rcGate) {
      // the gate fades out only while the chase camera passes through it, then comes back for the next lap
      const P_ = track.P, rel = (((sim.player.s - A.rcGate.userData.s) % P_) + P_) % P_;
      const k = rel < 20 ? Math.min(1, Math.max(0, (rel - 0.3) / 2.2)) : Math.min(1, Math.max(0, (28 - rel) / 8));   // fully gone by 2.5 m past, before the camera reaches the stonework
      const m = A.rcGate.material; m.transparent = k > 0; m.opacity = 1 - k; m.depthWrite = k < 0.5;
      const vis = k < 1; if (A.rcGate.visible !== vis) { A.rcGate.visible = vis; A.gates.forEach((g) => { g.visible = vis; }); }
    }
    if (clothDrop > 0 && gatesOpen < 1) { gatesOpen = Math.min(1, gatesOpen + dt * 2.5); A.gates.forEach((g) => { g.children[0].rotation.y = (g.userData.side ? 1 : -1) * gatesOpen * 1.7; if (!g.userData.glb) g.children[0].scale.y = Math.max(0.01, 1 - gatesOpen); }); }
    if (sim.animals.length) sim.animals.forEach((a, i) => { const ch = A.chickens[i]; if (!ch) return; const p = track.pos(mix(a._ps, a.s), mix(a._pd, a.d)), ay = mix(a._py, a.y); ch.rotation.order = 'YXZ'; const walking = a.wait < 0 && !(a.startled > 0); ch.position.set(p.x, ay + (walking ? Math.abs(Math.sin(t * (a.kind === 'goat' ? 7 : 11) + i * 2)) * (a.kind === 'goat' ? 0.05 : 0.07) : 0), p.z); ch.rotation.x = walking ? Math.sin(t * (a.kind === 'goat' ? 7 : 11) + i * 2) * 0.12 : Math.max(0, Math.sin(t * 2.3 + i * 1.7) - 0.6) * 0.9; ch.rotation.y = track.heading(a.s) + (a.dir > 0 ? Math.PI / 2 : -Math.PI / 2); if (a.startled > 0) ch.rotation.z = Math.sin(t * 30) * 0.4; else ch.rotation.z = 0; });
    if (rain) { rain.position.copy(camera.position); const pa = rain.geometry.attributes.position; for (let i = 0; i < pa.count; i += 2) { let y = pa.getY(i) - 26 * dt; if (y < -6) y += 30; pa.setY(i, y); pa.setY(i + 1, y + 0.9); } pa.needsUpdate = true; }

    // camera
    const pvis = visuals.get(sim.player), pv = pvis.root;
    const h = pvis.baseH;   // the way the team is travelling: in a spin-out the chariot whirls but the camera holds steady
    fwd.set(Math.sin(h), 0, Math.cos(h));
    if (phase === 'intro') {
      const k = Math.min(1, introT / 2.6), e = k * k * (3 - 2 * k);
      const a0 = -1.4 + e * 1.4, r = 46 - e * 36, y = 26 - e * 21.8;
      wantPos.set(pv.position.x - Math.sin(h + a0) * r, y, pv.position.z - Math.cos(h + a0) * r);
      wantLook.copy(pv.position).addScaledVector(fwd, 6 + e * 4).setY(1.4);
      camPos.copy(wantPos); camLook.copy(wantLook);
    } else if (phase === 'finish' || phase === 'over') {
      const a = finishT * 0.7;
      wantPos.copy(pv.position).add(tmp.set(Math.sin(h + 1.2 + a) * 9, 3.2, Math.cos(h + 1.2 + a) * 9));
      wantLook.copy(pv.position).setY(1.5);
      camPos.lerp(wantPos, damp(3, dt)); camLook.lerp(wantLook, damp(5, dt));
    } else {
      const ks = sim.goT == null ? 0 : Math.min(1, Math.max(0, (sim.t - sim.goT - 1) / 4)), ke = ks * ks * (3 - 2 * ks);
      wantPos.copy(pv.position).addScaledVector(fwd, -5.8 - 1.4 * ke).setY(7.0 - 2.6 * ke);
      wantLook.copy(pv.position).addScaledVector(fwd, 9).setY(1.5);
      if (!camInit) { camPos.copy(wantPos); camLook.copy(wantLook); camInit = true; }
      camPos.lerp(wantPos, damp(6, dt)); camLook.lerp(wantLook, damp(8, dt));
    }
    shake = Math.max(0, shake - dt * 2);
    camera.position.copy(camPos).add(tmp.set((Math.random() - 0.5) * shake * 0.4, (Math.random() - 0.5) * shake * 0.3, 0));
    camera.lookAt(camLook);
    if (window.__romeCam) { const c = window.__romeCam; camera.position.set(c[0], c[1], c[2]); camera.lookAt(c[3], c[4], c[5]); }   // test hook: fixed camera
    const P = sim.player;
    const wantFov = 60 + (P.burstT > 0 ? 12 : P.urge && P.trot <= 0 ? 6 : 0) + Math.min(4, P.v * 0.12);
    fov += (wantFov - fov) * damp(4, dt); camera.fov = fov; camera.updateProjectionMatrix();
    // keep the sun's shadowless light pointing the same way, nothing else to update
    renderer.render(scene, camera);
  }

  function frame(now) {
    if (!alive) return;
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (canvas.clientWidth && canvas.width !== Math.round(canvas.clientWidth * renderer.getPixelRatio())) resize();
    if (paused) { renderer.render(scene, camera); return; }
    acc += dt;
    while (acc >= 1 / 60 && alive) { snap(); step(1 / 60); acc -= 1 / 60; }
    if (!alive) return;
    alpha = Math.min(1, acc * 60);
    render(dt);
    const P = sim.player;
    raceLoops(dt, P.v, Math.min(1, sim.t / 30 + (sim.laps - sim.curLap(P) === 0 ? 0.5 : 0)));
    // adapt resolution if the iPad struggles
    fpsT += dt; fpsN++;
    if (fpsT > 2.5) { const fps = fpsN / fpsT; if (fps < 50 && pr > 1 && ++slowN >= 2) { pr = pr > 1.5 ? 1.5 : 1; slowN = 0; renderer.setPixelRatio(pr); resize(); } else if (fps >= 50) slowN = 0; fpsT = 0; fpsN = 0; }
    hudT += dt;
    if (hudT > 0.08) {
      hudT = 0;
      hooks.onHud({
        phase, simPhase: sim.phase, place: sim.placeOf(P), n: sim.cars.length, lap: sim.curLap(P), laps: sim.laps,
        lapsDone: sim.lapsDone(P), stamina: P.stamina / P.staMax, trot: P.trot > 0, drafting: P.drafting, urge: P.urge,
        burstReady: !!cfg.sim.player.burst && !P.burstUsed && sim.curLap(P) === sim.laps && !P.finished, burstOn: P.burstT > 0,
        goal: sim.goal, inside: sim.inside, time: sim.goT != null ? sim.t - sim.goT : 0, started: P.started,
        dots: sim.cars.map((c) => ({ id: c.id, f: track.wrap(c.s) / track.P, me: c.isPlayer })), ghost: sim.ghost ? track.wrap(sim.ghost.s) / track.P : null
      });
    }
  }
  requestAnimationFrame(frame);
  hooks.onReady && hooks.onReady();

  return {
    sim, _arena: arena,
    input,
    setInput(k, v) { input[k] = v; },
    pause(on) { paused = on; if (!on) last = performance.now(); },
    cheer() { visuals.get(sim.player).driver.cheer(); },
    dispose() {
      alive = false; stopRaceLoops();
      renderer.dispose(); scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
      renderer.forceContextLoss && renderer.forceContextLoss();
      canvas.remove();
    }
  };
}
