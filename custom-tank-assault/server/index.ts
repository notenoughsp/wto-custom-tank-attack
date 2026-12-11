/**
 * yo: registers "Assault (Custom)" as its own game-mode button.
 *
 * The mod API has no hook for new game modes, so setup() (which runs before the server builds
 * its GameModes) appends a clone of the stock tank Assault to the server's own catalogue array.
 * The client keys menu buttons by name, so the clone gets its own name and economicName; a narrow
 * Set.has shim lets the server's PvE checks treat it like the stock "tank_assault_pve".
 * EXPERIMENTAL: leans on server internals (game-modes/catalogue/catalogue.ts), may break on updates.
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const BASE_MODE = 'tank_assault_pve';
// our extra buttons: id, name (= economicName), label key, mission pattern (+ _noregen variant)
const MODES = [
  { id: 4201, name: 'tank_assault_pve_custom', locName: 'chapters/air_ground_PvE_custom', missions: 'battle_for_survival_8_players_pve_custom' },
] as const;
const MODE_NAMES = new Set<unknown>(MODES.map((m) => m.name));
const MODE_NAMES_LIST: string[] = MODES.map((m) => m.name);
const CATALOGUE_REL = join('game-modes', 'catalogue', 'catalogue.ts');

// yo: config.jsonc next to mod.jsonc; missing file or bad JSON means defaults
const CONFIG = join(dirname(fileURLToPath(import.meta.url)), '..', 'config.jsonc');
function readConfig(): { ammoRegen?: boolean; extraAllyBots?: number } {
  try {
    return JSON.parse(readFileSync(CONFIG, 'utf8').replace(/^\s*\/\/.*$/gm, '')) as { ammoRegen?: boolean; extraAllyBots?: number };
  } catch {
    return {};
  }
}

// launcher: <resources>/runtime/apps/server/src, CLI: the folder of apps/server/src/cli.ts
function serverSrcCandidates(): string[] {
  const out: string[] = [];
  const resources = (process as { resourcesPath?: string }).resourcesPath;
  if (resources) out.push(join(resources, 'runtime', 'apps', 'server', 'src'));
  if (process.argv[1]) out.push(dirname(process.argv[1]));
  return out;
}

export default {
  async setup(ctx: {
    readonly logger: { info(msg: string): void };
    readonly hooks: {
      onDatasetsLoaded(fn: (datasets: {
        readonly battleEconomy: Record<string, unknown>;
        readonly battleSpawnRules: Record<string, unknown>;
      }) => void): void;
      onCataloguesReady(fn: (catalogues: { readonly tuning: unknown }) => void): void;
      readonly battle: { onBeforeMatchmake(fn: (info: { readonly eventName: string }) => void): void };
    };
  }) {
    const src = serverSrcCandidates().find((dir) => existsSync(join(dir, CATALOGUE_REL)));
    if (!src) {
      ctx.logger.info('custom tank assault: server catalogue not found, mode not added');
      return;
    }
    const { GAME_MODE_CATALOGUE } = (await import(pathToFileURL(join(src, CATALOGUE_REL)).href)) as {
      GAME_MODE_CATALOGUE: Record<string, unknown>[];
    };
    if (GAME_MODE_CATALOGUE.some((mode) => mode.gameModeId === MODES[0].id)) return;
    const ammoRegen = readConfig().ammoRegen !== false;
    ctx.logger.info(`custom tank assault: ammo regen ${ammoRegen ? 'on' : 'off'} (config.jsonc)`);
    const base = GAME_MODE_CATALOGUE.find((mode) => mode.name === BASE_MODE && !mode.tag);
    if (!base) {
      ctx.logger.info(`custom tank assault: stock ${BASE_MODE} missing, mode not added`);
      return;
    }
    // the client keys menu buttons by name (dupes get skipped), so ours needs its own name;
    // the server's private PvE mode sets only know the stock name, so membership of the stock
    // name now counts for ours too (narrow Set.has shim, only for our mode names)
    const stockHas = Set.prototype.has;
    if (!(stockHas as { wtoCustomAssault?: boolean }).wtoCustomAssault) {
      const patched = function (this: Set<unknown>, value: unknown): boolean {
        return stockHas.call(this, value) || (stockHas.call(MODE_NAMES, value) && stockHas.call(this, BASE_MODE));
      };
      (patched as { wtoCustomAssault?: boolean }).wtoCustomAssault = true;
      Set.prototype.has = patched;
    }
    for (const mode of MODES) {
      GAME_MODE_CATALOGUE.push({
        ...base,
        gameModeId: mode.id,
        name: mode.name,
        economicName: mode.name,
        // own missions (client/packs/mis.vromfs.bin), with or without the ammo regen trigger
        missions: { ...(base.missions as Record<string, unknown>), include: new RegExp(`${mode.missions}${ammoRegen ? '' : '_noregen'}$`, 'i') },
        locName: mode.locName,
        // planes and helis may spawn too where the missions have air spawns; tank stays required
        allowedClasses: ['tank', 'aircraft', 'helicopter'],
      });
      ctx.logger.info(`custom tank assault: mode ${mode.id} (${mode.name}) added next to ${BASE_MODE}`);
    }

    // extra allied bots, only in our modes: the matchmaker reads tuning.battle per enqueue, so
    // bump the PvE caps right before our queue and put the stock values back for everything else
    const extraBots = Math.max(0, Math.min(24, Math.trunc(Number(readConfig().extraAllyBots ?? 1)) || 0));
    let battle: Record<string, number> | undefined;
    let stock: { bots: number; players: number } | undefined;
    ctx.hooks.onCataloguesReady((catalogues) => {
      // the client-facing mode definitions are built by now and keep tank+plane+heli for the player;
      // narrowing the declarations afterwards keeps the matchmaker's ally bot pool tanks-only
      for (const mode of GAME_MODE_CATALOGUE) if (MODE_NAMES_LIST.includes(mode.name as string)) mode.allowedClasses = ['tank'];
      battle = (catalogues.tuning as { battle?: Record<string, number> }).battle;
      if (battle) stock = { bots: battle.pveAssaultMaxBots!, players: battle.pveAssaultMaxPlayers! };
    });
    ctx.hooks.battle.onBeforeMatchmake(({ eventName }) => {
      if (!battle || !stock) return;
      const ours = stockHas.call(MODE_NAMES, eventName);
      try {
        battle.pveAssaultMaxBots = stock.bots + (ours ? extraBots : 0);
        battle.pveAssaultMaxPlayers = stock.players + (ours ? extraBots : 0);
      } catch {
        ctx.logger.info('custom tank assault: battle tuning is read-only, extra bots skipped');
      }
    });
    ctx.logger.info(`custom tank assault: +${extraBots} allied bot(s) in our modes (config.jsonc)`);

    // tables keyed by economicName (skill bonus, random spawn units) get the stock Assault rows
    ctx.hooks.onDatasetsLoaded((datasets) => {
      const alias = (table: Record<string, unknown> | undefined) => {
        for (const mode of MODES) if (table && table[BASE_MODE] !== undefined && table[mode.name] === undefined) table[mode.name] = table[BASE_MODE];
      };
      alias(datasets.battleEconomy.skillBonus as Record<string, unknown> | undefined);
      alias(datasets.battleSpawnRules.randomSpawnUnits as Record<string, unknown> | undefined);
    });
  },
};
