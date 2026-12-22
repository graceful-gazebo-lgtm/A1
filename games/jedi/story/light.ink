// =====================================================================
// LIGHT SIDE: six chapters
// =====================================================================

=== light_ch1 ===
~ side = "light"
~ chapter = 1
# chapter:1:The Calling
# bg:thessa_exterior
# chars:
# holocron:l1a
Three weeks after the night in the scrap yard, Avi woke up on the jungle moon of Thessa. Mist curled around an old stone temple that had stayed hidden from the Empire for twenty years.
Master Oren called it a refuge. Avi called it home now.
He was supposed to be meditating. Instead, he was watching a fuzzy blur race along the top of the wall.
# chars:tibbo:happy:right
TIBBO: Chirp! Chirrup!
"Tibbo," Avi whispered, "that is Master Oren's breakfast."
# page
# chars:oren:happy:left, tibbo:worried:right
OREN: It was my breakfast. Now it is Tibbo's breakfast. The Force works in mysterious ways.
Tibbo was a small furry creature with enormous ears and a curly tail. He had followed Avi home from the jungle on the first day and had refused to leave ever since.
OREN: Come, Avi. Today is a training day. Show me how you block the [[remote]].
* [Grab your training saber]
    Avi grabbed his training saber so fast he nearly tripped over Tibbo.
* [Ask for breakfast first]
    OREN: A hungry Jedi is a distracted Jedi. One bite. Then training.
    Tibbo looked guilty and handed Avi a crumb.
- -> drills

= drills
# bg:thessa_courtyard
# chars:oren:neutral:left
The training remote floated up and hummed. A tiny light blinked on its side.
OREN: Watch for the glow. It tells you where the zap will come from. Then swipe that way to block. # minigame:saber_drills
* [Begin the trial]
-
~ lose_check()
{ last_result == "win":
    The last zap fizzled against Avi's blade. Tibbo cheered so hard he fell off the wall.
- else:
    A zap stung Avi's elbow, and the remote beeped smugly. Then Tibbo leapt up and sat on it. The remote sputtered and dropped to the grass.
    OREN: Even a Jedi needs friends.
}
-> bridge

= bridge
# bg:thessa_bridge
# chars:oren:neutral:left, tibbo:worried:right
# holocron:l1b
OREN: Now for something more important. Every Jedi builds their own lightsaber, and every lightsaber needs a [[kyber]] crystal.
He pointed across a deep jungle gorge. On the far side, behind a waterfall, something sparkled.
OREN: The crystal caves are over there. Unfortunately, so is the other half of the bridge.
The old stone footbridge had a big gap in the middle. Fallen stones lay scattered around it.
OREN: Use the Force. Lift the stones into the gaps. Gently. That bridge is older than my jokes. # minigame:bridge_stones
* [Begin the trial]
-
~ lose_check()
The last stone settled into place with a soft thump. Avi let out a breath he did not know he was holding.
OREN: Excellent. You moved a bridge, and you only squashed one flower. That is a very good day for a Padawan.
-> caves

= caves
# bg:crystalcave_entry
# chars:tibbo:surprised:right
Behind the waterfall, the cave walls glittered. Tiny crystals grew out of the rock like frost, and they glowed in every color Avi could imagine.
Tibbo's ears stood straight up. He loved shiny things more than anything, even breakfast.
# page
# bg:crystalcave_path
# chars:oren:neutral:left
OREN: Listen. The crystals are singing.
Avi held his breath. Very faintly, from deep in the cave, came a soft humming tune. It sounded like it was calling him.
OREN: A kyber crystal does not belong to you. It chooses you. Sing its song back, and it will know you are listening. # minigame:crystal_call
* [Begin the trial]
-
~ lose_check()
{ last_result == "win":
    As Avi finished the tune, the whole cave hummed back. The tunnel ahead filled with light.
- else:
    Avi got a few notes wrong. The cave was quiet for a moment. Then, softly, it hummed the tune again, as if to say: you are close enough.
}
-> crystal_choice

= crystal_choice
# bg:crystalcave_heart
# chars:
# prop:crystals
At the very heart of the cave was a high cavern. Six large crystals rested on stone ledges, each one glowing a different color: blue, green, yellow, purple, orange and red.
They pulsed gently, like heartbeats.
OREN: Take your time. Walk among them. Your crystal will feel warm in your hand, like it has always been yours. # minigame:crystal_pick
* [Begin the trial]
-
Avi closed his fingers around the {crystal} crystal. It was warm. It hummed, very quietly, just for him.
OREN: Ah. A {crystal} crystal. That one has been waiting a long time for you.
-> workshop

= workshop
# bg:thessa_forge
# chars:oren:happy:left, tibbo:happy:right
# holocron:l1c
# prop:hilt1+hilt2+hilt3
Back at the refuge, Master Oren opened an old wooden chest. Inside were dozens of lightsaber parts: rings and grips and tiny switches, all polished and waiting.
OREN: The crystal is the heart. The rest is up to you. Pick what feels right. A lightsaber should feel like a part of your own arm.
Tibbo tried to sit in the chest. He was gently removed. # minigame:workshop
* [Begin the trial]
-
Avi held his finished lightsaber. It felt just right in his hand, like it had been waiting for him all along.
OREN: That is a fine saber, Padawan. Truly. I would compliment it more, but my soup is getting cold.
-> sera

= sera
# bg:thessa_courtyard
# chars:sera:determined:right, oren:neutral:left
A girl in a patched Rebel jacket vaulted over the courtyard wall, landing in a perfect crouch. It was Sera, a Rebel scout who was also Master Oren's secret student.
She looked at Avi's new saber and raised one eyebrow.
SERA: Nice saber. Shame you still block like a sleepy bantha.
Avi felt his cheeks go hot. Master Oren raised a hand.
OREN: Before you answer, Avi, take three slow breaths. # minigame:calm_mind
* [Begin the trial]
-
SERA: Well? Nothing to say, sleepy bantha? # timed:15
* [Laugh it off]
    ~ light = light + 1
    AVI: Then you had better watch out for the sleepy bantha.
    SERA: Ha! Okay. That was actually funny.
    From that moment, Sera decided Avi was all right.
* [Snap back at her]
    ~ dark = dark + 1
    AVI: At least I didn't trip over my own boots on the way in!
    Sera scowled. Avi's cheeks burned, and he squeezed his saber hilt until his knuckles went white.
    OREN: Anger is a loud friend, Avi. It talks over everything else.
- -> message

= message
# page
# chars:oren:worried:left, sera:surprised:right
Just then, Master Oren's comlink crackled. A shaky voice came through the static. It was Nima, a young Rebel pilot.
"Master Oren! The Empire is hunting the whole fleet since Yavin. Command split the coordinates of our new secret base into three coded pieces of a star map, and hid them so the Empire could never find them all."
"But now we can't read them either! We need the key."
# page
# chars:oren:neutral:left, sera:determined:right
OREN: The Heartstone. An [[ancient]] crystal, locked in a Jedi temple. Only a Jedi can open that temple, and only the Heartstone can decode the map.
He looked at Avi and Sera for a long moment. Then he smiled.
OREN: Pack your things, Padawans. First, the archive of Lumen, where the first piece is hidden. We have a galaxy to save.
Tibbo was already in Avi's bag. # chapter_end:1
-> light_ch2

=== light_ch2 ===
~ chapter = 2
# chapter:2:The First Map Piece
# bg:archive_exterior
# chars:
# holocron:l2a
Master Oren's battered little starship dropped out of hyperspace into a cloud of purple and gold. In the middle of the nebula floated a station shaped like a giant open book.
OREN: The Lumen Archive. The Jedi hid their greatest library here long ago, and the Empire never found it. Mostly because it is very boring to look at from the outside.
SERA: It looks like a book.
OREN: Exactly. Boring.
# page
# bg:archive_stacks
# chars:tolla:neutral:right
Inside, shelves of glowing scroll canisters stretched up farther than Avi could see. Slowly, very slowly, an old turtle-like woman in spectacles came shuffling down the aisle.
TOLLA: Visitors. How unusual. I am Archivist Tolla. Who are you, and why have you come?
Avi glanced at Master Oren. Oren only smiled, as if to say: this one is yours.
* [Tell her the truth]
    ~ tolla_honest = true
    ~ light = light + 1
    AVI: I'm Avi. I'm a Padawan. We need the map piece you're guarding, to help the Rebels find a safe home.
    Tolla peered at him over her spectacles for a long time.
    TOLLA: Honest. Good. Honesty is rarer than any scroll in this archive.
* [Pretend to be a scroll inspector]
    ~ dark = dark + 1
    AVI: I am... an official scroll inspector! Here to inspect... the scrolls.
    TOLLA: Hmm. You are very small for an inspector.
    She did not look like she believed him. Tibbo covered his eyes with his ears.
- -> riddles

= riddles
# page
# chars:tolla:happy:right
TOLLA: The map piece was left in my care, and I will not give it to just anyone. A Jedi must have a sharp mind as well as a sharp blade.
TOLLA: Answer three riddles, young one. # minigame:riddles_tolla
* [Begin the trial]
-
~ lose_check()
{ last_result == "win":
    TOLLA: Three for three! You have a mind like a library, child. A small library. But a good one.
- else:
    TOLLA: Not every answer was right. But you thought hard about each one, and that matters more.
}
-> alarm

= alarm
# page
# chars:tolla:worried:right, oren:worried:left
# holocron:l2b
WHOOP! WHOOP! Red lights flashed across the shelves. Somewhere far away, a door slammed.
TOLLA: Intruders! Someone has tricked my guard droid at the east door!
OREN: Then we have very little time. Archivist, where is the map piece?
TOLLA: That is the problem. The alarm shook the shelves, and the scrolls are all jumbled. The piece is inside one of them. The scrolls remember their own numbers. Listen to their clues, and find the right one.
# page
# bg:archive_vault
# chars:sera:determined:right
Avi looked up at a wall of scroll canisters, each with a catalogue number on it. All mixed up.
SERA: I'll watch the door. You do the numbers, Padawan.
AVI: Why do I always get the numbers?
SERA: Because you're good at them. Go! # minigame:scroll_index
* [Begin the trial]
-
~ lose_check()
-> piece

= piece
# page
# chars:tolla:happy:right
# holocron:l2c
The last scroll slid open. A canister at the very top of the shelf began to glow. Avi reached up with the Force, and it floated down into his hands.
Inside was a jagged piece of glowing star map, covered with strange symbols.
TOLLA: The first piece. Keep it safe.
{ tolla_honest:
    TOLLA: And come back one day, honest one. I will have more riddles for you.
- else:
    TOLLA: And next time, young inspector, try the truth. It is easier to remember.
}
# page
# chars:oren:neutral:left, sera:worried:right
As they hurried back to the ship, Sera checked her scanner.
SERA: Rebel spies say the second piece was stolen by a smuggler named Brixx. He sold it in the Dunemarket on Sarrow.
OREN: Then to Sarrow we go. Whoever tripped that alarm wants the pieces too. We must be faster.
-> fireside

= fireside
# bg:ship_night
# chars:oren:neutral:left, tibbo:happy:right
That night, while Sera snored and Tibbo slept in a teapot, Avi sat with Master Oren by the little glowing heater.
AVI: Master Oren? Whoever tripped that alarm... was it Morvane?
OREN: Perhaps. I know Morvane well, Avi. Long ago, before the Empire, he was my Padawan.
Avi's mouth fell open.
OREN: He was the best student I ever had. He wanted to be great so badly that he forgot to be good. And I was too busy being proud of him to notice.
* [Ask if that could happen to you]
    AVI: Could that happen to me?
    OREN: Everyone feels the pull, Avi. Even me. What matters is what you do next, and who you keep close.
* [Promise you will never be like him]
    AVI: I'll never be like him. I promise.
    OREN: I believe you. Just remember: when the pull comes, and it will, you do not have to face it alone.
- Then Oren yawned, rescued Tibbo from the teapot, and told a joke so bad that Avi giggled himself to sleep.
# prop:map1
Avi held the glowing map piece tightly. One down. Two to go. # chapter_end:2
-> light_ch3

=== light_ch3 ===
~ chapter = 3
# chapter:3:The Market Chase
# bg:market_street
# chars:
# holocron:l3a
Sarrow was a desert planet with two suns, and the Dunemarket was the busiest, loudest, smelliest place Avi had ever seen.
Traders shouted. Droids beeped. Something with six legs tried to sell him a hat.
# chars:gub:happy:right
# page
# bg:market_soup
# chars:gub:happy:right, tibbo:happy:left
GUB: Soup! Hot soup! Best soup on Sarrow, made with four arms and one big heart!
A round, cheerful alien with four arms was stirring four pots at once. His name, said the sign, was Gub.
Tibbo was already sitting on the counter, sniffing the steam.
GUB: Ha! Your furry friend has good taste. Here, little one. A free taste.
# page
# chars:kael:determined:right
Then Avi saw him. Across the square stood a lanky boy with spiky hair and a black cloak, holding a glowing piece of star map. He was haggling with a smuggler in a feathered hat.
SERA: That's Kael. Morvane's apprentice. He works for the Empire! And he has our map piece!
Kael looked up. He saw them. He grinned. Then he ran.
# page
# chars:kael:angry:right
Kael flicked his wrist, and two small training droids zoomed out from under his cloak. Their blasters glowed.
OREN: Avi! Deflect the bolts! I will cover Sera! # minigame:blaster_deflect
* [Begin the trial]
-
~ lose_check()
{ last_result == "win":
    Avi's blade flashed left and right. The bolts bounced harmlessly into a pile of melons. The droids fizzled and dropped.
- else:
    A bolt singed Avi's sleeve. But Tibbo leapt onto one droid and bit its antenna, and it spun away into a melon cart.
}
-> gub

= gub
# bg:market_soup
# chars:gub:surprised:right
Kael sprinted through the crowd. Avi raced after him.
CRASH! Kael knocked over Gub's soup cart as he ran past. Hot soup splashed everywhere, and poor Gub slipped and landed with a SPLAT.
GUB: My soup! My beautiful soup!
Kael was getting away. # timed:15
* [Stop and help Gub]
    ~ gub_helped = true
    ~ light = light + 1
    Avi skidded to a stop and used the Force to tip the cart back up and catch the last pot before it fell.
    GUB: Bless you, little Jedi! Gub never forgets a kindness. Never! # trophy:soup_saver
    He pressed a sticky paper map into Avi's hand.
    GUB: Shortcut through the spice alley! Go, go!
* [Keep chasing Kael]
    ~ dark = dark + 1
    Avi leapt right over the spilled soup and kept running. Behind him, he heard Gub groan.
    It felt a little wrong. But Kael had the map piece.
- -> chase

= chase
# bg:chase_mid
# chars:
# holocron:l3b
Kael ran through stalls and under awnings, knocking over crates and carts to block the way.
Avi ran faster than he had ever run. The Force hummed in his legs, light and quick.
OREN: Dodge the carts! Jump when you need to! And watch for the forks in the road! # minigame:market_chase
* [Begin the trial]
-
~ lose_check()
{ last_result == "win":
    Avi burst into the docking bay just as Kael reached his ship.
- else:
    Avi tripped over a crate. But a big friendly dune lizard scooped him up on its head and carried him the rest of the way, straight into the docking bay.
}
-> duel

= duel
# bg:market_dock
# chars:kael:angry:right
Kael turned around and ignited a red training saber. It crackled and hissed.
KAEL: Morvane said there was a little Jedi. He didn't say you'd be so... little.
AVI: Give back the map piece, Kael.
KAEL: Come and take it. # minigame:duel_1
* [Begin the trial]
-
~ lose_check()
{ last_result == "win":
    Avi blocked high, blocked low, and with one quick strike knocked Kael's saber clean out of his hand. The map piece tumbled across the floor.
- else:
    Kael knocked Avi back into a pile of crates. But as he lunged, Tibbo shot out and bit his boot. Kael yelped and hopped, and the map piece flew from his pocket.
}
-> escape

= escape
# page
# chars:kael:angry:right, sera:determined:left
# holocron:l3c
# prop:map2
Sera dove and caught the map piece in midair.
SERA: Got it!
Kael scowled, then leapt aboard his ship. Its engines roared, and it shot up into the sky.
KAEL: This isn't over, Jedi!
# page
# chars:sera:worried:right
The comlink on Sera's belt crackled. Kael had forgotten to switch his off.
"You lost the map piece," said a cold voice. It was Morvane. "Again. You are nothing without me, Kael. Nothing."
KAEL: ...Yes, Master. I'm sorry, Master.
Then the comlink went quiet.
* [Feel sorry for Kael]
    ~ rival_seen = true
    ~ light = light + 1
    AVI: Nobody should talk to anybody like that. Not even Kael.
    SERA: ...Yeah. I guess not.
* [Say he deserves it]
    ~ dark = dark + 1
    AVI: Good. He knocked over Gub's soup.
    Sera nodded. But she looked at the quiet comlink for a long time.
- 
# page
# bg:hyperspace
# chars:oren:neutral:left
Back on their own ship, Master Oren examined Avi's saber.
OREN: You fought well. And look, your emitter took a scratch. Here. A vented emitter, from my own first saber. It will keep your blade cool.
A new part for his saber! Avi grinned.
SERA: Nima's convoy is near the gas giant Oberix. The third piece is aboard. But if Kael tells Morvane, the Empire will be there too.
SERA: And my mom is on that convoy. She fixes the engines. The Empire took our home when I was little, and we've been flying ever since.
SERA: That's why I fight. So one day, everybody on those ships can stop running.
OREN: Then we jump now. Avi, help me plot the course. # minigame:hyperspace
* [Begin the trial]
-
~ lose_check()
The stars stretched into long white lines, and the ship leapt into hyperspace. # chapter_end:3
-> light_ch4

=== light_ch4 ===
~ chapter = 4
# chapter:4:The Convoy
# bg:oberix_space
# chars:
# holocron:l4a
They came out of hyperspace above Oberix, a huge orange planet striped like a candy. A line of slow, chunky freighters crawled past it.
These were the Rebels who had escaped from Yavin: families, mechanics, pilots and droids, searching for a safe new home.
# chars:nima:happy:right
NIMA: Master Oren! You made it! The third piece is aboard my ship, the Little Comet.
Nima was barely older than Sera, with big goggles and a bigger smile.
# page
# chars:nima:worried:right
Then every alarm in the convoy went off at once.
NIMA: TIE fighters! A whole squadron, coming out of the clouds!
OREN: Avi. Sera. To the gunner seats. Protect the convoy. # minigame:starship
* [Begin the trial]
-
~ lose_check()
{ last_result == "win":
    One by one, the TIE fighters spun away, their engines sputtering. The convoy cheered over the comm.
- else:
    The TIEs were too many. But just when things looked worst, a squadron of Rebel starfighters roared in and chased them away.
}
-> tibbo

= tibbo
# bg:freighter
# chars:sera:worried:right
# holocron:l4b
When the shaking stopped, Avi looked around.
AVI: Wait. Where's Tibbo?
Tibbo was gone. During the battle, the alarms had frightened him, and he had run off to hide somewhere in Nima's cargo hold, among hundreds of crates.
SERA: He could be anywhere! We have to find him before the next wave. # minigame:logic_tibbo
* [Begin the trial]
-
~ lose_check()
Tibbo tumbled out of a crate and leapt into Avi's arms, shaking. Avi held him tight.
AVI: It's okay, buddy. I've got you.
-> nima

= nima
# bg:oberix_space
# chars:nima:determined:right, oren:worried:left
NIMA: Bad news. The scanners show an Imperial cruiser coming. It has a tractor beam. If it catches us, it's over.
NIMA: I know a way out. We dive into the clouds of Oberix and fly through a storm canyon. It's dangerous. But they'd never follow us.
Everyone looked at Avi. Somehow, it was his call.
* [Trust Nima's plan]
    ~ nima_trust = 1
    ~ light = light + 1
    AVI: I trust you, Nima. Let's go.
    Nima grinned and flipped every switch at once.
    The Little Comet dove into the orange clouds, with the whole convoy behind her. Lightning flashed. The ship rattled. And then they burst out the other side, safe.
* [Fight the cruiser instead]
    ~ nima_trust = 0
    ~ dark = dark + 1
    AVI: No. We stand and fight. We can beat them.
    NIMA: With freighters? Okay... okay. If you say so.
    It was a long, scary fight. The convoy escaped in the end, but two freighters were badly damaged, and Nima would not look at Avi.
- -> hero

= hero
# bg:freighter
# chars:nima:happy:right
# holocron:l4c
# prop:map3
Nima handed Avi a small metal case. Inside was the third piece of the star map.
NIMA: You saved a lot of people today, Avi.
Then a young pilot in an orange flight suit walked over. Avi's mouth fell open. It was the hero who had destroyed the Death Star at Yavin!
"I heard there was a Padawan helping the convoy," the pilot said with a smile. "Thank you. The Force is strong with you."
Avi could not say anything at all. Tibbo had to close his mouth for him.
Then a tired woman in a greasy apron pushed through the crowd and hugged Sera so tight her feet left the floor.
SERA: Mom! Mom, this is Avi. He's my friend.
Sera's mom hugged Avi too. She smelled like engine oil and cinnamon. Avi decided it was the best smell in the galaxy.
# page
# chars:oren:neutral:left, sera:happy:right
# prop:map1+map2+map3
Master Oren laid the three map pieces side by side. They glowed, but the symbols made no sense at all.
OREN: Only the Heartstone can decode them. And the Heartstone lies in a temple carved inside a drifting asteroid, at the edge of the Kessel Belt.
SERA: Then let's go get it.
OREN: Be careful. Kael and Morvane will be heading there too. And the temple was built to keep people out. # chapter_end:4
-> light_ch5

=== light_ch5 ===
~ chapter = 5
# chapter:5:The Asteroid Temple
# bg:asteroid_field
# chars:
# holocron:l5a
Huge rocks tumbled silently through space. In the middle of them all drifted one enormous asteroid, carved with ancient Jedi symbols.
OREN: The Asteroid Temple. Built by Jedi long ago, to guard the Heartstone. Very few have ever been inside.
They landed on the sunlit face of the asteroid. Above them rose a gate of floating stone blocks.
# page
# bg:asteroid_gate_west
# chars:sera:surprised:right, tibbo:happy:left
Inside the temple, there was almost no gravity. Avi bounced off the floor and floated up toward the ceiling. Tibbo turned slow somersaults in the air, chirping happily.
SERA: How do we get through the gate?
OREN: The blocks have drifted out of place. Push them back. But remember: here, a block keeps moving until something stops it. # minigame:drifting_gate
* [Begin the trial]
-
~ lose_check()
The great gate rumbled open, and a cold blue light spilled out.
-> sentinels

= sentinels
# bg:asteroid_grid
# chars:
Beyond the gate was a wide stone floor with glowing chasms cut across it. And standing in rows were statues made of glowing crystal.
Their eyes flickered on. Then they began to march.
OREN: Crystal sentinels! They guard the temple. You cannot break them, but you can push them into the chasms.
SERA: Use the Force, Avi! Tibbo, distract them! # minigame:sentinels_1
* [Begin the trial]
-
~ lose_check()
{ last_result == "win":
    The last sentinel toppled into a chasm with a crystal clatter.
- else:
    A sentinel grabbed Avi's cloak. Then Tibbo darted between its legs, and it tripped and tumbled into the chasm.
}
# page
# chars:sera:worried:right
# holocron:l5b
More sentinels poured out from the walls, bigger ones this time, with shields.
SERA: Here they come again!
AVI: Back to back, Sera. Ready? # minigame:sentinels_2
* [Begin the trial]
-
~ lose_check()
When the last sentinel fell, the chamber went silent. On the floor where it had stood lay a tiny crystal, glowing a color Avi had never seen in a lightsaber before.
OREN: A temple crystal. Keep it. It will give your blade a new color, if you ever want one.
-> echo

= echo
# bg:asteroid_innerdoor
# chars:oren:neutral:left
A round stone door blocked the way forward. Five crystals were set into it, and they hummed a short pattern.
OREN: An echo lock. It sings, and you must echo it. But at the end, it will test whether you can see things from the other side. # minigame:echo_lock
* [Begin the trial]
-
~ lose_check()
The door rolled aside. Behind it was a dark cave with walls as smooth and shiny as glass.
-> mirror

= mirror
# bg:asteroid_mirror
# chars:
The Mirror Cave. Master Oren put a hand on Avi's shoulder.
OREN: I cannot go in with you. The cave shows each person something different. Whatever you see, remember who you are. # minigame:mirror_cave
* [Begin the trial]
-
In the glassy wall, Avi saw himself. But this Avi was older, taller, with a glowing saber and a proud smile.
The reflection pointed to a hidden tunnel. "That way leads straight to the Heartstone," it whispered. "You will get there first. You will be the hero. All you have to do is leave Sera behind. She is only slowing you down."
# page
Avi looked back. Sera was waiting outside the cave, with Tibbo on her shoulder. She gave him a thumbs up.
* [Leave the tunnel and go back for Sera]
    ~ mirror_good = true
    ~ light = light + 2
    AVI: No. Friends don't leave friends behind.
    The reflection frowned. Then it smiled, a real smile this time, and faded away.
* [Take the shortcut alone]
    ~ mirror_good = false
    ~ dark = dark + 2
    Avi stepped toward the tunnel. It felt strange and exciting, like something he was not supposed to do.
    But the tunnel only looped back to the cave entrance. Sera looked at him, confused.
    SERA: Where were you going?
    Avi did not answer.
- -> cavein

= cavein
# bg:temple_cavein
# chars:oren:worried:left, sera:worried:right
They hurried on down a long tunnel. Suddenly the whole temple groaned. CRACK! The ceiling split, and huge stone blocks began to fall.
Master Oren threw up both hands. The falling stones stopped in midair, shaking.
OREN: Go! Both of you! I can hold it, but not for long!
AVI: We're not leaving you!
OREN: Avi. Listen to me. The Rebels need that map. You can do this without me. You have been able to for a while now.
# page
# chars:sera:worried:right, tibbo:worried:left
Sera grabbed Avi's hand and pulled. They ran. Behind them, the tunnel filled with dust and rumbling, and then everything went quiet.
Tibbo whimpered and hid inside Avi's hood.
* [Tell Sera you keep going]
    AVI: He told us to keep going. So we keep going. Together.
    SERA: Together.
* [Tell Sera you're scared]
    AVI: Sera... I'm scared.
    SERA: Me too. So let's be scared together. And keep going anyway.
- -> duel2

= duel2
# bg:asteroid_innerdoor
# chars:kael:angry:right
# holocron:l5c
At the last door, a figure dropped from the ceiling. Kael! Morvane's other apprentice had come in from the shadow side of the asteroid.
KAEL: You again! The Heartstone belongs to the Empire!
He leapt at Avi, his red saber blazing. # minigame:duel_2
* [Begin the trial]
-
~ lose_check()
{ last_result == "win":
    Avi sent Kael tumbling backward. But the floor shook, and the inner door began to open by itself.
- else:
    Kael pinned Avi against the wall. But the floor shook, and the inner door began to open by itself.
}
Light poured out. And behind them, out of the dust, came Master Oren, limping and grey with rock powder from head to toe.
OREN: I told you that you did not need me. But I am very glad I get to watch.
Avi hugged him so hard that a little cloud of dust puffed out of his cloak. The heart of the temple was open. # chapter_end:5
-> light_ch6

=== light_ch6 ===
~ chapter = 6
# chapter:6:The Heartstone
# bg:heart_hall
# chars:
# holocron:l6a
Beyond the door was a hall of enormous stone statues. And at the end, in a domed chamber, a crystal the size of Avi's head floated above a pool of light.
# prop:heartstone
The Heartstone.
Then the tallest statue moved. Its eyes glowed. Its voice was like rocks grinding together.
GUARDIAN: Who seeks the Heartstone?
# page
# chars:guardian:neutral:right
GUARDIAN: Many have come. Few have been worthy. Open my three seals, young one.
Kael tried to sneak past, but the Guardian simply lifted one huge stone finger, and Kael froze in place, unable to move.
GUARDIAN: Not you. Him. # minigame:guardian
* [Begin the trial]
-
~ lose_check()
GUARDIAN: You may approach.
-> allies

= allies
# page
# chars:morvane:angry:left, oren:worried:right
# holocron:l6b
But before Avi could take a single step, the temple shook. Inquisitor Morvane swept into the hall with a squad of stormtroopers, his long cape swirling.
MORVANE: Stop right there! The Heartstone belongs to the Empire! Lord Vader himself is waiting for it! Probably! Hopefully!
The stormtroopers raised their blasters.
{ tolla_honest:
    Then a slow, creaky voice echoed from the doorway. It was Archivist Tolla, holding a very old scroll.
    TOLLA: Stormtroopers! This temple is protected by Jedi Law, scroll seven, section nine! Out, all of you!
    The stormtroopers looked at each other, confused, and shuffled backward.
- else:
    Then a slow, creaky voice echoed from the doorway. It was Archivist Tolla, holding a clipboard.
    TOLLA: Official scroll inspection! Nobody move!
    The stormtroopers froze. One of them put down his blaster and started looking for a scroll.
    TOLLA: You were a terrible inspector, child. I came to show you how it is done.
}
# page
{ gub_helped:
    GUB: Soup delivery! Coming through!
    Gub burst out of a side tunnel, swinging four pots of soup. Stormtroopers slipped and slid in every direction.
    GUB: I told you! Gub never forgets!
- else:
    GUB: You jumped right over my soup, little Jedi. Gub noticed!
    Gub stood in a side tunnel with one very small pot. He looked at Avi. He looked at the stormtroopers.
    GUB: But Gub likes stormtroopers even less.
    He tipped it out. One trooper slipped, and knocked over all the others.
    AVI: I'm sorry about your soup, Gub!
}
{ nima_trust == 1:
    And outside, the Little Comet roared past the windows, chasing off Morvane's shuttle.
    NIMA: You trusted my flying, Avi. Now watch THIS!
- else:
    And outside, the Little Comet limped past the windows, trailing smoke, and bumped Morvane's shuttle right off its landing pad.
    NIMA: I still say my plan was better! But I'm here, Avi.
}
OREN: You were my student once, Morvane. There is still a seat by my fire.
MORVANE: I... Your jokes were TERRIBLE!
For just a moment, Morvane's red saber wobbled.
OREN: Avi. Go. Morvane is mine.
-> duel3

= duel3
# bg:heart_chamber
# chars:kael:angry:right
Kael broke free of the Guardian's spell. He planted himself between Avi and the Heartstone.
KAEL: This is my chance. If I bring the Heartstone to Vader, he'll finally notice me. I won't let you take that away!
AVI: Kael, you don't have to do this.
KAEL: Yes. I do. # minigame:duel_3
* [Begin the trial]
-
~ lose_check()
{ last_result == "win":
    Their blades locked. Both of them pushed with the Force at the same moment. The air crackled. And then Kael flew backward and slid across the floor, his saber rolling away.
- else:
    Kael knocked Avi down. But as he reached for the Heartstone, it flashed with blinding light and threw him backward across the floor.
}
-> spare

= spare
# page
# chars:kael:sad:right
Kael lay on the floor, out of breath. He looked up at Avi. For the first time, he did not look angry. He looked tired and alone.
KAEL: Go on. Tell me how weak I am. That's what Morvane always does.
* [Help him up]
    ~ rival_spared = true
    ~ light = light + 1
    Avi held out his hand.
    AVI: You're not weak. You're just on the wrong side.
    { rival_seen:
        AVI: I heard how Morvane talks to you. You deserve better than that.
    }
    Kael stared at the hand for a long time. Then he took it.
* [Tell him he lost]
    ~ rival_spared = false
    ~ dark = dark + 1
    AVI: You lost, Kael. Stay down.
    Kael looked away. He did not say another word.
- -> choice

= choice
# bg:heart_chamber
# chars:
# holocron:l6c
Avi stepped up to the pool of light. The Heartstone floated down into his hands. It was warm, and it hummed like a thousand crystals singing at once.
# prop:heartstone
He held it over the three map pieces. The symbols shifted, glowed, and became words and numbers. The location of the new Rebel base!
And then the Heartstone whispered to him.
"I can give you power, Avi. More than any Jedi. Keep me, and no one could ever tell you what to do."
# page
{ dark >= light or not mirror_good:
    Avi felt the pull of the whisper. Strong. Exciting. Dangerous.
}
What will Avi do?
* [Send the location to the Rebels and seal the Heartstone]
    -> ending_hero
* { dark >= light or not mirror_good } [Keep the Heartstone's power for yourself]
    -> ending_tempted

= ending_hero
# bg:hoth_base
# chars:oren:happy:left, sera:happy:right
Avi set the Heartstone back above its pool of light, where it would be safe. Then he sent the decoded location to Nima and the Rebel fleet.
Weeks later, the Rebels built their new base on an ice planet at the very edge of the galaxy, where the Empire would never think to look.
It was very cold. Master Oren wore three cloaks. Sera taught Avi to ride a fluffy snow lizard, and he fell off nine times.
{ mirror_good:
    SERA: You know, you could have taken that tunnel in the cave without me. Thanks for coming back.
- else:
    SERA: Next time you find a secret tunnel, you take me WITH you. Deal?
    AVI: Deal.
}
# page
# chars:oren:happy:left
That night, Master Oren sat down next to Avi by a warm heater, just like on the ship.
OREN: I am proud of you, Avi. Not because you won. Because of who you chose to be.
Avi thought about his little scrap starship back on Pell, and all the nights he had wondered where he belonged.
He did not have to wonder anymore. It was not a place. It was these people.
# page
# chars:tibbo:happy:right
{ rival_spared:
    Kael was there too. He had left Morvane and joined the Rebellion. He still scowled a lot, but now he scowled while fixing X-wings. # bg:end_hero # chars:
    KAEL: You held out your hand. Nobody ever did that before. Don't make it weird.
- else:
    One evening, a crackly message came in from far, far away.
    KAEL: Avi. Rematch. Someday.
    Avi wondered if that was a threat or a promise. He hoped it was a promise.
}
# page
Then Tibbo threw a snowball. It hit Master Oren right in the face.
There was a long silence.
Then the greatest snowball fight in the history of the Rebellion began.
And Avi, Padawan of the Jedi, laughed until his sides hurt. # ending:light_hero
-> END

= ending_tempted
# bg:heart_chamber
# chars:
Avi sent the location to the Rebels. He did help them. But he did not put the Heartstone back.
He slipped it into his pocket and walked out of the temple alone, while Master Oren called his name.
# bg:end_tempted
Years later, travelers on the outer worlds told stories about a hooded wanderer in a grey cloak, who belonged to neither the Jedi nor the Empire.
Some said he was a hero. Some said he was a mystery.
Sometimes, on quiet nights, he remembered Master Oren's voice by the little glowing heater: you do not have to face it alone.
Tibbo still rode on his shoulder. And sometimes, late at night, the wanderer wondered whether he had made the right choice. # ending:light_tempted
-> END
