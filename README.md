[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/indraHA01/makefun-best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/indraHA01/makefun-best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

# Lanternfall — a card duel on the Sunken Stair

The lighthouse drowned a hundred years ago, but its lamp still burns under the sea —
and every night **Marrow, Keeper of the Undertow**, climbs the flooded stair to snuff
it. You are the last lamplighter. Hold the light with cards.

An original lane-duel card game built for
[make.fun](https://make.fun/bounty/best-card-game-20261218-0000)'s best-card-game bounty.
No assets, no libraries, no network: every card, sound and mote of lamplight is drawn
or synthesized in code.

## How it plays

- **Three lanes** — the Stair, the Gallery and the Lamp Room. Play creatures into
  lanes; at the end of your turn Marrow answers, then everything clashes lane against
  lane. An unguarded creature strikes the enemy **hull** (both start at 20).
- **The tide rises.** Each round the sea floods one lane in rotation; creatures there
  strike for **+1**. Timing a big creature into the flooded lane — or abandoning a
  lane Marrow is about to flood — is the heart of the game.
- **Oil is mana.** It grows by one each round (up to ten) and refills; cards cost
  1–6 oil. Decks are 32 cards: two copies of sixteen original creatures.
- **Suits of the Sunken Stair** — ✦ Lantern, ≈ Tide, ⚓ Anchor, ☾ Moon — and keywords
  that bend the lanes: *rush* (strikes the round it arrives), *guard* (mends your
  hull as it dies), *echo* (returns to hand), *swell* (+1/+1 each round), plus
  arrival tricks: draw from the wreck, singe a hull, mend, or drown the creature
  facing you.
- **Marrow thinks.** She values trades, flood bonuses, unguarded lanes and lethal
  burn before every play — she will drown your best creature and race your hull
  when she smells blood.

## Controls

- Mouse: click a card in your hand, then click a lane. **End turn** lets them clash.
- Keys: `1`–`7` pick a card, `Q` / `W` / `E` choose a lane, `Space` ends the turn,
  `Esc` deselects, `M` mutes the synthesized sound.

## Run it

```sh
node serve.ts            # serves game/ on http://localhost:8080
```

Or open `game/index.html` through any static server — it plays fully offline.

Hand-in (make.fun): `MAKEFUN_OUTPUT_DIR=out node main.ts` copies `game/` and
`screenshots/` out and writes `dossier.json` via the kit's vendored library.

## License

MIT — see [LICENSE](LICENSE).
