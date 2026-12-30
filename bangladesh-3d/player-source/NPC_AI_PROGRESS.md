# NPC brain: where it stands

Everything runs in the page itself. No AI service, no paid API and no network request is involved in what an NPC decides.

| Part | File | State |
| --- | --- | --- |
| One mind: identity, traits, feelings, relations, memory, task queue, state machine, behaviour-tree helpers | `player/npc/mind.js` | done |
| All minds: senses, events, reactions, groups, spatial grid, time slicing, save | `player/npc/society.js` | done |
| The cast of 28 and 96 voters | `player/politics/roster.js`, `cast.js` | done |
| Places, paths | `places.js`, `nav.js` | done |
| Bodies: full figure near, crowd figure farther off, nothing drawn beyond | `bodies.js` | done |
| Day plans, orders of the chairman, secret meetings | `routines.js` | done |
| Family car and driver | `chauffeur.js` | done |

## What a mind has
Persistent id, name, age, occupation, home, workplace, personality traits, day schedule, relations (like, trust, kind), party and loyalty, courage, aggression, fear, anger, trust, money, health, stamina, short and long memory, present goal, queue of tasks. A stronger task interrupts a weaker one; the weaker one is taken up again afterwards.

## Senses
- Sight: a cone, a range and a ray against the world, so walls hide things.
- Hearing: every event has a loudness; distance decides who notices.
- Recognition: family, friend, enemy, authority, stranger.

## Reactions
Horn, accident, argument, fight, injured person, police, gathering, loudspeaker, danger, bribe, shout. The answer is chosen by utility from traits, feelings and relations: flee, shelter, watch, record, help, intervene, join, call the police. In the measured run one fight among 11 bystanders gave: 7 fled, 1 filmed, 1 called the police, 1 joined, 1 sheltered.

## Level of detail
| Distance | Thinking | Moving | Body |
| --- | --- | --- | --- |
| under 26 m | often | every frame | full figure (4 to 12 by device), rest crowd figure |
| 26 to 90 m | less | 15 a second | instanced crowd figure |
| beyond | seldom | twice a second | none |

A budget limits how many minds think in one frame (10 to 34 by device).

## Limits
- Blows, blocks and staggering are animation. Whoever is knocked down near the player falls as a jointed physical body with muscles (`player/impact.js`) and gets up out of it; in the crowd farther off the fall is simpler.
- Conversations use recorded lines and small exchanges, not free language.
- The 5 people with a job at the election and the police of this story (3 + 2) are drawn only when their duty calls them out.

## Added: they stand up for each other, and they talk less
- `player/politics/alarm.js`: a blow by the player on anyone of the story is noticed each time. Who belongs to him (family, friends, those who work for him) comes from up to 140 m, fights with the village's own brawl logic, the others flee, cry out, and one rings the police. Remembered as `struck`, with lower liking and trust.
- One shared long pause (45 to 90 s) for all talk without a reason, in `player/voice.js` (`quiet`, `aired`); talks between neighbours are mostly seen, not heard.
