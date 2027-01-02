# Universal NPC Brain – progress

Phase 1 of 4: one brain for everybody – done. Phase 2: what they see and hear,
rumours, friendship and enmity – done. Phase 3: work of each trade, weather, accidents
and fights – done. Phase 4: eyes, faces, hands, and one interface for missions – done.

## Architecture

Everybody who has a body in the game is one *person* in one registry, `ph.folk`
(`player/npc/brain/`). The old parts go on drawing and moving the bodies; they ask
the registry what the person wants and can do, and tell it what happened.

| File | What it holds |
| --- | --- |
| `npc/brain/person.js` | One person, pure logic: identity, trade, nature, needs, feelings, health, money, memory (short, long), relations, habits, `weigh` (utility), `plan`/`means` (GOAP), `vigour`, `confidence`, `pack`/`unpack` |
| `npc/brain/house.js` | Those who live together: kinship, one purse, one larder, meals, shopping |
| `npc/brain/index.js` | The registry: bodies to persons, hours lived near and far, frame budget, paying, sharing, talking, save, `report()` |
| `npc/brain/news.js` | What people know of what happened: who saw it, who heard it, who was told; how it is passed on, believed, distorted, put right and forgotten |
| `npc/brain/ties.js` | Friends and enemies: how they become so, how it fades, how it is mended |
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

- `ph.folk.ask`, `ph.folk.deed`, `ph.folk.missions` – see Phase 4.
- `ph.folk.offer(name, (person, ctx) => ({k, worth, go}))` – a new wish for anybody.
- `ph.folk.on(kind, f)` – hear what happens: `hit`, `run`, `rob`, `pay`, … or `*`.
- `ph.folk.seen(kind, x, z, r)` – something all those about have noticed.
- `ph.folk.report(body)` – who he is, needs, feelings, family, goal, memories.
- `UPDATE` in `index.js` – one step for each new version of the save.

## Phase 2: news and ties

`ph.folk.happen(kind, {who, whom, x, y, z})` – something happens in the open: a blow,
a theft, somebody run over, a quarrel, an accident, a treat, a refusal, an apology,
a peace. Each person near by looks or listens for himself:

- **Saw**: within 26 m (11 m by night), facing it or turned by the noise, no wall
  between (a real ray). Beyond 19 m (7 m by night) he cannot tell who it was.
- **Heard**: within the reach of the noise, less indoors or asleep. He knows that
  something happened and where, not who did it, and may go and look.
- **Told**: when two talk (greeting, at home, at the shop, in a hired vehicle, pupils
  at break, residents, the cast), each tells what weighs most and the other has not
  heard. It is believed by trust in the teller and by what he thinks of the one it is
  told of; certainty falls with every mouth. A hot-headed liar makes it bigger, or puts
  his enemy's name into it; one who saw it puts it right. Nobody tells a bad thing of
  himself. After about two days it is forgotten.

The player's name (`player/memory.js`) now follows from this. Before, everybody within
12 m knew it, walls or not, and the family at home at the same moment.

Friend: many good hours, or help. Enemy: wrongs again and again. Both hold through a
small thing in the other direction, and fade a little with every day.

| Friend or enemy | changes |
| --- | --- |
| Villagers | enemies quarrel sooner; a third who likes them steps between; one of good heart goes to make peace, and is accepted or not; shops of a friend preferred, of an enemy passed by |
| Pupils | make it up at break |
| Shopkeepers, drivers | credit or a free ride for a friend, never for an enemy |
| A fight | friends and kin of the beaten come to help; a friend of the player stays out |

## Phase 3: trades, weather and what happens on the road

| File | What it does |
| --- | --- |
| `npc/brain/life.js` | Decisions only, no movement: `weather` (what he does in the rain), `DUTIES`/`duty`/`fulfil` (what his trade asks of him now, and what comes of it), `respond` (what he does about something that happens before him) |
| `npc/brain/index.js` | `news` of an accident, a fight, a quarrel or a robbery puts an `event` on the mind of those who saw or heard it; `notice` does the same for what is no news (horn, procession, loudspeaker, police); `answer` takes it up; `summon` is for one who has been fetched; `around` lists who is near |
| `shelter.js` | Looks for dry places a little in every frame (at most 22 rays), remembers them, and keeps two from standing in one place |
| `sky.js`, `rainfall.js` | Showers that gather, fall and pass by themselves; drops and splashes that stop at the roofs |
| `village/rain.js` | The village in the rain: eaves, umbrella, taro leaf, working on, play, and back |

Who does what:

| | In the rain | Duties of his trade | At an accident, a fight, a quarrel |
| --- | --- | --- | --- |
| Farmers, labourers | with a hat they work on, a lazy one stops, in a storm all stop | hiring and wage, asking for work, selling the harvest, looking after the crop | all below, by nature |
| Villagers, elders, imam | nearest eaves, umbrella, hurry, tea where there is tea | counsel to one who is angry or sad, hearing the news | help, fetch somebody, go between, watch, run, take no notice |
| Housewives | as above, home first | calling the children in at dusk | as above |
| Children, pupils | some play in it, some run for the veranda | errand with the money of the family, stories, helping each other to learn | look or run |
| Teachers | veranda | looking after a sad, worried or hungry pupil | take the pupils away from it |
| Shopkeepers, tea stall | draw in what stands at the edge | serve and pass on the news | mind their goods, call others to help |
| Rickshaw, CNG | slower; in a storm a timid one waits | cleaning the vehicle between two fares, free ride for a poor friend | as before (they brake, get off, are frightened) |
| Police at the station | no rounds | hearing the news | the one at the gate goes there, looks to it, asks, comes back |
| Residents | roof or home | their own trades, as before | as the villagers |
| Chairman, party, voters | roof, umbrella | the chairman hears out who is in trouble and helps a poor one | their own, as before |

Who sees it, how near he is, whether the man is of his family, his friend or his enemy,
whether somebody is already helping, and his courage, kindness and curiosity decide.
Afterwards everybody goes back to where his day has him.

## Phase 4: eyes, faces, hands, and missions

| File | What it does |
| --- | --- |
| `npc/brain/express.js` | Decisions only: `mien` (his face), `gesture` (what his hands say as speaker, listener or alone), `draws` (what takes his eyes), `carriage` (how he holds his head) |
| `face/manner.js` | Carries them out: whom or what he looks at and how long, head and eyes, nodding, which sign for how long; for the many (`manner`) and for those with bones (`manner.bones`) |
| `school/signs.js` | The fourteen new poses of the crowd: explain, point, refuse, agree, ponder, plead, hips, whisper, count, heart, brow, comfort, soothe, worry |
| `temper.js` (`SIGNS`) | The same signs for residents and shopkeepers |
| `school/crowd.js`, `school/poses.js` | The head of a crowd figure is turned on the graphics card, neck and shoulders following |
| `npc/brain/deeds.js` | `ask`, `deed`, `missions` |
| `npc/brain/lost.js` | The first mission on it: a child that is lost at dusk |

Eyes: what happens before him, then whom he talks with, then he who plays, a vehicle, a
friend or an enemy going by, else the country. Only within 30 m, only what is before him,
beyond 2 m only with a free line of sight; a known face wears off. In prayer, in bed, at
fine work and in a fight the head is left alone.

Face: what has just happened, fear, anger, sorrow, then the talk (friend, enemy, bad news),
then tiredness, hunger, worry, joy. Hands: by what is spoken of (an accident, a secret,
money), by mood, by who speaks; the last two signs are avoided.

### For missions

```js
const F = ph.folk
F.ask(body, {kind, from, pay, risk, effort, good})   // {yes, worth, why}
F.deed(body, {kind, from, pay, worth, till, steps: [
  {to: {x,z} | person | 'player', pace, stop}, {follow: person | 'player', until},
  {meet: person, for}, {do: 'point', for, at}, {wait: seconds | f},
  {tell: person}, {give: taka, to}, {call: f}], end: (deed, 'done' | 'failed') => …})
F.missions.register(id, {auto, begin, resume, ended, stages: {
  name: {enter, tick, most, late, on: {pay, hit, news, deed, …}}}})
F.missions.start(id, data); .stage(id, name); .end(id, result); .state(id); .link(id, f)
F.on('mission', e => …); F.on('deed', e => …)
```

`kind` of a request: errand, search, follow, witness, help, work, campaign, message,
police, harm, lie, family. He says yes or no by liking, kinship, friend or enemy, need of
money, thrift, kindness, honesty, courage, tiredness, fear and anger, and `why` names what
weighed most. Nobody is moved like a puppet: the same legs, walls and road sense as
always; something worse happening before him comes first, then he takes it up again. One
whom nobody sees does it by time and distance alone.

| Who | A deed is done by |
| --- | --- |
| Villagers, farmers, women, village children | `village/will.js` |
| Pupils, teachers | `school/own.js` |
| Residents, police at their post | `routine.js` (the police go back to their post) |
| Shopkeepers | `keepers.js`, at the counter only; what takes them from the shop they decline |
| Chairman, household, officers, party, voters | `politics/needs.js` |
| Passengers, drivers under way | decline: they are on their way |

The election mission goes on as it was and reports its stages through `missions.link`.

**The lost child.** On some evenings between 16.6 and 19.6 h a child strays. Somebody of
its family misses it, worries, goes out, asks the neighbours; each answers by what he has
really seen, and points there or shakes his head; a kind one joins the search. Found by
them, or by the player: when he stands by the child for a moment or speaks to it, it
follows him, and he can lead it home. Then she (or he) is his friend, and it is told in
the village. No mark or writing says so; it is seen.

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

Key `folk` in the game's save, version 3 (versions 1 and 2 are brought up to it; 2 added
the news and what each knows of it, 3 the missions and their stages): at most 420 persons and their houses.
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

## Test results (Phase 2)

Measured as before in a browser without a graphics card, not on a phone.

`check-universal.mjs <url> news` (20 checks without the game) and `rumour` (in the
game, every category: villagers, families, pupils, residents, shopkeepers, drivers,
police, party and voters) pass. So do all earlier groups and all regular checks; those
that failed in the long run were looked into one by one:

- `thana`: the guard sometimes never came back from his round. This was already so in
  Phase 1. Put right: he goes back the way he came.
- `guise`: a resident had gone home to rest before his turn came. The check now sees to
  it that he is rested.
- `sense` ("aside") and `will` (children's game of catch) depend on chance; passed
  when repeated.

| Step of the game, ms (mean) | Phase 1 | Phase 2 |
| --- | --- | --- |
| village (parish) | 7.8 | 7.2 |
| bazaar | 14.1 | 13.4 |
| school | 7.5 | 5.8 |
| police station | 10.3 | 8.0 |
| evening | 12.3 | 11.5 |

One run each, and another program was still running at the beginning of the first: this
shows that it has not become slower, not that it is faster. Script memory 205–220 MB
in both. Last file loaded at 20 Mbit: 34.9 s. A save of Phase 1, made by the game that
was live, is taken up as it was.

Found by these tests and put right: a crash when a driver looked for a shop; residents,
shopkeepers and police could see nothing because their own bodies stood in the way of
their eyes; onlookers walked into walls; residents who are not drawn met nobody.

## Test results (Phase 3)

Measured as before in a browser without a graphics card, not on a phone. New groups of
`check-universal.mjs`: `life` (decisions, without the game), `rain`, `duty`, `react`.
On the final build all groups and all regular checks pass, but for:

- `sense` ("aside"): now and then the player has moved 1.13 m before the check expects
  it. The game without Phase 3 does the same.
- `react`, twelve finished runs: once the guard was not back at his gate in time, once three
  of its checks failed together (accident, horn, knock-down); the last four runs in a row
  had no failure. Who happens to be near, and whether he is one who looks away, is chance.
  The check of the resident failed more often, because he was at prayer or chose to take
  no notice; the check, not the game, was changed for that.

| Step of the game, ms (mean) | Phase 2 | Phase 3, dry | Phase 3, rain |
| --- | --- | --- | --- |
| village (parish) | 7.7 | 7.6 | 7.2 |
| bazaar | 12.7 | 11.6 | 12.6 |
| school | 6.4 | 6.5 | 6.3 |
| police station | 8.2 | 8.1 | 8.1 |
| evening | 13.0 | 11.5 | 13.0 |

One run each: no slower; differences of a millisecond are chance. The column for rain was
taken shortly before the last two changes (who chats or buys reacts too). Script memory
205–221 MB in both; in the long run 581–618 MB and 581–615 MB, no reload. Last file loaded at
20 Mbit 35–36 s in both; the scripts grew by 16 KB. Save 45 KB in both; one made by the
live game is taken up as it was.

Found by these tests and put right:

- From Phase 1: women of the village were taken for teachers.
- From Phase 2: the game threw an error when one whose memory was full heard something new.
- People on a detour climbed onto benches.
- Those who were talking or buying took no notice of a man knocked down next to them.
- The guard could not leave, the gate being shut.

## Test results (Phase 4)

In a browser without a graphics card, not on a phone. New groups of `check-universal.mjs`:
`express` and `deeds` (without the game), `signs`, `deed` and `lost` (in the game). The
whole suite was run once on the finished code, except for the last change to the reunion
of the lost child, after which `lost`, `signs`, `deed`, `express`, `deeds` were run again.

- All regular checks pass, `sense` too.
- `duty`: one check of thirteen (a labourer asking for work) did not finish once in the
  suite; three runs afterwards were good.
- `village` ("afraid they keep to themselves"): compares two small numbers of greetings and
  fails now and then; traced side by side, both builds behave alike there.
- `deed`: the same deed given to villager, woman, pupil, teacher, one of the political cast,
  resident and policeman is walked, done and left again by each; the shopkeeper does his at
  the counter and declines to leave.
- `lost`: in six runs the child came home each time, by its people and by the player. Two
  of them were marked failed because the child had fallen 15–17 m behind a player who goes
  straight through houses in the test; the check now allows 26 m.

| Step of the game, ms (mean) | Live (Phase 3) | Phase 4 |
| --- | --- | --- |
| village (parish) | 8.7 | 7.2 |
| bazaar (three runs) | 17.2 / 16.2 / 20.0 | 18.3 / 15.4 / 20.7 |
| school | 7.9 | 8.0 |
| police station | 10.5 | 10.0 |
| evening (three runs) | 12.3 / 17.5 / 16.0 | 15.0 / 20.3 / 17.2 |
| evening, one after the other under the profiler | 14.9 | 15.0 |

The machine was noisier than for Phase 3. Eyes, faces and hands by themselves cost 0.3–0.6
ms a step for about 150–240 people. Script memory 205–221 MB in both; long run up to 599 MB,
no reload by itself. Last file loaded at 20 Mbit 36 s in both; the scripts grew by 35 KB
before compression. A save made by the live game is taken up (46 KB, version 3).

Found by these tests and put right:

- The new eyes used a name on the body that the village already used for "not again before";
  people turned to the player over and over.
- Pupils in a game, and people on their way back, could not take up a deed.
- Nobody agreed to help in the search, because he had just been given the answer to make.
- The thanks for a child brought home were lost when something held its family up.

## Known issues

- There are few recorded lines about rumours: what is passed on is mostly seen in how
  people behave, not heard word for word.
- The police act on what they see and on calls, as before; a rumour alone does not set
  them going.

- There are hardly any recorded lines about rain and accidents either.
- Who is at prayer does not break it off for an accident.
- Customers at a counter turn and look, they do not leave it.
- Not tested on a real iPhone.
- The earnings of those members of a family who are never seen are an estimate.
- Drivers rest and eat in their seats, they do not get off for it. The officer at the
  desk eats and drinks without a movement of his own.
- The chairman does not leave a journey or a meeting to eat.
- On patrol and in pursuit the police only slow down a little when tired.

- In the search for the child there are no recorded words; it is shown by walking, faces
  and hands.
- Heads are turned and signs made only within 30 m; those who carry something in their
  hands make no signs.

## Remaining

Nothing of the four phases. Further missions (family events, village conflicts, police
inquiries, trade) can be written on `ph.folk.missions`; only the lost child is there now.
