// =====================================================================
// DARK SIDE
// =====================================================================

=== dark_ch1 ===
~ side = "dark"
~ chapter = 1
# chapter:1:The Summons
# bg:korvax_exterior
# chars:
# holocron:ch1_a
Lightning split the sky over Korvax. Rivers of lava glowed around a black fortress with tall red windows.
Deep inside, an apprentice named {sith_name} was practicing his most fearsome scowl in a polished helmet.
# chars:hex:neutral:right
HEX: Bzzt. Scowl rating: four out of ten. You look like you need a nap.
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
- -> dark_ch1_drills

= dark_ch1_drills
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
    A drone bonked Avi on the head. Then Hex zipped in and zapped it with a spark. It dropped like a rock.
    HEX: You are welcome. I accept payment in oil.
}
-> dark_ch1_calm

= dark_ch1_calm
# page
# chars:kael:determined:right, morvane:neutral:left
A lanky boy with spiky hair leaned against the wall. It was Kael, Morvane's other apprentice.
KAEL: Lucky shots. Lord Vader would never pick you. # timed:15
* [Stay calm and focused]
    ~ light = light + 1
    AVI: We'll see who Vader picks.
    Kael blinked. He had expected a fight.
* [Let your anger flare]
    ~ dark = dark + 1
    Avi's eyes flashed. The training drones rattled in the corner all by themselves.
    MORVANE: Yes. Feel that power. But control it.
- -> dark_ch1_end

= dark_ch1_end
# page
# chars:morvane:happy:left, kael:surprised:right
A blue hologram flickered to life in the middle of the room. A tall figure in black armor. His breathing filled the hall.
"The Rebels are hiding a new base. Find it."
The hologram vanished. Morvane looked so happy he almost danced.
MORVANE: Lord Vader spoke to us! Their map is split into three pieces, and an [[ancient]] crystal called the Heartstone can join them. You two will find it. Together.
Kael and Avi looked at each other. Neither of them looked happy about the word "together." # chapter_end:1
-> END
