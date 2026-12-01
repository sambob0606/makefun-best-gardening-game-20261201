# Moonwater Rows

[![make.fun bounty](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![make.fun rank](https://make.fun/badge/best-gardening-game-20261201-2200/sambob0606/makefun-best-gardening-game-20261201/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![make.fun reward](https://make.fun/badge/best-gardening-game-20261201-2200/sambob0606/makefun-best-gardening-game-20261201/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

Moonwater Rows is an original offline gardening game for desktop Chrome. Tend eight soil beds through a four-season year: choose seeds, keep moisture alive, harvest at the right moment, sell produce, buy the next planting, and finish the year with the strongest garden ledger.

## Play

Serve the `game/` folder with any static file server, then open `index.html`. The game uses only local files and needs no network access.

- Move the gardener with `WASD` or arrow keys.
- Click a bed to walk the focus there, or press `Space` / `Enter` to use the selected tool.
- Press `1`–`4` to choose seed packets, `Q` for the watering can, `E` to harvest, and `N` to end the day.
- Use the market buttons to sell harvests and buy seeds.
- Watch the season calendar: spring favors quick greens, summer rewards fruiting crops, autumn pays for roots, and winter turns stored harvests into the final score.

## Hand-in

Run `MAKEFUN_OUTPUT_DIR=out node main.ts` to copy `game/` and `screenshots/` into `out/` and write `out/dossier.json`.
