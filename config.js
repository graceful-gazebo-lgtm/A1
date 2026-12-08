// Avi's Adventure Hub settings.
// Passwords are stored as SHA-256 hashes so they aren't readable at a glance.
// To make a new hash: in any browser console run
//   crypto.subtle.digest('SHA-256', new TextEncoder().encode('newpassword')).then(b=>console.log([...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')))
// Passwords can also be changed on the iPad itself in parent mode (saved on that device only).
window.HUB_CONFIG = {
  playerName: "Avi",
  unlockHash: "7bde906661fb5217560b095c4e4482f7ed8d601b35e3169d13ae5d391e31e94d",
  parentHash: "617587eb68035531508bbb98c13aaf928fc3b9be921169710aef7dd16cd35804",
  games: [
    { id: "jedi",   title: "Jedi Trials",        tagline: "Light side or dark side?",           art: "art/card_jedi.jpg",   url: "games/jedi/" },
    { id: "greece", title: "Voyage of the Gods", tagline: "Sail the islands, collect monsters", art: "art/card_greece.jpg", url: "games/greece/" },
    { id: "egypt",  title: "Tomb of the Scribe", tagline: "Read the glyphs, escape the tomb",   art: "art/card_egypt.jpg",  url: "games/egypt/" },
    { id: "rome",   title: "Circus Maximus",     tagline: "Race chariots, become champion",     art: "art/card_rome.jpg",   url: "games/rome/" }
  ]
};
