# Custom Tank Assault (WTOffline mod)

Adds an **Assault (Custom)** tank PvE mode next to the stock Assault button.

## Features
- Unlimited respawns; the round no longer fails when the whole team is dead for a moment
- Enemy waves start with 12 tanks and grow to 30, spawned as three separate groups
- 0-3 enemy planes per wave, rising with the wave number
- Optional ammo regen (refill every 10 s)
- Player may spawn in planes and helicopters; team bots stay tanks
- In-battle shop panel: spend AI kill points on allied MBTs, light tanks, SPAA or air support. Bought allies only appear after buying, one every 4 s

## Install
Unzip into `%APPDATA%\WTOffline Launcher\mods\` so you get `mods\custom-tank-assault\mod.jsonc`, then enable the mod in the launcher and rebuild the game copy.

## Config (`config.jsonc`)
- `ammoRegen` (true/false)
- `extraAllyBots` (number of extra allied team bots)

No game files are included. All mission changes are patches that include the stock files of your own game copy.
Requires WTOffline launcher 0.1.7+, game 2.61.0.x.
