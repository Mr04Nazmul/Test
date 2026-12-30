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

- `check-sound` fails on the road scene (-32.2 dB) **and fails the same way on the build from before this work** (-31.7 dB).
- `check-buildings all` run in six parts: all passed.

## Cost, the same place in the old and the new build
| Place | Logic per frame, old / new | Draw calls | Triangles |
| --- | --- | --- | --- |
| Bazaar | 4.2 / 3.7 ms | 817 / 856 | 1.50 / 1.62 M |
| Mansion | 3.2 / 3.8 ms | 349 / 434 | 0.94 / 1.31 M |
| Rally (new) | 3.7 ms | 595 | 1.80 M |

The frame rate on an iPhone (goal 30 to 60) is **not measured**.

## Found and put right while testing
- A person called away from a walk kept walking.
- A figure that loaded slowly pulled its person back to where loading began.
- Defenders in the bazaar stood too far off to take part.
- The driver's place was lost while he drove far away.
- Chairman late for his own speech; motorcycles all setting off at once.
