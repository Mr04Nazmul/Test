# Universal NPC Brain – progress

Phase 1 of 4: one brain for everybody. Phases 2–4 are **not started**; they begin
only when the owner of the game says so.

## Architecture

Everybody who has a body in the game is one *person* in one registry, `ph.folk`
(`player/npc/brain/`). The old parts go on drawing and moving the bodies; they ask
the registry what the person wants and can do, and tell it what happened.

| File | What it holds |
| --- | --- |
| `npc/brain/person.js` | One person, pure logic: identity, trade, nature, needs, feelings, health, money, memory (short, long), relations, habits, `weigh` (utility), `plan`/`means` (GOAP), `vigour`, `confidence`, `pack`/`unpack` |
| `npc/brain/house.js` | Those who live together: kinship, one purse, one larder, meals, shopping, news of a wrong done to one of them |
| `npc/brain/index.js` | The registry: bodies to persons, hours lived near and far, frame budget, paying, sharing, talking, save, `report()` |
| `npc/brain/bodies.js` | Which person is in which kind of body, and what he is at just now |
| `school/own.js` | What pupils, teachers, sellers and rickshaw pullers do by their own will |
| `village/will.js` | The same for those of the village (was there; now uses the one brain) |
| `politics/needs.js` | The same for chairman, household, officers, party men, voters |

Pipeline: what happens (`event`, `seen`) → memory → needs (`live`) → feelings (`feel`)
→ goal (`weigh`, `decide`) → plan (`means`) → action (the part that moves the body)
→ outcome (`learn`).

Levels: under 32 m every .34 s, under 95 m every second, else every 5 s; at most
26 persons a frame. Those without a body are lived through by the hour, two a
frame. When the clock jumps (sleep) all of them live through these hours.

### For the later phases

- `ph.folk.offer(name, (person, ctx) => ({k, worth, go}))` – a new wish for anybody.
- `ph.folk.on(kind, f)` – hear what happens: `hit`, `run`, `rob`, `pay`, … or `*`.
- `ph.folk.seen(kind, x, z, r)` – something all those about have noticed.
- `ph.folk.report(body)` – who he is, needs, feelings, family, goal, memories.
- `UPDATE` in `index.js` – one step for each new version of the save.

## What decides what

| Category | Needs, money and feelings change |
| --- | --- |
| Villagers, farmers, fishers, women, shoppers | eat (buy, home, ask somebody), tea, rest, greet, join, quarrel, comfort, play, visit; pace |
| Pupils, teachers | snack or drink from a seller (paid), ask a friend, give, sit down, comfort, go past without a word |
| Sellers | eat, sit down, call louder when they have earned little |
| Rickshaw pullers | get down and buy food while they wait; how they answer a theft |
| Drivers and passengers | rest or eat between fares, a penniless one works on; fare goes from purse to purse; who cannot pay is helped, taken for nothing or refused |
| Residents | leave work to eat (shops with money, home without) or to rest; pastime; pace; greeting; courage |
| Shopkeepers | eat, tea, rest; earn from customers; credit or refusal |
| Police at the station | round, tea, bite, rest; anything that happens calls them back |
| Chairman, household, officers, voters | eat, tea, rest, comfort; the poor keep to their work. Missions always come first |

## Save

Key `folk` in the game's save, version 1: at most 420 persons and their houses.
A game saved before this has no such key: everybody begins anew, the rest loads as
it was. A broken or newer entry is ignored.

## Test results (Phase 1)

All of this was measured in a browser without a graphics card, on a server. None of
it was measured on a phone: the numbers only serve to compare old with new.

`node check-universal.mjs <url> [pure|village|school|bazaar|thana|politics|fares|save]`
puts the same people into different states and looks at what their bodies do. All
groups pass: full/hungry, rich/poor, fresh/tired, calm/afraid, and a sad one who is
comforted; families; a day out of sight; old, broken and new saves.

All 19 regular browser checks pass on this build (`check-tipped` failed once in the
long run and passed four times out of four when repeated), and the three without a
browser as well.

| Step of the game, ms (mean), same load | before | now |
| --- | --- | --- |
| bazaar | 18.6 / 14.5 | 16.5 / 13.8 |
| village (parish) | 7.4 / 7.6 | 7.3 / 7.5 |
| police station | 9.7 / 9.3 | 15.5 (disturbed: drawing took double too) / 9.8 |

| | before | now |
| --- | --- | --- |
| The brain itself, a frame | – | 0.06–0.22 ms for 400–615 persons |
| Script memory, MB | 216–218 | 217–220 |
| Last file loaded at 20 Mbit, s | 37.9 / 37.5 | 38.2 / 37.1 |
| Long run: textures, reloads | 131–156, none | 130–162, none |
| Save | 18 KB | 47 KB |

Found by these tests and put right: pupils had no will at break; the cast's meals
were cut off; a puller who was frightened off his way never went back; courage
changed in the middle of a fight; a crash when a grown person ate at the school.

## Known issues

- Not tested on a real iPhone.
- The earnings of those members of a family who are never seen are an estimate.
- Drivers rest and eat in their seats, they do not get off for it. The officer at the
  desk eats and drinks without a movement of his own.
- The chairman does not leave a journey or a meeting to eat.
- On patrol and in pursuit the police only slow down a little when tired.

## Remaining

- Phase 2: perception, rumours, friendship and enmity.
- Phase 3: work of each trade; reactions to rain, accidents, fights.
- Phase 4: face, eyes and hands; an interface for missions.
