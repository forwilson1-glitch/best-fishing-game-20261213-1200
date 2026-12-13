# Emberfin Cove 余烬湾

[![make.fun competition](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/forwilson1-glitch/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/forwilson1-glitch/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

A small original fishing game for the make.fun **best-fishing-game-20261213-1200** bounty.
One angler, one lantern dock, seven fish, and a day that melts from dawn to night.
Pure Canvas + vanilla JavaScript — no libraries, no build step, no network requests.
Open `game/index.html` in a desktop browser and fish.

## How to play

- **Cast** — hold `Space` (or the mouse) to charge the power meter, release to throw.
  Longer casts reach deeper water, where the heavy, valuable fish cruise.
- **Read the bobber** — small fish tap the bait with a light dip and a thin ripple.
  Strike at a tap and you scare everything off. A real take drags the bobber under:
  that is your moment.
- **Strike** — press `Space` inside the bite window to hook the fish.
- **Fight** — hold to reel, but watch the tension meter. The fish surges in bursts
  (arrow + splash); reeling hard through a surge snaps the line. Ease off, let the
  tension fall, then reel again until its stamina runs out and it leaps into your log.
- **The day** — land 8 fish or earn 850 gold to complete the day, then press `R`
  for a new one. Dawn, noon, dusk and night each wake a different shift of fish.
- **Spots** — `1` Reed Shallows, `2` Lantern Dock, `3` Deep Channel. Each spot has
  its own water, backdrop and fish weights; the channel fights back hardest.
- **Gear shop** — spend gold on Rod (cast power, slower meter), Lure (faster bites,
  rarer fish) and Line (higher tension cap). Click a price, or press `B` to highlight
  the shop.

The catch log on the right records every fish with its weight and value; trophy
fish near their species maximum earn a bonus. Somewhere out there, at dawn and
dusk in deep water, swims the Emberfin King.

## Controls

| Input | Action |
| --- | --- |
| Hold `Space` / mouse | Charge cast |
| Release | Throw |
| `Space` on the bite | Strike |
| Hold `Space` / mouse | Reel (ease off during surges) |
| `1` `2` `3` | Switch spot |
| `B` | Highlight gear shop |
| `R` | New day |

## Layout

- `game/` — the static game (`index.html`, `styles.css`, `src/` one module per job:
  species, spots, state, casting, reeling, render, fish-art, panels, audio, shots)
- `screenshots/` — four renders of the game itself (`?shot=cover|bite|reel|shop`)
- `main.ts` — copies `game/` + `screenshots/` to the output directory and writes
  `dossier.json` via `vendor/makefun-game.ts`

MIT licensed. Sound is synthesised live with WebAudio; there are no audio files.
