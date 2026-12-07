// The Roman circus track as pure maths (no three.js, so the race rules can be tested in node).
// A long oval around the spina, driven anticlockwise (left turns).
// s = distance along the centre line (metres), d = sideways offset (+ = outward, away from the spina).
export class Track {
  constructor(a) {
    this.L = a.L; this.R = a.R; this.W = a.W;
    this.P = 2 * a.L + 2 * Math.PI * a.R;
    this.startS = 8;
  }
  wrap(s) { const P = this.P; return ((s % P) + P) % P; }
  // segment info at s: {seg, x, z, hx, hz (heading), nx, nz (outward normal), curve (bool), phi}
  at(s, out = {}) {
    const { L, R } = this; s = this.wrap(s);
    if (s < L) { out.x = -L / 2 + s; out.z = R; out.hx = 1; out.hz = 0; out.nx = 0; out.nz = 1; out.curve = false; out.seg = 0; }
    else if (s < L + Math.PI * R) { const f = (s - L) / R; out.x = L / 2 + R * Math.sin(f); out.z = R * Math.cos(f); out.hx = Math.cos(f); out.hz = -Math.sin(f); out.nx = Math.sin(f); out.nz = Math.cos(f); out.curve = true; out.seg = 1; out.phi = f; }
    else if (s < 2 * L + Math.PI * R) { const u = s - L - Math.PI * R; out.x = L / 2 - u; out.z = -R; out.hx = -1; out.hz = 0; out.nx = 0; out.nz = -1; out.curve = false; out.seg = 2; }
    else { const f = (s - 2 * L - Math.PI * R) / R; out.x = -L / 2 - R * Math.sin(f); out.z = -R * Math.cos(f); out.hx = -Math.cos(f); out.hz = Math.sin(f); out.nx = -Math.sin(f); out.nz = -Math.cos(f); out.curve = true; out.seg = 3; out.phi = f; }
    return out;
  }
  pos(s, d, out) { const a = this.at(s, this._t || (this._t = {})); if (!out) out = { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } }; return out.set(a.x + a.nx * d, 0, a.z + a.nz * d); }
  heading(s) { const a = this.at(s, this._t2 || (this._t2 = {})); return Math.atan2(a.hx, a.hz); } // rotation.y so +Z faces along the track
  isCurve(s) { s = this.wrap(s); return (s >= this.L && s < this.L + Math.PI * this.R) || s >= 2 * this.L + Math.PI * this.R; }
  // apex of each turn (middle of the curve)
  apexes() { const { L, R } = this, c = Math.PI * R; return [L + c / 2, 2 * L + c + c / 2]; }
  // the golden racing line: inside on the turns, easing to the middle on the straights
  lineD(s) {
    const inner = -this.W / 2 + 2.3;
    s = this.wrap(s);
    const { L, R } = this, c = Math.PI * R;
    let dist;
    if (this.isCurve(s)) dist = 0;
    else if (s < L) dist = Math.min(s, L - s);
    else dist = Math.min(s - (L + c), 2 * L + c - s);
    const t = Math.min(1, dist / 32), k = t * t * (3 - 2 * t);
    return inner * (1 - k) + (-0.8) * k;
  }
  // how much further the centre line moves per metre driven at offset d (inside of a turn is shorter)
  progressRate(s, d) { return this.isCurve(s) ? this.R / Math.max(4, this.R + d * 0.5) : 1; }
}

