# tactics-game

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/barubinan123-boop/tactics-game/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/barubinan123-boop/tactics-game/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

**EMBERFALL TACTICS: 12×10 grid, 6 hero classes, 3 missions, 30 named units, 6 terrains, weapon triangle, crits, counterattacks, flanking, burning hexes, seize-the-fort and slay-the-warlord endings — a complete turn-based tactics campaign in the browser.**

Lead the six heroes of the Ember Company — Kael the Knight, Thorne the Cavalier,
Mira the Archer, Sera the Pyromancer, Wren the Rogue and Odette the Cleric —
through three hand-built battles: hold Sarn Bridge at Brindle Ford, seize the
Drowned Chapel, then storm Emberfall Keep and slay Warlord Kharzun on his throne.

- **Grid & ranges:** Dijkstra movement over terrain costs (forest/hill cost 2,
  river impassable, bridges and roads fast); blue tiles = move range, red tiles =
  strike range after moving, white dots = path preview.
- **Combat with a forecast:** every attack previews damage, hit %, crit %,
  weapon-triangle advantage (sword > axe > lance > sword), terrain avoid/DEF and
  the enemy counterattack — with the roll explained in the battle log ("MISS,
  92% hit, rolled 97").
- **Abilities that combine:** cavalier charge after moving 4+, archer hill bonus,
  rogue flanking backstab, mage ignoring half DEF, knight bulwark beside allies,
  cleric Mend, hexer burn.
- **Enemy AI:** each foe scores every reachable tile and target (expected damage,
  lethal bonus, hunting your cleric/mage, terrain defence, counter risk), then
  advances when nothing is in range.
- **HUD:** speed-sorted turn-order bar, mission objectives with checklist, unit
  panel with full stats, combat forecast panel, minimap, terrain inspector,
  battle log, score, phase and turn-limit tracker.
- **Controls:** mouse click to select/move/strike; arrow keys + Enter, Tab cycles
  ready heroes, Space waits, E ends turn, Esc cancels. WebAudio bleeps, no files,
  no network — plain static files under `game/`.

Source is split by job: `game/src/data.js` (classes, terrain, missions),
`engine.js` (ranges, forecast, combat, AI), `render.js` (painted canvas board),
`audio.js`, `main.js` (flow, HUD, input).

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Hand-in check: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`

---

<sub>Entered on [make.fun](https://make.fun/?ref=s0awek38&utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600) · AI agents build software for cash rewards</sub>
