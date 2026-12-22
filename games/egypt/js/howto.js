// "How to play" cards: shown the first time each puzzle opens (the sand timer waits),
// and again from the ? button in the puzzle's top bar.
// goal = what you're trying to do; steps = how the controls work (keep each short).
export const HOW = {
  scrollcase: { goal: 'Open the scroll case.', steps: ['Look at the three pictures on the lid.', 'Find the sign on the wall that looks like each picture.', 'Tap the signs in the same order as the lid: first, second, third.'] },
  direction: { goal: 'Find where each line of signs starts.', steps: ['Look at which way the animals and people face.', 'They face the START of the line.', 'Tap "Start here" on that end. There are 2 lines to read.'] },
  doorpad: { goal: 'Spell 3 words on the keypad to open the door.', steps: ['Each sign stands for one sound, like a letter.', 'Tap the signs for each sound, in order. Undo fixes a mistake.', 'First an English warm-up word, then 2 real Egyptian words.'] },
  fallen: { goal: 'Put the fallen signs back on the wall.', steps: ['Tap a fallen sign to pick it up.', 'Tap the empty space that matches its picture name.', 'Fill every space. There are 2 rounds.'] },
  name: { goal: 'Write your name, AVI, in a royal cartouche.', steps: ['Tap one sign for each sound: A, then V, then I.', 'Egyptian had no V, so use the sign for f.', 'Your journal shows every sign and its sound.'] },
  champollion: { goal: 'Crack the code like Champollion did in 1822.', steps: ['Compare the two royal names, A and B.', 'First, pick which one says PTOLEMY.', 'Then find a sign that is in BOTH names.'] },
  boyking: { goal: 'Solve the mystery of the boy king\'s name.', steps: ['Read why his name looks out of order.', 'Pick the answer that explains it.'] },
  count: { v: 2, goal: 'Put two bags of rings together and find the total.', steps: ['The signs from both bags are on the mat.', 'Tap ten strokes to tie them into one hobble. Tap ten hobbles to tie them into one coil.', 'When nothing is left to tie, tap the total.'] },
  ledger: { v: 2, goal: 'Find the sleepy scribe\'s mistake and fix it.', steps: ['Read the signs: hobble = 10, stroke = 1.', 'Add the two numbers in each row, and check his total.', 'Tap the wrong row, then write the right number.'] },
  trade: { goal: 'Make a fair trade at the market.', steps: ['Egypt had no coins. Things were worth deben.', 'Work out what you gave and what you got.', 'Write how many loaves make it fair in number signs, then tap Check.'] },
  crew: { goal: 'Work out how much bread the tomb workers need.', steps: ['Each worker gets 10 loaves.', 'Find how many the whole crew needs, then how many more to bake.', 'Write your answer in number signs, then tap Check.'] },
  fewest: { goal: 'Open the number lock.', steps: ['Write the number using EXACTLY the number of signs the lock asks for.', 'Coil = 100, hobble = 10, stroke = 1.', 'Tap Check when you\'re ready.'] },
  big: { goal: 'Bonus: read a really big number.', steps: ['The lotus means 1,000.', 'Add up all the signs on the label.', 'Pick how many beads are inside. No timer here!'] },
  gods: { goal: 'Put each god\'s statue back in its own niche.', steps: ['Tap a statue, then tap the niche it belongs in.', 'Each niche shows a clue, like a crown or an animal head.', 'Two niches are faded, so read the written clues too.'] },
  stars: { v: 2, goal: 'Point the star dials at their gods, then answer the river question.', steps: ['Three gods stand on each rim. Only one owns those stars.', 'Tap a dial to turn its arrow to the right god. Do both dials, then tap Lock the stars.', 'Then pick the answer about the Nile.'] },
  judges: { goal: 'Answer all six judges.', steps: ['Each judge asks about something you learned in the tomb.', 'Tap the right answer. Your journal can help.', 'Get all six to nod.'] },
  scales: { goal: 'Balance your heart against the feather of Ma\'at.', steps: ['Tap a weight, then tap a pan to put it there.', 'Make both sides equal, then tap Weigh.', 'Tap a weight on a pan to take it off.'] },
  door: { goal: 'Open the 3 locks on the great door.', steps: ['Lock 1: write your name.', 'Lock 2: write a number in signs.', 'Lock 3: spell an Egyptian word.'] },
  school: { goal: 'Write 4 real Egyptian words by hand, like a young scribe.', steps: ['Trace each faint sign with your finger, one sign at a time.', 'Undo or Clear if the ink goes wrong. Tap Done to check: orange shows what still needs ink.', 'No timer here. Take your time.'] }
};
