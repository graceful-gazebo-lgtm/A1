// The Strait of Messina: a sail run past rocks and Scylla's grabbing heads (warning shadows first),
// then a timing section: tap DASH while Charybdis's whirlpool is calm.
(function () {
  G.games.strait = {
    start(host, ctx) {
      const r = ctx.round, ts = ctx.timeScale === 0 ? 0.6 : Math.max(0.6, ctx.timeScale);
      const runLen = [0, 20, 25, 30][r], dashes = [0, 1, 2, 3][r];
      let totalHits = 0, alive = true, runner = null;
      G.art.scene(host, 'greece_bg_sail_strait');
      const startRun = () => {
        G.audio.sfx('set_sail');
        host.querySelectorAll('canvas, .mg-center').forEach((e) => e.remove());
        let next = 1, nextHead = 3;
        runner = G.runner({
          host, boat: G.api.boat(), duration: runLen, bg: 'greece_bg_sail_strait', bgStatic: true, bgHorizon: 0.69, speed: 330 * ts * (r === 3 ? 1.15 : 1), top: 120,
          theme: { sky: '#5a7aa0', sky2: '#9ab0c8', sea: '#1f5a8a', sea2: '#0f3050' },
          hudText: (st) => '💥 ' + st.hits + '/3 bumps',
          spawn(t, a) {
            if (t > next && t < runLen - 2) {
              next = t + (r === 1 ? 1.3 : r === 2 ? 1.05 : 0.9) + Math.random() * 0.5;
              a.add({ kind: 'rock', emoji: '🪨', x: 1260, y: a.laneY(Math.floor(Math.random() * 3)), size: 70 });
            }
            if (t > nextHead && t < runLen - 3) {
              nextHead = t + (r === 1 ? 4 : r === 2 ? 3.2 : 2.6);
              const lane = Math.floor(Math.random() * 3);
              G.audio.kit('growl', { pitch: 1.2 });
              // Scylla head: shadow for 1.2 s at the boat's x, then grabs for 0.7 s
              a.add({ kind: 'head', x: 230, speed: 0, y: a.laneY(lane), life: 0, active: false, r: 60, ry: 50,
                update(dt) { this.life += dt * ts; this.active = this.life > 1.2 && this.life < 1.9; if (this.life > 2.1) this.dead = true; },
                draw(c, it) {
                  c.textAlign = 'center'; c.textBaseline = 'middle';
                  if (it.life < 1.2) { c.fillStyle = 'rgba(0,0,0,' + (0.15 + it.life * 0.25) + ')'; c.beginPath(); c.ellipse(it.x, it.y, 80, 34, 0, 0, 7); c.fill(); c.font = '30px sans-serif'; c.fillText('⚠️', it.x, it.y); }
                  else {
                    const im = G.art.img('greece_char_scylla');
                    if (G.art.ready(im)) { const k = Math.min(1, (it.life - 1.2) / 0.2), h = 200 * k, w = h * im.naturalWidth / im.naturalHeight; c.drawImage(im, it.x - w / 2, it.y + 40 - h, w, h); }
                    else { c.font = '90px sans-serif'; c.fillText('🐙', it.x, it.y - 10); }
                  }
                  c.textBaseline = 'alphabetic';
                } });
            }
          },
          drawBack(c, st, a) { if (G.art.url('greece_bg_sail_strait')) return; c.font = '80px sans-serif'; c.textAlign = 'center'; c.fillText('🪨🐙', 900, a.top - 20); c.fillText('🌀', 300, a.top - 20); },
          onHit(it, a) {
            totalHits++;
            if (a.st.hits >= 3) { a.st.paused = true; ctx.bonk('Three bumps! Back to the start of the strait.'); setTimeout(() => { if (!alive) return; a.stop(); startRun(); }, 1300); }
          },
          onEnd() { if (alive) whirlpool(); }
        });
      };

      function whirlpool() {
        host.querySelectorAll('canvas').forEach((e) => e.remove());
        let done = 0, phase = 0, raf = 0, last = performance.now(), locked = false, frozen = 0;
        const box = document.createElement('div'); box.className = 'mg-center';
        box.innerHTML = '<style>.wp{font-size:200px;transition:transform .1s}.gauge{position:relative;width:700px;height:46px;border-radius:23px;background:linear-gradient(90deg,#c0392b 0,#e67e22 30%,#27ae60 42%,#27ae60 58%,#e67e22 70%,#c0392b 100%);border:4px solid #fff}.gauge i{position:absolute;top:-12px;width:12px;height:62px;background:#fff;border-radius:5px;box-shadow:0 0 8px #000}</style>' +
          '<div class="mg-msg" id="wpMsg">Charybdis! Tap DASH to stop the needle. Stop it in the green (calm) part!</div><div class="wp" id="wp">' + (G.art.url('greece_whirlpool') ? '<img src="' + G.art.url('greece_whirlpool') + '" alt="" style="width:260px;height:260px;border-radius:50%;display:block;margin:26px 0;box-shadow:0 0 0 6px rgba(255,255,255,.5),0 10px 30px rgba(0,0,0,.6)">' : '🌀') + '</div><div class="gauge"><i id="needle"></i></div>' +
          '<button class="btn primary" id="dash" style="min-width:260px;min-height:90px;font-size:32px">⛵ DASH!</button><div class="mg-msg" id="wpCount"></div>';
        host.append(box);
        const needle = box.querySelector('#needle'), wp = box.querySelector('#wp');
        const count = () => { box.querySelector('#wpCount').textContent = 'Dashes: ' + done + ' / ' + dashes; };
        count();
        function frame(now) {
          if (!alive) return;
          const dt = Math.min(0.05, (now - last) / 1000); last = now;
          // after a tap the needle stays put for a moment so you can see exactly where you stopped it
          if (frozen > 0) { frozen -= dt; if (frozen <= 0) needle.style.background = '#fff'; raf = requestAnimationFrame(frame); return; }
          if (!G.paused) phase += dt * (1.3 + r * 0.35) * ts;
          const p = (Math.sin(phase) + 1) / 2; // 0..1
          needle.style.left = (p * 690) + 'px';
          wp.style.transform = 'rotate(' + (phase * 120) + 'deg) scale(' + (0.8 + Math.abs(p - 0.5)) + ')';
          box.dataset.p = p;
          raf = requestAnimationFrame(frame);
        }
        box.querySelector('#dash').addEventListener('pointerdown', (e) => { // pointerdown, not click: the needle stops the instant the finger lands
          e.preventDefault();
          if (locked || frozen > 0) return;
          const p = +box.dataset.p;
          const good = p > 0.40 && p < 0.60;
          frozen = good ? 0.9 : 1.2; needle.style.background = good ? '#7fe0a0' : '#ff7a6a';
          if (good) {
            done++; ctx.sfx('dash'); count();
            box.querySelector('#wpMsg').textContent = done < dashes ? 'Whoosh! Wait for the next calm...' : 'Through the strait!';
            if (done >= dashes) { locked = true; setTimeout(() => { cancelAnimationFrame(raf); if (!alive) return; if (totalHits === 0) ctx.trophy('steady_captain'); ctx.done({ perfect: totalHits === 0 }); }, 1100); }
          } else { totalHits++; G.audio.sfx('whirl_fail'); ctx.bonk('Spun around! Wait for the green.'); }
        });
        ctx.setHint(() => ctx.toast('Watch the needle swing. Tap DASH just as it reaches the middle.'));
        raf = requestAnimationFrame(frame);
      }

      if (/[?&]wp=1/.test(location.search)) { whirlpool(); return () => { alive = false; }; } // test link: straight to the whirlpool
      const intro = document.createElement('div'); intro.className = 'mg-center';
      intro.innerHTML = '<div class="mg-msg">Tap the top, middle or bottom of the sea to change lanes.<br>⚠️ means a Scylla head is about to grab that lane!</div>';
      const go = document.createElement('button'); go.className = 'btn primary'; go.textContent = 'Into the strait!';
      go.onclick = startRun; intro.append(go); host.append(intro);
      ctx.setHint(() => ctx.toast('Move away from any lane with a ⚠️ shadow, and steer around the rocks.'));
      return () => { alive = false; if (runner) runner.stop(); };
    }
  };
})();
