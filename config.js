// Avi's Adventure Hub settings.
// Passwords are stored as SHA-256 hashes so they aren't readable at a glance.
// To make a new hash: in any browser console run
//   crypto.subtle.digest('SHA-256', new TextEncoder().encode('newpassword')).then(b=>console.log([...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')))
// Passwords can also be changed on the iPad itself in parent mode (saved on that device only).
window.HUB_CONFIG = {
  playerName: "Avi",
  unlockHash: "166a73112532054434c5de387c9523623b20256e2889b445729d1042d117b499",
  parentHash: "151b435290686dfc018c6e2c667093679d06a8cd1500031fc4d1e4c93c41a5da",
  games: [
    { id: "jedi",   title: "Jedi Trials",        tagline: "Light side or dark side?",           art: "art/card_jedi.jpg",   url: "games/jedi/" },
    { id: "greece", title: "Voyage of the Gods", tagline: "Sail the islands, collect monsters", art: "art/card_greece.jpg", url: "games/greece/" },
    { id: "egypt",  title: "Tomb of the Scribe", tagline: "Read the glyphs, escape the tomb",   art: "art/card_egypt.jpg",  url: "games/egypt/" },
    { id: "rome",   title: "Circus Maximus",     tagline: "Race chariots, become champion",     art: "art/card_rome.jpg",   url: "games/rome/" }
  ]
};
