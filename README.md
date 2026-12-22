# moonfall-observatory

[![make.fun · best-escape-room-game-20261221-1600](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/lisi359/moonfall-observatory/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/lisi359/moonfall-observatory/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)

**The moon is falling, the door has three locks, and the cat is asleep.**
**Moonfall Observatory** — entry for [Make the best escape room game on make.fun](https://make.fun/bounty/best-escape-room-game-20261221-1600).

One room in a single frame, readable at a glance: an astronomer's study at
night — arched window with an enormous sinking moon, desk with a steaming
teapot, bookshelf, a star chart hiding its clue in plain sight, a brass
orrery, a telescope, and the door on the right carrying all **three locks**
where you can see them: a **symbol-dial lock**, a **keypad lock**, and a
**brass padlock** on a chain. Your **inventory** runs along the bottom.

The clues chain in an order you can work out. Something glints in the
teapot; the drawer it opens holds a crank and a torn note; winding the
orrery lines its planets up — star, moon, comet — for the dial lock and
clicks its base open on a brass key for the padlock; and the keypad's four
digits are counted from the circled star clusters, through the telescope
or straight off the chart that hung on the wall all along. Hovering names
everything clickable, every pickup and lock answers with synthesized
WebAudio sound, and a hint button only appears once the room has stalled.
No assets, no network: every pixel and sound is drawn and sounded in code.

Controls: mouse to look, take and use; click an inventory item to inspect
it (the note reads itself aloud); digits type into the keypad, 1/2/3 turn
the dials, H takes a hint when offered, Esc closes a close-up, R plays again.

The game is the static site in `game/`. Play it with:

```sh
node serve.ts        # then open http://localhost:8080
```

`main.ts` (Node standard library only) hands the entry in: it copies
`game/` and `screenshots/` to `/output` and writes `/output/dossier.json`
with the vendored make.fun library. Locally:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
