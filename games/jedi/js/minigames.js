// Mini-game registry. Each game is an async function (host, ctx) => 'win' | 'lose'.
// Real games replace the placeholders as they are built (step 2 onward).
const INFO = {
  saber_drills: { title: 'Saber Drills', how: 'Watch for the glow, then swipe that way to block the zap.' }
};

const registry = {};
export function register(id, fn) { registry[id] = fn; }

function placeholder(host, id) {
  const info = INFO[id] || { title: id.replace(/_/g, ' '), how: 'This trial is still being built.' };
  return new Promise((resolve) => {
    host.innerHTML = '<div class="mg"><div class="mg-head"><h2></h2></div><div class="mg-center"><p class="how"></p>' +
      '<p style="font-size:17px">Placeholder while this trial is built. Pick how it went:</p>' +
      '<div style="display:flex;gap:16px"><button class="btn primary" data-r="win">I won</button><button class="btn" data-r="lose">I lost</button></div></div></div>';
    host.querySelector('h2').textContent = info.title;
    host.querySelector('.how').textContent = info.how;
    host.querySelectorAll('[data-r]').forEach((b) => b.addEventListener('click', () => resolve(b.dataset.r)));
  });
}

export async function runMinigame(id, ctx) {
  const host = document.getElementById('minigame');
  host.hidden = false; host.dataset.mg = id;
  if (/[?&]autowin/.test(location.search)) { host.hidden = true; return 'win'; } // test hook for automated play-throughs
  try { return await (registry[id] ? registry[id](host, ctx) : placeholder(host, id)); }
  finally { host.hidden = true; host.innerHTML = ''; }
}
