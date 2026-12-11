# Custom Tank Attack

A WTOffline mod that adds **Attack (Custom)**, a tank PvE mode in which you take three points one after the other while AI waves defend them.

It needs the **Custom Tank Assault** mod (wave logic, ammo regen), which is included here. Custom Tank Assault also adds the Assault (Custom) mode on the stock PvE maps.

## The mode

- Take point A, then B, then C. C wins the mission.
- Only one capture zone exists at a time. It is neutral and only players can take it, so holding it costs nobody tickets.
- Every point is defended by at most two enemy waves. The next wave waits until you take the point.
- Each wave comes in three groups from up to three places around the active point. Some hold the point and others counter-attack: first toward your base, later toward the point you took last.
- After you take A or B, four extra spawn spots open behind that point. The base spawns stay available.
- Bought allies and the shop of Custom Tank Assault are switched off in this mode.

## The map: Hessen Hook

An original 4 x 4 km map of Hessian hill country made with the War Thunder CDK. It ships as `client/files/levels/wto_hessen_hook.bin`.

- The playable area is 2.9 x 2.9 km, ringed by wooded mountains.
- The player base is in the south-west.
- A is a village in the eastern lowland.
- B is a farm on the central hill.
- C is a village in the north-west.
- There are hills, a dry creek valley, woods for cover, hedgerows, tree lines, an asphalt road and dirt tracks.
- The map has a navigation mesh, so the AI tanks can find their way across it.
- Trenches stand in front of every point, and SPAA nests stand behind them.

## Install

You need the WTOffline launcher by Sh3ll_in_Sh3ll first: [download it from the WT-Offline releases](https://git.wto-project.net/Sh3ll_in_Sh3ll/WT-Offline/releases).

Unzip the release. Copy both folders, `custom-tank-assault` and `custom-tank-attack`, into `%APPDATA%\WTOffline Launcher\mods\`. Enable both mods in the launcher, then choose **Attack (Custom)** in the PvE section.

## Config

`config.jsonc`:

- `extraAllyBots` (0-24): allied AI tanks on top of the stock 7.
- `ammoRegen`: refill ammo every 10 s.

## Notes

- This release is experimental and has not been tested in a full match yet.
- The mission file is written from scratch. It uses the stock enemy presets and the Custom Tank Assault logic only by file path, so this mod ships no game data.

## Built with

- **[WT-Offline](https://git.wto-project.net/Sh3ll_in_Sh3ll/WT-Offline)** by **Sh3ll_in_Sh3ll** (WTOffline launcher 0.1.7; earlier home: [N0VAN0M4LY/WT-Offline](https://github.com/N0VAN0M4LY/WT-Offline)). Thanks for making offline War Thunder and its mod support possible. Download the launcher here: [WT-Offline releases](https://git.wto-project.net/Sh3ll_in_Sh3ll/WT-Offline/releases). It runs War Thunder against a local server with AI bots, and its mod system (pack overlays, BLK text patches, GUI patches, server scripts) is what makes these modes possible at all. The modes also rely on its custom ground AI.
- **War Thunder CDK** (Gaijin's official modding kit from Steam: daEditorX, the mission editor and the asset viewer). Hessen Hook's terrain, land classes, roads, hedges and navigation mesh were generated and exported with it. The trees and houses come from the stock Fulda land classes.
- **[DagorEngine source](https://github.com/GaijinEntertainment/DagorEngine)** (Gaijin, open source). This was a reference for the BLK format, the level plugin settings (`genLayers`, `navMesh`) and the heightmap format.
- **Stock War Thunder data**, referenced by path only:
  - the PvE wave logic `pve_logic_template.blk`
  - the `kursk_survival_*` enemy presets
  - the Fulda level settings

  Nothing from the game is copied into this repo.
- **Own scripts** in Node.js/TypeScript, plus a little Python for the map preview:
  - a heightmap and mask generator (Perlin hills, plateau, creek, mountain ring, villages)
  - a mission generator (spawns, routes, triggers)
  - the wave-logic patch generator

  These scripts are not part of this repo.
- **[Claude Code](https://claude.com/claude-code)** (Anthropic) wrote the scripts, missions and patches together with the author.