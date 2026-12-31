# Test report: NPC brain and ক্ষমতার লড়াই

All runs were made in Chromium with a **software renderer** on a 4-core server. Nothing here was run on a real phone.
"Passed" means: run in the built game (or in Node where noted), watched by numbers, and by picture where it can be seen.

| Test | How | Result |
| --- | --- | --- |
| NPC brain | `node check-brain.mjs` | passed: interruption, recovery, memory, groups, senses; 300 minds in 0.17 ms a step |
| NPC reactions | eight kinds of events among 10 to 11 people in the bazaar | passed; the same event gets different answers |
| Chairman's routine | days run through; places and tasks logged | passed |
| Driver and car | whole trip: called, unlocks, starts, gate, passengers in, union office, wait, home, parks in the carport | passed |
| Entering and leaving vehicles | same trip; campaign vehicles and motorcycles | passed |
| Start of the mission | marker, offer, film, all of the way to the desk, choices 1, 2 and 3 | passed |
| Joining the other side | Karim at his camp | passed |
| Posters | workers fetch, carry, paste, hang; player pastes one and is paid | passed |
| Loudspeaker vehicles | two vehicles on the round | passed |
| Door to door | visits, answers, player's reply | passed; the whole stage: 13 residents spoken to |
| Secret meeting, bribes | meeting, two bribes (one taken, one refused), video, report | passed |
| Rally | stage, 41 seated, speech, motorcycles, march, quarrel, police | passed; the motorcycles find their way past the crowd |
| Voting | queue, identity check, booths, box, player's vote, count | passed; voters who had not come yet when the stage was skipped are calculated |
| Result | `node check-vote.mjs`; two whole runs | passed: Karim won after a clean campaign with evidence, Motaleb after one for him; an even village goes either way (38 % / 62 % of 60 elections) |
| The whole story without skipping | an automatic player goes to each mark and takes what is offered, at once, from the offer to the end | passed twice, no script errors; 33 minutes of play without any travelling time; won once by each side (43 : 45 and 46 : 39) |
| Conflict | 11 fighters, blocks, dodges, falls, surrender, flight | passed |
| Police | called, arrive, part them, arrest | passed |
| Chairman wins | victory march, protest, investigation, arrest | passed |
| Save and load | result, leanings, 52 posters; and in the middle of a stage | passed |
| Touch | 844 x 390 with touch: offer, answers, skip | passed; upright the game asks for the phone to be turned, as before |

## Older checks against the new build
Passed: controls, camera, places, village rooms and shops, outskirts roads, people (block, crash, quarrel), movement (gait, ride, car, boat), rge, brain, parish, school, wind, numbers, games.

- `check-sound` passes since its measure was changed; run it alone, under load it can miss the motorcycle.
- `check-buildings all` run in six parts: all passed.

## Cost, the same place in the old and the new build
| Place | Logic per frame, old / new | Draw calls | Triangles |
| --- | --- | --- | --- |
| Bazaar | 4.2 / 3.7 ms | 817 / 856 | 1.50 / 1.62 M |
| Mansion | 3.2 / 3.8 ms | 349 / 434 | 0.94 / 1.31 M |
| Mansion on its new site | 4.3 ms | 562 | 1.14 M |
| Rally (new) | 3.7 ms | 595 | 1.80 M |

On the user's iPhone two screenshots showed **23.8** (at the old gate) and **28.8** frames per second (in the living room): the goal of 30 is **not reached yet**.

## Found and put right while testing
- A person called away from a walk kept walking.
- A figure that loaded slowly pulled its person back to where loading began.
- Defenders in the bazaar stood too far off to take part.
- The driver's place was lost while he drove far away.
- Chairman late for his own speech; motorcycles all setting off at once.

## Blows against the people of the story (`player/politics/alarm.js`)
Played through in the real game loop with real punches; seconds are game time.

| Case | What happened |
| --- | --- |
| Chairman struck in his study | He protests; the secretary rings the police (17 s), guard there after 13 s, then the driver and the son; player beaten at 47 s, put outside the gate |
| Chairman struck in the living room | Cries for help by name; both guards, son, workers from the camp, driver and gatekeeper come; daughter rings the police; player beaten at 51 s |
| Chairman struck outside | Seven come; police arrive at 38 to 50 s if the fight lasts that long, and arrest him |
| Back in the yard afterwards | Told once to go, 14 s later they come; nobody rings for that |
| Apology at the gate | Fine of up to 500 taka, then he may come in again |
| Karim struck at his office | He cries out and hits back, four of his men come |

## Talk without a reason, lines per minute within 30 m (two minutes at each place)
| Place | Before | After |
| --- | --- | --- |
| Bazaar, west | 23.5 | 2 |
| Bazaar, east | 19 | 4.5 |
| By the tea stall | 8 | 0 |

What is left are mostly cries and help after somebody was knocked over. Answers, warnings and the story itself are not held back.

## The chairman's house is one building

The two-storey village house in the middle of the yard looked like somebody else's home and was taken out. The long house at the back has an upper floor of its own now, with a balcony. Seen from the lane, above, behind and in the court. Passed after it: crash, controls, village, buildings 3/6, vote, games, parish, school, wind, numbers, brain, the whole story for both sides, the attacks on the chairman (study, living room, outside), sound (run alone; under load it misses the motorcycle). Not tested on a real phone.

## The story goes by what he does, not by the clock

Played from first to last by a script that follows the marker and takes what is offered: for the chairman (envelopes delivered), for Karim (evidence given to him), for nobody (evidence kept): all three reach an ending, no errors. Also: 400 s of doing nothing leaves him in the same stage; leaving out a stage asks first; refusing the envelopes and striking the chairman both end his place in the party; loading in the middle of the night stage starts it again. Found on the way: the candidate took four minutes to set out for the first house (a wait for a journey that was never there). All earlier checks passed after it. Not played by hand on a phone.

## Nobody does things without a reason

`node check-sense.mjs <url>`; the build before it fails `phone`, `street` and `crowd`.

| Group | Before | After |
| --- | --- | --- |
| phone | left standing, he took a call by himself after 18 s | only when told to |
| aside | he stood in the road for ever | steps to its side after 10 s, after 2.5 s if a vehicle waits for him; any touch of the stick stops it |
| crowd | people of the story stood in the road up to 56 s, 255 person-seconds in 100 s | up to 16 s, 30 person-seconds |
| street | a fight with one of the chairman's men anywhere: "keep out of the house" | said at the house only; a ban only for blows there or against the family |
| house | ban, told, apology at the gate | the same |

The counter "মারামারি ৪/৮" is gone; when two more would bring the police it says so.

## A cycle that lies against him, talk beside the road, shadows

| What | Before | After |
| --- | --- | --- |
| cycle dropped on its side, against him or on its head, open road (`check-tipped.mjs`, 12 ways) | 7 set up and ridden at the first press; else held fast, or pushed along up to 7 m | 12 at the first press, and 24 more ways |
| people of the story standing in the road, bazaar, 150 s | 34 person-seconds, longest 16 s | 8 person-seconds, longest 8 s |
| draw calls of a frame with shadows, bazaar, four directions | 1113, 1108, 858, 1139 | 909, 1057, 730, 1066, the same picture |

`check-buildings all`, all six parts: no wall, cut or gap found. Frames per second were not measured on a phone.

## The many have figures of their own (`player/guise.js`, `people-tools/crowd.mjs`)

Everybody grown who is drawn with the crowd used to share five bodies, one of them dressed like the player.
Now there are nineteen figures (`characters/crowd`), and one with a figure near by is the same man far off.

| Same place, old and new build | draw calls | triangles |
| --- | --- | --- |
| bazaar, forenoon | 461 / 473 | 1.03 M / 1.08 M |
| bazaar, afternoon | 696 / 709 | 1.13 M / 1.18 M |
| school | 726 / 730 | 1.07 M / 1.06 M |

`check-guise.mjs` (new): the ten new residents stand on the ground and walk; those with a name are seen from 50 m.
Passed too: people, brain, vote, village, parish, school, sound, numbers, outskirts, and of sense all but `aside`,
which fails now and then in the old build as well. Not measured: frames per second on a phone.
Together with the river people (below) every check passes, `aside` too; only `check-buildings` was stopped by its time limit, unfinished.

## Twenty new faces (`people-tools/newfaces.mjs`)

Each is the mean of two of the older faces, eye on eye and mouth on mouth, with features, skin, hair and clothes of its own; the marks and pictures by which faces move are made along with it. Ten residents who had borrowed a face have one now, ten more are new, and the many wear them too (39 figures). The older faces have a softer skin; the player is as he was.

| Same place, before and after | draw calls | triangles |
| --- | --- | --- |
| bazaar, forenoon | 465 / 467 | 1.05 M / 1.09 M |
| home | 247 / 273 | 608 k / 704 k |

Passed: guise (all 20 stand and walk), people, life, vote, brain, parish, school, sound, outskirts, camera, places, rge, village. `aside` of sense failed 2 of 5 times, as it does now and then without this. Not measured: frames per second on a phone.

## Life goes on without him

`node check-life.mjs <url> [greet|river|touch|pass]`; the build before it fails greet, river and pass.

| Group | Before | After |
| --- | --- | --- |
| greet: close past 24 people | 13 salams, 23 turned to him | none; whoever he stands before and looks at still answers |
| pass: another easybike drives past his own, 8 ways | 5 times left without driver and brakes, as after a crash | never |
| river | empty boats | two boatmen row up and down about 60 m, four boats and five men on the bank fish; nobody at night |

In 16 passes, some of them head-on with the gas down, the old build tipped a vehicle to 80 degrees; now 19 at most. A vehicle that is held up for 14 s lets its passengers off, turns round and goes on. Drivers, passengers and rickshaw pullers have different heads, beards and clothes. The player stands with the feet under the hips and the arms beside the body.
All other checks passed. Frames per second were not measured on a phone.

## The fishers have a body

`node check-life.mjs <url> touch`; the build before it fails: he could walk right through the people at the river, and nothing came of it.

| What | Before | After |
| --- | --- | --- |
| walked into, 5 on the bank from three sides, 3 in boats | 0 m apart | never nearer than 0.45 m |
| he comes close or stands there | nothing | the head turns, a word is said, the rower stops while a stranger is aboard |
| he stands where the net is thrown | thrown through him | it is held back, he is told to move |
| struck | nothing | they feel it and act like the other villagers |
| morning, dusk | appeared and vanished | they walk from home and back |

Whoever sits at work in the open is not walked through any more after a push of 0.8 s. Caught between a slope and a person he used to be "falling" on the spot until he was thrown down hurt; that counts as standing now.
