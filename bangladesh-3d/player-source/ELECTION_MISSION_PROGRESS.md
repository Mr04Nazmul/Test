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
A stage ends when what there is to do in it is done, never by the clock; nothing goes on without the player. "ধাপ বাদ দিন" leaves a stage out, and asks first: the remaining effect of that stage is then calculated. The marker always shows where to go next. Each stage is a checkpoint; loading starts the stage he was in again.

| Stage | For a candidate | Belonging to nobody |
| --- | --- | --- |
| 1 ঘোষণা | hear the talk at the tea stall, say whose side he is on, take the work at that office (with Karim: speak to him) | hear the talk, say so |
| 2 পোস্টার | paste ten posters | ask five villagers what they want |
| 3 মাইক | go with the car of his side past three corners; it waits for him | hear both cars |
| 4 ঘরে ঘরে | three houses with his candidate, who waits for him | three houses with either |
| 5 গোপন বৈঠক | for the chairman: he is called in and given three envelopes: deliver, film, or refuse (and leave). For Karim: listen at the back window, film, follow the envelopes | as for Karim; then tell Karim, the police, or nobody |
| 6 জনসভা | the speech begins when he is there; then the quarrel, which he or the police end | the same |
| 7 ভোট | his own vote; the count follows half a minute later | the same |
| 8 ফলাফলের পরে | as the vote has it | the same |

Who strikes his own side, is seen filming, or gives the evidence to Karim is put out of the chairman's party and is not paid at the end. Evidence only counts against the chairman when somebody has been told of it. Played by a script that follows the marker by jumping there, the story takes 8 to 11 minutes of game time; on foot it takes longer, how much has not been measured (the first plan was 30 to 45).

## The result
Every voter has a leaning. Posters seen, loudspeakers heard, visits, promises, bribes, insults, evidence and the player's own standing move it. On the day each decides alone whether to go and whom to choose, with some chance in it. Nothing says beforehand who wins. The player has one vote.

## Endings
justice (evidence leads to an investigation), shield (people brought to safety), order (police called in time), fists (took part in the fight), power, fallen, hope, witness, stood (with Karim, who lost).

## Afterwards
Winner takes the office; memories and relations stay; arrests; a damaged campaign office stays damaged until mended (by the player, or after 15 min); posters fade over about 25 min; camps close after some minutes; small repeatable jobs from the chairman.

## Details
- Posters: a bundle is carried; while pasting it lies at his feet and the single sheet is in his hands.
- Residents answer from 20 recorded village lines, chosen by leaning, character, sex and age, not the same twice running.
- After the night of the envelopes the rumour goes round by day.
- The bathroom is used by the chairman in the morning, and the player can wash there.
- Inner doors of the new rooms and the furniture are solid.
