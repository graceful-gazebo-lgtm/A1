// Star Wars: Two Paths of the Force
// Story script in Ink (https://www.inklestudios.com/ink/). Compiled to jedi.js.
//
// How the game reads this file:
//   NAME: words       a spoken line (shown on the page, and as a speech bubble if short)
//   [[word]]          a Lexicon word Avi can tap for its meaning
//   # bg:id           new page with background jedi_bg_<id>
//   # page            new page, same background
//   # chars:a:mood:left, b:mood:right   characters shown on the picture
//   # minigame:id     at the END of a line: a trial or battle follows. Put "* [Begin the trial]" right after,
//                     then a line with just "-" (a gather, so later choices are not merged into this one);
//                     the result goes into last_result ("win" or "lose")
//   # timed:15        at the END of the line before choices: those choices are on a timer (seconds)
//   # chapter:N:Title chapter title card
//   # chapter_end:N   at the END of the chapter's last line: chapter finished (stars, Path Map)
//   # holocron:id     a hidden holocron is tucked into this page's picture
//   # pick_side:light at the END of a line: the prologue is over and Avi has picked a side
//   # trophy:id       award a hub trophy (ids in catalog.js trophies.jedi)
//   # ending:light_hero at the END of a side's last line: that ending is reached (hub rewards, trophies)

VAR side = ""
VAR light = 0
VAR dark = 0
VAR sith_name = "Darth Noodle"
VAR last_result = ""
VAR losses = 0
VAR chapter = 1
VAR crystal = "blue"
// tracked choices (six per side)
VAR tolla_honest = false
VAR brixx_kept = false
VAR gub_helped = false
VAR nima_trust = 0
VAR mirror_good = true
VAR rival_spared = false
// heart scenes (Dec 22)
VAR rival_seen = false
VAR friend_bond = false
VAR hex_carried = false

-> DONE

=== function lose_check() ===
{ last_result == "lose":
    ~ losses = losses + 1
}

// =====================================================================
// PROLOGUE: THE SPARK (the same for both sides)
// =====================================================================

=== prologue ===
~ chapter = 0
# chapter:0:The Spark
# bg:prologue_yard_day
# chars:avikid:happy:center
In a quiet corner of the galaxy, on a dusty frontier world called Pell, there was a scrap yard. It was full of broken starship parts, squeaky droids and mountains of junk.
And it was full of Avi.
Avi was seven, and he was the best scrap hunter on Pell. He could find a working power cell in a pile of rust faster than anyone.
# page
# chars:avikid:surprised:center
But lately, strange things kept happening around him.
Wrenches slid into his hand before he reached for them. Lost bolts rolled out from under the junk piles, as if they wanted to be found. Once, he caught a falling toolbox without even looking up.
Old Mags, who ran the yard, said he had very quick hands. Avi was not so sure it was his hands.
# page
# chars:avikid:worried:center
CLANG! High on the tallest junk tower, a crane jerked. A shower of tools and scrap came tumbling down toward the droids below.
Avi did not think. He just reached out. # minigame:catch_scrap
* [Begin the trial]
-
~ lose_check()
{ last_result == "win":
    Spanners, bolts and one very surprised droid hung in the air for a heartbeat. Then they floated gently down to the sand.
- else:
    Most of the scrap stopped in midair. A few bolts bounced off a droid's head with a BONK. The droid said a word Avi was not allowed to repeat.
}
-> prologue_night

= prologue_night
# bg:prologue_yard_night
# chars:avikid:surprised:center
That night, the whole town crowded around Old Mags's holo-radio.
"...the Empire's battle station, the Death Star, has been destroyed! The Rebels won at Yavin!"
Some people cheered. Some people whispered and looked over their shoulders. Avi climbed onto a junk pile to look at the stars, and he felt something strange. Like the whole galaxy had taken a deep breath.
Avi had a secret. Under his bunk he kept a little starship he had built out of scrap. Every night he told it where they would fly someday.
Somewhere out there, he was sure, there was a place where he really belonged, with people who would be glad he was there.
# page
# chars:oren:happy:left, avikid:surprised:right
A man in a hooded brown cloak stepped out from behind a pile of old engines. He had a kind face, a short grey beard, and a bowl of soup in one hand.
OREN: Hello, Avi. My name is Oren. I felt you catch those tools today. I have been looking for someone like you for a very long time.
OREN: There is an energy that flows through every living thing. It is called the Force. And it is very strong in you.
* [Ask if the soup is for him]
    OREN: No. But you may have some. Soup is how all good friendships begin.
* [Ask what the Force is]
    OREN: It is what binds the galaxy together. Like soup binds vegetables together. That is a joke. I am famous for them.
- -> prologue_morvane

= prologue_morvane
# page
# chars:morvane:angry:left, avikid:worried:right
Before Avi could say a word, a red light blazed across the yard. Every droid squealed and hid.
A tall figure in a black mask strode out of the dark, his long cape swirling dramatically. He paused to let it swirl a second time.
MORVANE: The boy is MINE, Jedi. I am Inquisitor Morvane, servant of the Empire. I sensed his power from across the sector.
MORVANE: Come with me, child. I will teach you to be strong. Feared. So very, very fearsome.
When Avi looked back, Oren was gone. But somehow, Avi could still hear his voice, quiet and calm, inside his head.
"You must choose your own path, Avi. Close your eyes."
-> prologue_vision

= prologue_vision
# bg:prologue_vision
# chars:avikid:determined:center
Avi closed his eyes. The scrap yard melted away.
He was standing in a place made of mist and starlight. In front of him stood two tall doorways.
One glowed warm and blue, like sunrise over a jungle. Through it he could hear a gentle voice, a happy chirp, and friends laughing.
The other burned cold and red, like lava under a storm. Through it he could hear a deep, mechanical breath, a sarcastic beep, and the hum of great power.
# page
Both doors were waiting for him. And through both of them, Avi could feel the same thing calling: a place to belong.
Behind the blue door, he could be a Jedi Padawan, training in secret to help the Rebellion.
Behind the red door, he could be an apprentice of the dark side, hunting for the Empire.
Avi took a deep breath and stepped forward.
* [Step through the blue door]
    Avi walked into the warm blue light. # pick_side:light
    -> END
* [Step through the red door]
    Avi walked into the cold red glow. # pick_side:dark
    -> END
