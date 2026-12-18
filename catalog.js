// Everything the hub wardrobe sells or awards, plus every game's trophies.
// Prices are in Gems. "earn" items are free once a game unlocks them:
//   earn: { game, flag }  -> unlocked when Hub.progress(game)[flag] is truthy
//   or a game calls Hub.unlock(game, id) with the item's id.
// Placeholder art: items marked placeholder:true use simple stand-in shapes until Julian's art/models arrive.
window.HUB_CATALOG = {
  // ---------- Avatar (3D hub character) ----------
  outfits: [
    { id: 'outfit:everyday', name: 'Everyday', body: 'default', price: 0, fixedColor: true },
    { id: 'outfit:jedi_robe', name: 'Jedi robe', body: 'jedi', earn: { game: 'jedi', flag: 'lightDone', how: 'Finish the Light side of Jedi Trials' } },
    { id: 'outfit:sith_cloak', name: 'Sith cloak', body: 'jedi', tint: '#2e2a33', earn: { game: 'jedi', flag: 'darkDone', how: 'Finish the Dark side of Jedi Trials' }, placeholder: true },
    { id: 'outfit:grey_wanderer', name: 'Grey wanderer cape', body: 'jedi', tint: '#a8a8a8', fixedColor: true, earn: { game: 'jedi', flag: 'epilogue', how: 'Find the secret Jedi epilogue' }, placeholder: true },
    { id: 'outfit:sailor', name: "Greek sailor's tunic", body: 'greek', earn: { game: 'greece', flag: 'completed', how: 'Reach the feast on Olympus' } },
    { id: 'outfit:hoplite', name: 'Hoplite armor', body: 'greek', tint: '#e8c46a', earn: { game: 'greece', flag: 'hoplite', how: 'Earn 18 stars in Voyage of the Gods' }, placeholder: true },
    { id: 'outfit:explorer', name: "Explorer's outfit", body: 'explorer', earn: { game: 'egypt', flag: 'completed', how: 'Escape the Tomb of the Scribe' } },
    { id: 'outfit:scribe', name: "Scribe's outfit", body: 'scribe', tint: '#fff4dc', earn: { game: 'egypt', flag: 'scribe', how: 'Earn all 12 stars in Tomb of the Scribe' } },
    { id: 'outfit:charioteer', name: 'Charioteer', body: 'roman', earn: { game: 'rome', flag: 'villageCup', how: 'Win the Village Cup' } },
    { id: 'outfit:charioteer_gold', name: 'Gold charioteer', body: 'roman', tint: '#ffd76a', earn: { game: 'rome', flag: 'champion', how: 'Become Champion of Rome' } }
  ],
  hats: [
    { id: 'hat:none', name: 'No hat', model: 'none', price: 0 },
    { id: 'hat:cap', name: 'Ball cap', model: 'cap', price: 0 },
    { id: 'hat:headband', name: 'Headband', model: 'headband', price: 0 },
    { id: 'hat:nemes', name: 'Pharaoh headdress', model: 'nemes', price: 60 },
    { id: 'hat:explorer', name: "Explorer's hat", model: 'explorer', earn: { game: 'egypt', flag: 'hat', how: 'Clear chamber 2 in Tomb of the Scribe' } },
    { id: 'hat:laurel', name: 'Laurel crown', model: 'laurel', earn: { game: 'greece', flag: 'completed', also: { game: 'rome', flag: 'champion' }, how: 'Reach Olympus, or become Champion of Rome' } },
    { id: 'hat:medusa', name: 'Medusa snake hair', model: 'medusa', earn: { game: 'greece', flag: 'medusa', how: 'Beat Medusa in Voyage of the Gods' }, placeholder: true },
    { id: 'hat:plumed_helmet', name: 'Roman helmet', model: 'plumed', earn: { game: 'rome', flag: 'allEvents', how: 'Pass all 16 chariot events' } },
    { id: 'hat:jedi_hood', name: 'Jedi hood', model: 'jedi_hood', earn: { game: 'jedi', flag: 'lightDone', how: 'Finish the Light side of Jedi Trials' } }
  ],
  accessories: [
    { id: 'acc:saber', name: 'My lightsaber (belt)', slot: 'saber', earn: { game: 'jedi', flag: 'saber', how: 'Build your saber in Jedi Trials' } },
    { id: 'acc:faction_cape', name: 'Faction cape', slot: 'cape', earn: { game: 'rome', flag: 'circuit2Cup', how: 'Win the Circuit 2 cup' }, placeholder: true },
    { id: 'acc:sunglasses', name: 'Sunglasses', slot: 'glasses', price: 25 },
    { id: 'acc:scribe_palette', name: "Scribe's palette", slot: 'palette', earn: { game: 'egypt', flag: 'completed', how: 'Escape the Tomb of the Scribe' }, placeholder: true }
  ],
  titles: [
    { id: 'title:royal_scribe', name: 'Royal Scribe', earn: { game: 'egypt', flag: 'scribe', how: 'Earn all 12 stars in Tomb of the Scribe' } }
  ],
  tints: ['#ffffff', '#9ec5ff', '#ff9f9f', '#a8e6a1', '#ffe08a', '#d2b4ff', '#8fe3dc', '#b8b8b8'],

  // ---------- Jedi Trials ----------
  saber: {
    slots: {
      emitter: [['classic_ring', 'Classic ring', 0], ['flared_shroud', 'Flared shroud', 0], ['curved_claw', 'Curved claw', 30], ['vented_emitter', 'Vented emitter', 'earn:Win Duel 1 in Chapter 3'], ['slanted_cut', 'Slanted cut', 0], ['double_ring', 'Double ring', 20], ['tapered_nozzle', 'Tapered nozzle', 20], ['crown_prongs', 'Crown prongs', 25], ['crystal_window', 'Crystal window', 30], ['side_vents', 'Side vents', 35]],
      switch: [['single_button', 'Single button', 0], ['double_slider', 'Double slider', 0], ['glowing_dial', 'Glowing dial', 25], ['toggle_lever', 'Toggle lever', 0], ['three_buttons', 'Three buttons', 20], ['gear_wheel', 'Gear wheel', 25], ['activation_strip', 'Glowing strip', 30]],
      grip: [['ribbed_rubber', 'Ribbed rubber', 0], ['wrapped_leather', 'Wrapped leather', 0], ['carved_wood', 'Carved wood', 25], ['ridged_metal', 'Ridged metal', 35], ['t_tracks', 'T-tracks', 0], ['diamond_knurl', 'Diamond knurl', 20], ['braided_cord', 'Braided cord', 25], ['ivory_rings', 'Ivory and bronze', 30], ['crystal_window', 'Crystal windows', 35]],
      pommel: [['round_cap', 'Round cap', 0], ['spike', 'Spike', 0], ['ring', 'Ring', 25], ['flat_disc', 'Flat disc', 25], ['stepped_cap', 'Stepped cap', 0], ['wing_guard', 'Wing guard', 25], ['lantern_cage', 'Lantern cage', 30], ['faceted_gem', 'Faceted gem', 35]],
      accents: [['none', 'None', 0], ['gold_bands', 'Gold bands', 0], ['belt_clip', 'Belt clip', 20], ['glowing_stripes', 'Glowing stripes', 30], ['dangling_charm', 'Dangling charm', 40], ['leather_strap', 'Leather strap', 0], ['copper_wire', 'Copper wire', 20], ['crystal_studs', 'Crystal studs', 30], ['glow_rings', 'Glow rings', 30]]
    },
    slotNames: { emitter: 'Emitter', switch: 'Switch', grip: 'Grip', pommel: 'Pommel', accents: 'Accents' },
    metals: [['silver', 'Silver', '#c9ced6'], ['brass', 'Brass', '#c8a24a'], ['black', 'Black', '#3a3c44'], ['white', 'White', '#f2f2f2'], ['copper', 'Copper', '#c27a4a'], ['gold', 'Gold', '#e8c04a']],
    blades: [['blue', 'Blue', '#3fa9ff', 20], ['red', 'Red', '#ff3b3b', 20], ['green', 'Green', '#3dff6e', 20], ['yellow', 'Yellow', '#ffe14d', 20], ['purple', 'Purple', '#b36bff', 20], ['orange', 'Orange', '#ff8a1f', 20],
      ['rainbow', 'Rainbow', 'rainbow', 40], ['sparkle', 'Sparkle', '#e6f6ff', 40], ['polka_dot', 'Polka dot', '#ff6bd5', 40], ['kazoo', 'Kazoo (buzzes!)', '#ffd23f', 40]]
  },
  jediGear: {
    robes: [['robe_light_1', 'Starlight travel robe', 'light', 50], ['robe_light_2', 'White and gold robe', 'light', 50], ['robe_dark_1', 'Crimson shadow cloak', 'dark', 50], ['robe_dark_2', 'Silver nebula robe', 'dark', 50]],
    sidekick: [['party_hat', 'Party hat', 15], ['bow_tie', 'Bow tie', 15], ['propeller', 'Propeller cap', 15], ['chef_hat', 'Chef hat', 15], ['tiny_cape', 'Tiny cape', 15]]
  },

  // ---------- Voyage of the Gods ----------
  boat: {
    hull: [['rowboat', 'Rowboat', 0], ['fishing', 'Fishing Boat', 60], ['bireme', 'Bireme', 120], ['trireme', 'Trireme', 200]],
    figurehead: [['owl', 'Owl', 0], ['dolphin', 'Dolphin', 30], ['pegasus', 'Pegasus', 30], ['golden_ram', 'Golden Ram', 30], ['rubber_duck', 'Rubber Duck', 30], ['grumpy_goat', 'Grumpy Goat', 30], ['snail', 'Snail', 30], ['hydra_shades', 'Hydra in Shades', 30]],
    sailPattern: [['plain', 'Plain', 0], ['waves', 'Waves', 15], ['greek_key', 'Greek Key', 15], ['owl_eyes', 'Owl Eyes', 15], ['stars', 'Stars', 15], ['stripes', 'Stripes', 15]],
    flag: [['meander', 'Meander', 0], ['wave', 'Wave', 10], ['sun', 'Sun of Helios', 10], ['trident', 'Trident', 10], ['owl', 'Owl', 10], ['laurel', 'Laurel', 10]],
    sailColors: ['#f4efe6', '#c43c2c', '#2f6fb0', '#2a9d8f', '#e8c04a', '#7b4bc4', '#1c1c1c', '#ff8fb1']
  },

  // ---------- Circus Maximus ----------
  stable: {
    horses: [['starter_pair', 'Starter pair (you name them!)', 0, 'Spd 2 Sta 3 Han 4'], ['fig', 'Fig', 60, 'Spd 3 Sta 3 Han 3'], ['rascal', 'Rascal', 80, 'Spd 3 Sta 3 Han 5'], ['olive', 'Olive', 90, 'Spd 2 Sta 5 Han 4'], ['celer', 'Celer', 90, 'Spd 4 Sta 2 Han 3'],
      ['ajax', 'Ajax', 120, 'Spd 4 Sta 4 Han 2'], ['comet', 'Comet', 140, 'Spd 5 Sta 2 Han 3'], ['senator', 'Senator', 170, 'Spd 4 Sta 4 Han 4'], ['aurelia', 'Aurelia', 220, 'Spd 5 Sta 5 Han 4']],
    chariotLevels: [[1, 0], [2, 40], [3, 80], [4, 120], [5, 180]],
    emblems: [['none', 'None', 0], ['eagle', 'Eagle', 15], ['lion', 'Lion', 15], ['dolphin', 'Dolphin', 15], ['sun', 'Sun', 15], ['owl', 'Owl', 15], ['wolf', 'Wolf', 15]],
    plumes: [['none', 'None', 0], ['red', 'Red plume', 10], ['blue', 'Blue plume', 10], ['green', 'Green plume', 10], ['white', 'White plume', 10], ['gold', 'Gold plume', 10], ['purple', 'Purple plume', 10]],
    blankets: [['none', 'None', 0], ['red', 'Red blanket', 10], ['blue', 'Blue blanket', 10], ['green', 'Green blanket', 10], ['white', 'White blanket', 10], ['gold', 'Gold blanket', 10], ['purple', 'Purple blanket', 10]],
    paints: ['#c43c2c', '#2f6fb0', '#2f8f4e', '#f4efe6', '#e8c04a', '#7b4bc4', '#1c1c1c']
  },

  // ---------- Trophies (12 + 12 + 10 + 15) ----------
  trophies: {
    jedi: [['path_of_light', 'Path of Light', 'Finish the Light side'], ['path_of_shadow', 'Path of Shadow', 'Finish the Dark side'], ['two_paths_one_avi', 'Two Paths, One Avi', 'See the secret epilogue'],
      ['true_hero', 'True Hero', 'Light side, Hero ending'], ['grey_wanderer', 'Grey Wanderer', 'Light side, Tempted ending'], ['sith_triumphant', 'Sith Triumphant', 'Dark side, Triumph ending'],
      ['return_to_the_light', 'Return to the Light', 'Dark side, Redemption ending'], ['untouchable', 'Untouchable', 'Win a duel without being hit'], ['soup_saver', 'Soup Saver', 'Help Gub in the market'],
      ['holocron_hunter', 'Holocron Hunter', 'Find all 18 holocrons on one side'], ['riddle_master', 'Riddle Master', 'Answer every riddle with no hints'], ['kazoo_knight', 'Kazoo Knight', 'Win a duel with the kazoo blade']],
    greece: [['first_voyage', 'First Voyage', 'Set sail from Ithaca'], ['riddle_master', 'Riddle Master', 'Out-think the Sphinx'], ['cloud_rider', 'Cloud Rider', "Fly through Pegasus's gates"], ['potion_pro', 'Potion Pro', "Solve Circe's potions"],
      ['woolly_escape', 'Woolly Escape', 'Sneak past the Cyclops'], ['mirror_master', 'Mirror Master', 'Outwit Medusa with mirrors'], ['hydra_tamer', 'Hydra Tamer', 'Solve the Hydra puzzle'], ['thread_runner', 'Thread Runner', 'Escape the labyrinth'],
      ['steady_captain', 'Steady Captain', 'Sail the strait safely'], ['feast_of_olympus', 'Feast of Olympus', 'Serve the gods their feast'], ['hoplite', 'Hoplite', 'Earn 18 stars'], ['beast_keeper', 'Beast Keeper', 'Collect all 10 beast cards']],
    egypt: [['first_light', 'First Light', 'Light the tomb'], ['name_in_stone', 'Name in Stone', 'Write your name in a cartouche'], ['champollion', 'Champollion', 'Decode Ptolemy and Cleopatra on the first try'],
      ['royal_accountant', 'Royal Accountant', 'Solve every treasury puzzle before the sand runs out'], ['big_numbers', 'Big Numbers', 'Read a number over 1,000'], ['stargazer', 'Stargazer', 'Align Sopdet and Sah'],
      ['light_as_a_feather', 'Light as a Feather', 'Balance the scales on the first try'], ['free_at_last', 'Free at Last', 'Escape the tomb'], ['secret_keeper', 'Secret Keeper', 'Find all 4 secrets'], ['royal_scribe', 'Royal Scribe', 'Earn all 12 stars']],
    rome: [['first_palm', 'First Palm', 'Win any race'], ['egg_and_dolphin', 'Egg and Dolphin', "Finish the 7-lap Emperor's Cup"], ['shipwreck_survivor', 'Shipwreck Survivor', 'Finish a race after 5 bumps'],
      ['slipstream', 'Slipstream', 'Draft behind rivals for 10 seconds'], ['tight_turner', 'Tight Turner', 'Hit every inside line in one race'], ['four_horse_team', 'Four-Horse Team', 'Drive a quadriga for the first time'],
      ['old_faithful', 'Old Faithful', 'Win a cup with both starter horses'], ['golden_chariot', 'Golden Chariot', 'Reach chariot level 5'], ['full_stable', 'Full Stable', 'Own all 8 market horses'],
      ['brutus_who', 'Brutus Who?', 'Beat Brutus in all four cups'], ['emperor_s_favourite', "Emperor's Favourite", 'Become Champion of Rome'], ['champion_of_rome', 'Champion of Rome', 'Earn all 48 stars'],
      ['chicken_friend', 'Chicken Friend', 'Finish a village race without startling a chicken', true], ['photo_finish', 'Photo Finish', 'Win a race by under half a second', true], ['legend_of_the_circus', 'Legend of the Circus', 'Beat the ghost of Diocles', true]]
  }
};
