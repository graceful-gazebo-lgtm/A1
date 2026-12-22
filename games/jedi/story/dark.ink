// =====================================================================
// DARK SIDE: six chapters
// =====================================================================

=== dark_ch1 ===
~ side = "dark"
~ chapter = 1
# chapter:1:The Summons
# bg:korvax_exterior
# chars:
# holocron:d1a
Three weeks after the night in the scrap yard, lightning split the sky over Korvax. Rivers of lava glowed around a black fortress with tall red windows.
Deep inside, an apprentice named {sith_name} was practicing his most fearsome scowl in a polished helmet.
# chars:hex:neutral:right
HEX: Bzzt. Scowl rating: four out of ten. You look like you need a nap.
Hex was a floating Imperial probe droid with dangling arms and one red eye. He had been assigned to watch the new apprentice. He complained about it constantly.
# page
# chars:morvane:angry:left, hex:worried:right
The doors slammed open. Inquisitor Morvane swept in, his cape swirling behind him. He had practiced that swirl for years.
MORVANE: {sith_name}! What a ridiculous name. Only Lord Vader should be called Darth.
MORVANE: ...Fine. Keep it. It is very [[fearsome]]. Now, show me your training.
* [Bow deeply]
    MORVANE: Good. Respect. I like respect.
* [Do your scowl]
    MORVANE: Hmm. Five out of ten.
    HEX: I said four.
- -> drills

= drills
# bg:korvax_pit
# chars:morvane:neutral:left
Three saber drones rose out of the training pit, red eyes glowing.
MORVANE: Watch for the glow. Block where it comes from. Do not embarrass me. # minigame:saber_drills
* [Begin the trial]
-
~ lose_check()
{ last_result == "win":
    The last drone spun away and crashed into a wall. Morvane nodded, which for him was practically a hug.
- else:
    A drone bonked {sith_name} on the head. Then Hex zipped in and zapped it with a spark. It dropped like a rock.
    HEX: You are welcome. I accept payment in oil.
}
-> lava

= lava
# bg:korvax_lava
# chars:morvane:neutral:left, hex:worried:right
# holocron:d1b
MORVANE: A true apprentice of the dark side builds his own lightsaber. And every lightsaber needs a [[kyber]] crystal.
He pointed across a river of bubbling lava. On the far side was an iron door.
MORVANE: The crystal vault is over there. Make a path. Pull those stone pillars into the lava with the Force.
HEX: If you fall in, can I have your room? # minigame:bridge_stones
* [Begin the trial]
-
~ lose_check()
The last pillar sank into the lava with a hiss, making a row of stepping stones. {sith_name} hopped across without even singeing his boots.
MORVANE: Adequate. Very adequate. Do not let it go to your head.
-> vault

= vault
# bg:vault_entry
# chars:hex:surprised:right
Behind the iron door was a long corridor of cages. Inside every cage was a crystal, glowing in the dark.
HEX: The Empire collects these. From all over the galaxy. Bzzt. Creepy.
# page
# bg:vault_path
# chars:morvane:neutral:left
Very faintly, from somewhere deep in the vault, came a humming tune. It sounded almost sad, like it had been locked up for a long time.
MORVANE: A crystal calls to its owner. Sing its song back to it, and it will answer you. # minigame:crystal_call
* [Begin the trial]
-
~ lose_check()
{ last_result == "win":
    As {sith_name} finished the tune, every crystal in the vault hummed back. The doors at the end slid open.
- else:
    A few notes came out wrong. But the crystals hummed the tune once more, patiently, and the doors at the end slid open anyway.
}
-> crystal_choice

= crystal_choice
# bg:vault_heart
# chars:
# prop:crystals
At the heart of the vault was a round chamber. Six large kyber crystals floated in beams of light: blue, green, yellow, purple, orange and red.
MORVANE: Choose. The crystal you choose will tell me what kind of apprentice you truly are. # minigame:crystal_pick
* [Begin the trial]
-
{sith_name} reached into the beam and closed his fingers around the {crystal} crystal. It felt warm, and it hummed just for him.
{ crystal == "red":
    MORVANE: Red. Of course. Excellent. Very traditional.
- else:
    MORVANE: {crystal}? For a dark-side apprentice? How... unexpected. Lord Vader will find it interesting. I hope.
}
-> workshop

= workshop
# bg:korvax_forge
# chars:morvane:neutral:left, hex:happy:right
# holocron:d1c
# prop:hilt5+hilt6+hilt7
In the forge, Morvane threw open a black metal chest. Inside lay lightsaber parts: claws and rings, grips and switches, all gleaming in the red light.
MORVANE: The crystal is the heart. The hilt is your face to the galaxy. Make it fearsome.
HEX: Or at least make it not fall apart. # minigame:workshop
* [Begin the trial]
-
{sith_name} held his finished lightsaber. It felt like a part of his own arm.
MORVANE: Hmm. Yes. That will frighten a Rebel or two. Possibly three.
-> kael

= kael
# bg:korvax_pit
# chars:kael:determined:right, morvane:neutral:left
A lanky boy with spiky hair leaned against the wall, arms folded. It was Kael, Morvane's other apprentice. He looked at the new saber and smirked.
KAEL: Nice toy. Lord Vader would never pick you. He'll pick me.
{sith_name} felt a hot flash of anger. Morvane raised a gloved hand.
MORVANE: Breathe, apprentice. Anger is a tool. A tool must be held carefully. # minigame:focus_fire
* [Begin the trial]
-
KAEL: Well? Got nothing to say? # timed:15
* [Stay calm and focused]
    ~ light = light + 1
    AVI: We'll see who Vader picks.
    Kael blinked. He had expected a fight. For a moment, he almost looked impressed.
* [Let your anger flare]
    ~ dark = dark + 1
    {sith_name}'s eyes flashed. The training drones rattled in the corner all by themselves.
    MORVANE: Yes! Feel that power. But control it.
- -> summons

= summons
# bg:korvax_throne
# chars:morvane:happy:left, kael:surprised:right
A blue hologram flickered to life in the middle of the throne room. A tall figure in black armor. His slow, mechanical breathing filled the hall.
"Inquisitor. The Rebels destroyed my station at Yavin. Now they hide. Their new base is hidden in a coded star map, split into three pieces. Find it."
The hologram vanished.
# page
# chars:morvane:happy:left, hex:surprised:right
Morvane looked so happy he almost danced. Then he remembered he was a fearsome Inquisitor and stopped.
MORVANE: Lord Vader spoke to us! Spies say the map can only be decoded by an [[ancient]] crystal called the Heartstone. You two will find all three pieces. Together.
Kael and {sith_name} looked at each other. Neither of them looked happy about the word "together."
HEX: Oh good. A team-building exercise. # chapter_end:1
-> dark_ch2

=== dark_ch2 ===
~ chapter = 2
# chapter:2:The First Map Piece
# bg:brixx_ship
# chars:brixx:happy:right
# holocron:d2a
Morvane's spies had found a smuggler who knew where the first map piece was hidden. His name was Captain Brixx, and his ship smelled like old socks and spicy noodles.
BRIXX: Welcome, welcome! Captain Brixx, at your service, for a price! Would you like to hear a song first? I wrote it myself!
HEX: Please, no.
# page
# chars:brixx:neutral:right, hex:worried:left
BRIXX: You want the first map piece. It's hidden in the Lumen Archive, a secret Jedi library in a purple nebula. I have the coordinates and the door code. But nothing in this galaxy is free, young Sith.
BRIXX: Let's do business. And no cheating. My numbers are very complicated. # minigame:bargain_brixx
* [Begin the trial]
-
~ lose_check()
{ last_result == "win":
    BRIXX: Ha! You're sharper than you look. Fine. Here are the coordinates.
- else:
    BRIXX: Pleasure doing business! Hee hee. I may have charged you a little extra.
}
-> deal

= deal
# page
# chars:brixx:happy:right
Brixx held out the data chip. Then he turned around to tune his guitar, leaving his credit box wide open.
HEX: Psst. Bzzt. You could take your credits back. He would never notice.
* [Keep the deal and pay him]
    ~ brixx_kept = true
    ~ light = light + 1
    {sith_name} left the credits where they were.
    BRIXX: An honest Sith! Ha! I'll remember you, kid. Brixx always remembers.
* [Sneak your credits back]
    ~ brixx_kept = false
    ~ dark = dark + 1
    {sith_name} quietly scooped the credits back into his pocket while Brixx strummed away.
    HEX: Smooth. Very smooth. Also very mean. I approve.
- -> archive

= archive
# bg:archive_exterior
# chars:hex:neutral:right
# holocron:d2b
The Lumen Archive floated in the nebula, shaped like a giant open book.
HEX: Scanning. One guard droid at the east door. Very tall. Very boring. Probably very easy to trick.
At the door stood a gangly droid with a long neck and a blinking light on its head.
HEX: Use the mind trick Morvane taught you. Pick your words carefully. # minigame:guard_trick
* [Begin the trial]
-
~ lose_check()
{ last_result == "win":
    The guard droid stepped aside and politely held the door open.
- else:
    The guard droid got so confused it sat down on the floor. {sith_name} stepped right over it.
}
-> inside

= inside
# bg:archive_stacks
# chars:hex:surprised:right
Inside, shelves of glowing scrolls stretched up into the darkness.
WHOOP! WHOOP! Red lights flashed. Somewhere, an alarm was going off.
HEX: Uh oh. That droid must have called for help before you tricked it. Someone is coming!
# page
# bg:archive_vault
# chars:hex:worried:right
Hex's red eye swept the shelves.
HEX: There! Top shelf, glowing canister. The map piece!
# prop:map1
{sith_name} reached out with the Force. The canister flew down into his hands. Inside was a jagged piece of glowing star map.
From the far end of the hall came footsteps, and the hum of a lightsaber. Someone else was in the archive.
HEX: Time to go. Now. Immediately. Possibly sooner.
# page
# bg:shuttle_night
# chars:morvane:neutral:left, hex:neutral:right
Late that night, a small blue hologram of Morvane flickered on above {sith_name}'s bunk.
MORVANE: The first piece. Well done. ...Do not tell anyone I said that.
MORVANE: On this hunt you may meet an old Jedi called Oren Vale. Long ago, I was HIS apprentice. He was always too busy telling jokes to notice how hard I worked.
For a moment, Morvane did not look fearsome at all. He looked a little sad.
* [Tell him you notice]
    ~ light = light + 1
    AVI: I notice how hard you work, Master.
    MORVANE: ...Hmph. Go to sleep, apprentice.
    The hologram flickered off. But just before it did, {sith_name} was almost sure he saw a smile.
* [Ask if Oren was a good teacher]
    AVI: Was he a good teacher?
    MORVANE: That is not the point! Go to sleep!
    The hologram snapped off.
    HEX: Bzzt. That means yes.
- 
# page
# bg:brixx_ship
# chars:kael:neutral:right
# holocron:d2c
Back on the ship, Kael was waiting. For once, he did not smirk.
KAEL: You got the first piece. Not bad. Morvane's spies say the second piece is in the Dunemarket on Sarrow. A dealer there has it.
KAEL: I'll scout the market. You grab the piece. Don't mess it up.
HEX: He is starting to like you. I can tell. His scowl is only three out of ten. # chapter_end:2
-> dark_ch3

=== dark_ch3 ===
~ chapter = 3
# chapter:3:The Market Chase
# bg:market_street
# chars:
# holocron:d3a
Sarrow was a desert planet with two suns, and the Dunemarket was the busiest, loudest, smelliest place {sith_name} had ever seen.
He pulled his hood low. Apprentices of the Empire were not popular here.
# page
# bg:market_soup
# chars:gub:happy:right, hex:neutral:left
GUB: Soup! Hot soup! Best soup on Sarrow!
A round, cheerful alien with four arms was stirring four pots at once. His name, said the sign, was Gub.
HEX: Do not eat the soup. I scanned it. It contains... happiness. Disgusting.
Across the square, {sith_name} spotted the dealer: a nervous little alien holding a glowing map piece.
# page
# chars:sera:determined:right
# prop:map2
{sith_name} grabbed the map piece and dropped a bag of credits in the dealer's hand. But as he turned, a girl in a patched Rebel jacket blocked his path.
SERA: That map piece belongs to the Rebellion. Hand it over.
Behind her, two Rebel troopers raised their stun blasters.
HEX: Rebels! Deflect the bolts! # minigame:blaster_deflect
* [Begin the trial]
-
~ lose_check()
{ last_result == "win":
    {sith_name}'s blade flashed. The stun bolts bounced away into a pile of melons, and the troopers dove for cover.
- else:
    A bolt fizzed past {sith_name}'s ear. Then Hex dropped a smoke pellet, and the whole square filled with purple fog.
}
-> gub

= gub
# bg:market_soup
# chars:gub:surprised:right
{sith_name} ran. Sera ran after him.
CRASH! As Sera chased him around a corner, Gub's soup cart wobbled, tipped and crashed to the ground. Gub slipped in the soup with a SPLAT.
GUB: My soup! Somebody help!
Sera stopped to help Gub. {sith_name} could get away right now. # timed:15
* [Help Gub too]
    ~ gub_helped = true
    ~ light = light + 1
    {sith_name} stopped. He lifted the cart with the Force and set it back on its wheels.
    GUB: A kind heart under a dark hood! Gub never forgets a kindness! # trophy:soup_saver
    Sera stared at him, confused. That gave him a head start.
* [Run while she's busy]
    ~ dark = dark + 1
    {sith_name} slipped away into the crowd while Sera helped Gub up.
    HEX: Efficient. Heartless, but efficient.
- -> chase

= chase
# bg:chase_mid
# chars:
# holocron:d3b
Sera was fast. Very fast. She leapt over carts and swung under awnings.
{sith_name} ran harder, the Force humming in his legs.
HEX: Docking bay, straight ahead! Dodge the carts! Jump the crates! # minigame:market_chase
* [Begin the trial]
-
~ lose_check()
{ last_result == "win":
    {sith_name} skidded into the docking bay with Sera only a few steps behind.
- else:
    Sera nearly caught him. But a big friendly dune lizard wandered into her path and sat down. She could not get around it.
}
-> duel

= duel
# bg:market_dock
# chars:sera:determined:right
Sera ignited a blue lightsaber, borrowed from her Master for the mission.
SERA: My mom is on the Rebel convoy. If the Empire finds it, she has nowhere left to go.
SERA: I don't want to fight you. But I will, if I have to.
AVI: Then you'll have to.
HEX: Ooh, dramatic. I am recording this. # minigame:duel_1
* [Begin the trial]
-
~ lose_check()
{ last_result == "win":
    {sith_name} knocked Sera's saber out of her hand. It skittered across the floor.
- else:
    Sera knocked {sith_name} into a pile of crates. But Hex zoomed in and flashed his light right in her eyes, and she stumbled back.
}
-> escape

= escape
# bg:hyperspace
# chars:hex:happy:right
# holocron:d3c
{sith_name} leapt aboard the ship. Hex slammed the door.
Inside, Hex handed him a small part with a crackle of sparks.
HEX: Your emitter got scorched. Here. A vented emitter, from the Imperial supply crate. Stops the blade overheating. Also looks cool. I have taste.
# page
# bg:shuttle_night
# chars:kael:sad:right
Kael was sitting alone by the window, staring at the stars.
KAEL: Can I tell you something? Morvane says I'm only useful as long as I win. If I lose too many times, Lord Vader won't want me anymore. Nobody will.
* [Tell him you've got his back]
    ~ friend_bond = true
    ~ light = light + 1
    AVI: Then we don't lose. And if we do, we lose together. I've got your back, Kael.
    Kael looked at him for a long moment. Then he bumped his shoulder, gently.
    KAEL: ...Thanks. Partner.
* [Tell him to toughen up]
    ~ dark = dark + 1
    AVI: Then don't lose. Toughen up.
    KAEL: Yeah. Right. Toughen up.
    He turned back to the window.
- 
# page
# bg:hyperspace
# chars:kael:neutral:right
KAEL: Morvane says the third piece is on a Rebel convoy near the gas giant Oberix. A TIE squadron is already on its way. We'll meet them there.
KAEL: But we need a fast jump. Sera's friends are right behind us.
HEX: Plot the course, apprentice. Quickly. I would like to keep all my bolts. # minigame:hyperspace
* [Begin the trial]
-
~ lose_check()
The stars stretched into long lines, and the ship leapt into hyperspace, leaving the Rebels behind. # chapter_end:3
-> dark_ch4

=== dark_ch4 ===
~ chapter = 4
# chapter:4:The Convoy
# bg:oberix_space
# chars:
# holocron:d4a
They came out of hyperspace above Oberix, a huge orange planet striped like a candy. Below them, a line of slow, chunky Rebel freighters crawled past it.
A squadron of TIE fighters screamed past on both sides.
KAEL: Our orders: disable the convoy's engines and grab the cargo pod with the third piece.
# page
# bg:cockpit_dark
# chars:hex:worried:right
The Rebel freighters had starfighters guarding them. They swooped in, blasters flashing.
HEX: Incoming! Shields up, apprentice! And try not to scratch the paint! # minigame:starship
* [Begin the trial]
-
~ lose_check()
{ last_result == "win":
    # prop:map3
    The cargo pod clanged into the hold. The third map piece was theirs!
- else:
    The Rebel fighters drove the TIEs back. But in the chaos, Kael's tractor beam caught the cargo pod anyway.
}
-> families

= families
# bg:cockpit_dark
# chars:hex:worried:right
Through the window, {sith_name} saw one of the freighters up close. Families were hurrying into escape pods. A mechanic in a greasy apron was lifting a little kid inside.
He remembered what Sera had said. My mom is on that convoy.
A TIE pilot's voice crackled over the comm: "Target the escape pods next."
* [Order the TIEs to leave the pods alone]
    ~ rival_seen = true
    ~ light = light + 1
    AVI: All fighters! Hold your fire on the escape pods! That's an order!
    The comm went silent. Then, one by one, the TIEs peeled away.
    HEX: Bzzt. You do not actually outrank them. But they believed you.
* [Say nothing]
    ~ dark = dark + 1
    {sith_name} looked away from the window.
    HEX: ...The pods got away anyway. Rebel fighters covered them.
- -> hex

= hex
# bg:freighter
# chars:hex:sad:right
# holocron:d4b
When the shaking stopped, {sith_name} heard a sad little buzz.
Hex was floating upside down. His eye flickered. A blast had scrambled his wires.
HEX: Bzzt... I feel... strange... I think... I like... soup...
That was very bad. Hex hated soup. {sith_name} opened the panel on Hex's side. Wires everywhere. # minigame:logic_hex
* [Begin the trial]
-
~ lose_check()
Hex blinked, spun upright and shook himself.
HEX: I am back! And I still hate soup. Thank you. If you tell anyone I said thank you, I will deny it.
-> nima

= nima
# bg:freighter
# chars:nima:worried:right, kael:determined:left
In the cargo hold, they found a young Rebel pilot with big goggles, hiding behind a crate. Her name was Nima.
KAEL: A Rebel pilot! Morvane will reward us if we bring her in.
Nima looked at {sith_name}. She was scared, but she did not look away.
NIMA: Please. My friends are on those freighters. I just want to get them somewhere safe.
* [Let Nima go]
    ~ nima_trust = 1
    ~ light = light + 1
    AVI: Go. Get out of here before Morvane arrives.
    Nima stared at him. Then she ran for an escape pod.
    NIMA: I won't forget this!
    KAEL: Are you crazy? Morvane will be furious!
    AVI: Then don't tell him.
* [Capture her for Morvane]
    ~ nima_trust = 0
    ~ dark = dark + 1
    {sith_name} raised his hand, and the cargo door slid shut. Nima was trapped.
    KAEL: Morvane will be so pleased with us.
    But later, when they checked the cell, it was empty. Nima had escaped through an air vent.
- -> heartstone_news

= heartstone_news
# bg:korvax_throne
# chars:morvane:happy:left, kael:neutral:right
# holocron:d4c
# prop:map1+map2+map3
Back on Korvax, Morvane laid the three map pieces side by side. They glowed, but the symbols made no sense at all.
MORVANE: Only the Heartstone can decode them. It lies in a temple carved inside a drifting asteroid, at the edge of the Kessel Belt.
MORVANE: The Jedi will be going there too. That old fool Oren Vale and his little Padawans. Beat them to it. Lord Vader is watching!
He did a cape swirl. It was his best one yet. # chapter_end:4
-> dark_ch5

=== dark_ch5 ===
~ chapter = 5
# chapter:5:The Asteroid Temple
# bg:asteroid_field
# chars:
# holocron:d5a
Huge rocks tumbled silently through space. In the middle of them all drifted one enormous asteroid, carved with ancient Jedi symbols.
They landed on the dark face of the asteroid, where the sun never shone.
HEX: My scanners say almost no gravity inside. Try not to float away. I will not come after you.
# page
# bg:asteroid_gate_east
# chars:kael:surprised:right, hex:happy:left
Inside, {sith_name} bounced off the floor and drifted up toward the ceiling. Kael grabbed his boot and pulled him back down.
KAEL: Focus! There's a gate made of floating blocks. They've drifted out of place.
HEX: Push them back. But remember: no gravity. A block keeps going until it hits something. # minigame:drifting_gate
* [Begin the trial]
-
~ lose_check()
The great gate rumbled open. Cold blue light spilled out.
-> sentinels

= sentinels
# bg:asteroid_grid
# chars:
Beyond the gate was a wide stone floor with glowing chasms cut across it. Statues made of glowing crystal stood in rows.
Their eyes flickered on. They began to march.
KAEL: Crystal sentinels! Push them into the chasms!
HEX: I can freeze one for a moment. Use me wisely. I am very valuable. # minigame:sentinels_1
* [Begin the trial]
-
~ lose_check()
{ last_result == "win":
    The last sentinel toppled into the chasm with a crystal clatter.
- else:
    A sentinel grabbed {sith_name}'s cloak. Kael shoved it from behind, and it tumbled into the chasm.
}
# page
# chars:kael:worried:right
# holocron:d5b
More sentinels marched out of the walls, bigger this time.
KAEL: Back to back?
AVI: Back to back. # minigame:sentinels_2
* [Begin the trial]
-
~ lose_check()
When the last sentinel fell, a tiny crystal rolled across the floor and stopped at {sith_name}'s feet. It glowed a color he had never seen in a lightsaber before.
HEX: A temple crystal. Rare. Shiny. You should keep it. Or give it to me.
-> cavein

= cavein
# bg:temple_cavein
# chars:kael:worried:right
They hurried on down a long tunnel. Suddenly the whole temple groaned. CRACK! The ceiling split, and a huge stone block fell straight toward {sith_name}.
Hex zoomed in front of him. BONK! The block bounced away. Hex dropped to the floor with a sad little whine, and his red eye went dark.
AVI: Hex? Hex!
KAEL: He's switched off. We can't fix him in here. We have to leave him.
* [Carry Hex with you]
    ~ hex_carried = true
    ~ light = light + 1
    AVI: No. He's coming with us.
    {sith_name} tucked Hex under his arm. Hex was heavy, and his antenna poked {sith_name} in the ear the whole way. He did not let go.
* [Leave Hex to fetch later]
    ~ dark = dark + 1
    {sith_name} set Hex down gently against the wall.
    KAEL: We'll come back for him. Promise.
    But {sith_name} looked back three times.
- -> echo

= echo
# bg:asteroid_innerdoor
# chars:kael:neutral:right
A round stone door blocked the way forward. Five crystals were set into it, humming a short pattern.
KAEL: It's a lock. It sings, and you have to sing it back. Your turn. I'm terrible at music. # minigame:echo_lock
* [Begin the trial]
-
~ lose_check()
The door rolled aside. Behind it was a dark cave with walls as smooth and shiny as glass.
-> mirror

= mirror
# bg:asteroid_mirror
# chars:
The Mirror Cave. Kael stopped at the entrance.
KAEL: I'm not going in there. They say it shows you things. You go. I'll keep watch.
{sith_name} stepped inside alone. # minigame:mirror_cave
* [Begin the trial]
-
In the glassy wall, a figure appeared. It was Morvane, smiling proudly, which he never did.
"My best apprentice," the reflection said. "My only apprentice. Leave Kael behind. Seal him out of this temple. Then the Heartstone, and Lord Vader's praise, will be yours alone."
# page
Outside, Kael was waiting. He was pretending not to be scared of the dark.
* [Refuse and go back to Kael]
    ~ mirror_good = true
    ~ light = light + 2
    AVI: No. He's annoying. But he's my partner.
    The reflection frowned, flickered, and faded away.
* [Seal the cave with Kael outside]
    ~ mirror_good = false
    ~ dark = dark + 2
    {sith_name} raised his hand toward the cave entrance. Rocks began to tremble.
    But then the cave shook, the rocks fell the wrong way, and the entrance stayed open. Kael looked at him strangely.
    KAEL: What were you doing?
    {sith_name} did not answer.
- -> duel2

= duel2
# bg:asteroid_innerdoor
# chars:sera:determined:right
# holocron:d5c
At the last door, a figure dropped from the ceiling. Sera! The Rebel scout had come in from the sunlit side of the asteroid.
SERA: You again! The Heartstone isn't for the Empire!
She leapt at {sith_name}, her blue saber blazing. # minigame:duel_2
* [Begin the trial]
-
~ lose_check()
{ last_result == "win":
    {sith_name} sent Sera tumbling backward. But the floor shook, and the inner door began to open by itself.
- else:
    Sera pinned {sith_name} against the wall. But the floor shook, and the inner door began to open by itself.
}
Light poured out. {sith_name}, Kael, Sera and an old Jedi Master in a brown cloak all stared. The heart of the temple was open. # chapter_end:5
-> dark_ch6

=== dark_ch6 ===
~ chapter = 6
# chapter:6:The Heartstone
# bg:heart_hall
# chars:
# holocron:d6a
Beyond the door was a hall of enormous stone statues. At the end, in a domed chamber, a crystal the size of a helmet floated above a pool of light.
# prop:heartstone
The Heartstone.
Then the tallest statue moved. Its eyes glowed. Its voice was like rocks grinding together.
GUARDIAN: Who seeks the Heartstone?
# page
# chars:guardian:angry:right
GUARDIAN: Many have come. Few have been worthy. You carry darkness, young one. But darkness is not the end of a story. Open my three seals.
Sera tried to slip past, but the Guardian lifted one huge stone finger, and she froze in place.
GUARDIAN: Not you. Him. # minigame:guardian
* [Begin the trial]
-
~ lose_check()
GUARDIAN: ...You may approach.
-> allies

= allies
# page
# chars:oren:neutral:left, morvane:angry:right
# holocron:d6b
The temple shook. Morvane swept into the hall with a squad of stormtroopers, just as old Master Oren stepped out of the shadows on the other side.
MORVANE: Oren Vale! At last! Stand aside, Jedi! The Heartstone belongs to Lord Vader!
OREN: Nothing here belongs to Lord Vader, Morvane. Not even his own heart.
OREN: You were my student once, Morvane. There is still a seat by my fire.
MORVANE: I... Your jokes were TERRIBLE!
For just a moment, Morvane's saber wobbled. Then their sabers blazed to life, red against green.
{ hex_carried:
    Under {sith_name}'s arm, something went bzzt. A red eye flickered on.
    HEX: Rebooting. ...You carried me? All this way? That was very inefficient. Thank you. I will deny saying that.
- else:
    Then a familiar buzz echoed down the hall. Hex zoomed in, dented and dusty.
    HEX: You LEFT me. Against a WALL. I am telling everyone.
}
{ brixx_kept:
    Then a terrible, out-of-tune song echoed down the hall. Captain Brixx strolled in, strumming his guitar.
    BRIXX: Brixx always remembers an honest customer! Stormtroopers! Free concert! Right now!
    The stormtroopers covered their ears and stumbled around in a daze.
- else:
    BRIXX: Ha! There's the little cheat who took back my credits!
    Captain Brixx was there too, working for the Rebels this time. He tripped {sith_name} with his boot as he ran past.
}
{ gub_helped:
    GUB: Soup delivery! Coming through!
    Gub burst out of a side tunnel and tossed {sith_name} a warm bowl of soup.
    GUB: For energy! Gub never forgets!
- else:
    GUB: Soup for everyone! Free soup! Except YOU, hooded boy.
    Gub handed a warm bowl to every single stormtrooper. {sith_name}'s stomach growled.
}
# page
{ nima_trust == 1:
    Outside, the Little Comet roared past the windows, and Nima waved. She was keeping the Rebel fighters away from him, repaying a kindness.
- else:
    Outside, the Little Comet roared past the windows. Nima had escaped, and she was bringing Rebel fighters with her.
}
-> duel3

= duel3
# bg:heart_chamber
# chars:sera:determined:right
Sera broke free of the Guardian's spell. She stood between {sith_name} and the Heartstone.
SERA: If the Empire gets that map, they'll find the Rebel base. Thousands of people will be in danger. I won't let you take it!
AVI: Then stop me. # minigame:duel_3
* [Begin the trial]
-
~ lose_check()
{ last_result == "win":
    Their blades locked. Both of them pushed with the Force at the same moment. The air crackled. And then Sera flew backward and slid across the floor, her saber rolling away.
- else:
    Sera knocked {sith_name} down. But as she reached for the Heartstone, it flashed with blinding light and threw her backward across the floor.
}
-> spare

= spare
# page
# chars:sera:sad:right
Sera lay on the floor, breathing hard. She looked up at him.
SERA: Go on, then. Take it. That's what the Empire does. Takes things.
* [Help her up]
    ~ rival_spared = true
    ~ light = light + 1
    {sith_name} held out his hand. Sera stared at it like it might bite her. Then, slowly, she took it.
    SERA: ...You're not like Morvane. Are you?
    { rival_seen:
        SERA: You told the TIEs to leave the escape pods alone. I heard it. My mom was in one of them.
    }
* [Leave her on the floor]
    ~ rival_spared = false
    ~ dark = dark + 1
    AVI: You lost. Stay down.
    Sera looked away and said nothing.
- -> choice

= choice
# bg:heart_chamber
# chars:
# holocron:d6c
{sith_name} stepped up to the pool of light. The Heartstone floated down into his hands. It was warm, and it hummed like a thousand crystals singing at once.
# prop:heartstone
He held it over the three map pieces. The symbols shifted, glowed, and became words and numbers. The location of the new Rebel base!
Then the Heartstone whispered to him.
"You have a choice. You always have a choice."
# page
{ light >= dark and mirror_good:
    { gub_helped:
        {sith_name} thought about Gub, and how warm that soup had been.
    }
    { nima_trust == 1:
        He thought about Nima, who had kept her promise and come back.
    }
    { rival_spared:
        He thought about Sera's hand in his.
    - else:
        He looked at Sera, still on the floor. She was watching to see what he would do.
    }
    Something in him was not as dark as Morvane wanted.
}
What will {sith_name} do?
* [Deliver the location to the Empire]
    -> ending_triumph
* { light >= dark and mirror_good } [Scramble the map and escape with Sera]
    -> ending_redemption

= ending_triumph
# bg:korvax_throne
# chars:morvane:happy:left
Back on Korvax, the throne room doors opened. And this time, it was not a hologram.
Darth Vader himself walked in. Tall. Black. His breathing slow and deep. Even Morvane forgot to swirl his cape.
"You have done well, apprentice," Vader said, taking the decoded map. "Send out the probe droids. Search every system. We will find them."
Hundreds of probe droids shot off into the stars. Hex waved at them. They did not wave back.
# page
# chars:morvane:surprised:left, hex:happy:right
When Vader had gone, Morvane turned to {sith_name}. For the first time ever, he looked a little nervous.
MORVANE: Well. Er. That went very well. For me. Mostly because of me.
HEX: Bzzt. That was all you, apprentice. Not him.
{ friend_bond:
    Across the hall, Kael caught {sith_name}'s eye and grinned. Partners.
}
* [Bow to Morvane]
    {sith_name} bowed. Morvane let out a huge sigh of relief and did his fanciest cape swirl ever.
    MORVANE: Loyal AND talented! Truly, I am a wonderful teacher.
    {sith_name} smiled to himself. One day, he would have a cape of his own. # ending:dark_triumph
    -> END
* [Take his place on the throne]
    # bg:end_triumph
    # chars:
    {sith_name} walked past Morvane and sat down on the big black throne. It was much too big for him. His feet did not reach the floor.
    Hex draped a tiny cape over his shoulders. It swished. Dramatically.
    MORVANE: That is MY throne!
    HEX: Not anymore. Bzzt. # ending:dark_triumph
    -> END

= ending_redemption
# bg:heart_chamber
# chars:sera:happy:right
{sith_name} looked at the glowing words for a long moment. Then he closed his hand around the Heartstone and pushed with the Force.
The symbols scrambled into nonsense. No one would ever read that map now, not even the Empire.
MORVANE: NOOOO! What have you DONE?
AVI: Sera. Run!
# page
# bg:end_redemption
# chars:
They ran. Past the statues, past the stormtroopers, past a very confused Morvane. Out to the Little Comet, where Nima was waiting with the engines running.
{ nima_trust == 1:
    NIMA: You let me go once. Hop in. Now we're even!
- else:
    NIMA: You locked me up, and I have not forgotten it. Get in anyway!
}
{ rival_spared:
    SERA: I knew it. Nobody helps you up like that if they're all bad.
- else:
    SERA: You left me on the floor, you know.
    AVI: I know. I'm sorry.
    SERA: ...Okay. You can carry my bags for a week.
}
{ friend_bond:
    And right behind them, out of breath, came Kael.
    KAEL: You said you had my back. Guess I've got yours.
}
# page
Days later, {sith_name} stood with Sera on a quiet Rebel ship, watching the stars. For the first time since the scrap yard, he felt like he was exactly where he belonged.
SERA: You know, you're going to need a new name. "Darth" doesn't really work for a Rebel.
AVI: I'll think of something.
HEX: May I suggest "Hex's Best Friend"? # ending:dark_redemption
-> END

// =====================================================================
// SECRET EPILOGUE (after both sides are finished)
// =====================================================================

=== epilogue ===
~ chapter = 7
# chapter:7:Two Paths, One Avi
# bg:prologue_vision
# chars:avi:surprised:left, avidark:surprised:right
One night, Avi dreamed he was back in the misty place with the two glowing doorways.
But this time, someone stepped out of the red doorway. Someone in black and crimson robes, with a hood and a scowl.
It was Avi. Another Avi. The Avi who had chosen the other path.
DARK AVI: Hey. You're in my dream.
LIGHT AVI: No, YOU'RE in MY dream.
# page
# chars:avi:determined:left, avidark:determined:right
They both ignited their lightsabers at exactly the same moment. Then they both said "Hey, copycat!" at exactly the same moment.
They circled each other. They lunged. They blocked. They lunged again.
It was the silliest duel in the history of the Force. Every move one of them made, the other made too. Neither could win.
* [Try a sneaky move]
    Light Avi faked left and jumped right. Dark Avi faked left and jumped right. They bonked heads.
* [Do your best scowl]
    Both Avis scowled. Then both started laughing so hard they had to sit down.
- -> together

= together
# bg:heart_chamber
# chars:avi:happy:left, avidark:happy:right
Between them, the Heartstone appeared, floating and flickering. It was cracking. Light and dark swirled inside it, fighting.
GUARDIAN: The Heartstone has been pulled in two directions. Only one who walks both paths can seal it.
The two Avis looked at each other.
LIGHT AVI: Together?
DARK AVI: Together. But I'm doing the cool part.
# page
They raised their sabers, one {crystal} and one glowing just as bright, and touched the tips to the crystal.
The light and the dark swirled together and settled into one calm, steady glow. The cracks sealed.
GUARDIAN: Balance. Well done, young ones.
# bg:end_twoavis
# chars:
When Avi woke up, his lightsaber was humming quietly on the table beside him. And for just a second, in its reflection, he thought he saw himself wink. # ending:epilogue
-> END
