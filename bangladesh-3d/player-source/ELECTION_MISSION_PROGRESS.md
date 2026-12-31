# ক্ষমতার লড়াই: where it stands

Code: `player/politics/mission.js` (story), `vote.js` (the vote), `props.js` (camps, posters, stage, polling), `vehicles.js` (hired vehicles), `fight.js`, `stagecraft.js` (voices, camera), `ui.js`.

| Phase | State |
| --- | --- |
| 1 NPC brain | done, see NPC_AI_PROGRESS.md |
| 2 Chairman মোতালেব হোসেন | done |
| 3 Mansion | done: one building of its own, two floors (the old village house that stood in the yard is gone; the upper floor is seen from outside only, its stair door stays shut), on its own land at the lane north of the bazaar (site `manor` in parcels.json), nobody else's home; gate, walls, drive, carport, garden, office, waiting, living and dining rooms, kitchen, bedrooms, servant and driver rooms were added round it |
| 4 Family and staff | done |
| 5 Car and driver জলিল মিয়া | done |
| 6 Daily routine | done |
| 7 Start of the mission | done: yellow M at the gate from the first minute, never starts by itself |
| 8 Opposition আব্দুল করিম | done |
| 9 Campaign, seven stages | done |
| 10 After the result | done: two courses, eight endings |
| 11 Lasting consequences | done |
| 12 Phone performance | level of detail, instancing and budgets done; **23.8 to 28.8 frames per second seen on the user's iPhone, below the goal of 30** |
| Added | whoever strikes the chairman has his guards, son and workers against him, the police are rung, and he is not let in until he apologises |

## Stages
1. ঘোষণা (4 min) 2. পোস্টার (8) 3. মাইক (6) 4. ঘরে ঘরে (6) 5. গোপন বৈঠক (about 4) 6. জনসভা (6) 7. ভোট (6) 8. ফলাফলের পরে (4 or more).
Left to itself the whole takes about 45 minutes, and with every goal met at once still more than half an hour. A stage ends sooner when its goal is met, and "এগিয়ে যান" skips on: the remaining effect of that stage is then calculated, not dropped. Each stage is a checkpoint; loading starts the stage he was in again.

## The result
Every voter has a leaning. Posters seen, loudspeakers heard, visits, promises, bribes, insults, evidence and the player's own standing move it. On the day each decides alone whether to go and whom to choose, with some chance in it. Nothing says beforehand who wins. The player has one vote.

## Endings
justice (evidence leads to an investigation), shield (people brought to safety), order (police called in time), fists (took part in the fight), power, fallen, hope, witness.

## Afterwards
Winner takes the office; memories and relations stay; arrests; a damaged campaign office stays damaged until mended (by the player, or after 15 min); posters fade over about 25 min; camps close after some minutes; small repeatable jobs from the chairman.

## Details
- Posters: a bundle is carried; while pasting it lies at his feet and the single sheet is in his hands.
- Residents answer from 20 recorded village lines, chosen by leaning, character, sex and age, not the same twice running.
- After the night of the envelopes the rumour goes round by day.
- The bathroom is used by the chairman in the morning, and the player can wash there.
- Inner doors of the new rooms and the furniture are solid.
