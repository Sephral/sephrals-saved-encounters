/**
 * Encounter difficulty and XP budget on Foundry: the party, the XP of each actor, the badge on the lists and the
 * window with the whole calculation. The arithmetic is in difficulty-math.mjs. Only D&D 5e and Pathfinder 2e count; in
 * every other system nothing shows.
 */

import {MODULE_ID, TEMPLATES, addSettingsGear, esc, isShown, setting, t} from "./config.mjs";
import {DND2024_BUDGET, assess, countRange, crXp, formatXp} from "./difficulty-math.mjs";
import {savedCounts} from "./encounter-data.mjs";
import {encounterOf, findEncounter} from "./store.mjs";
import {tipUsed} from "./tips.mjs";
import {countFeature} from "./usage.mjs";

const {ApplicationV2, HandlebarsApplicationMixin} = foundry.applications.api;

/** The systems the rules are known for. */
export const SYSTEMS = ["dnd5e", "pf2e"];

/* -------------------------------------------- */
/*  Switches                                    */
/* -------------------------------------------- */

/**
 * Does the game system have encounter rules this module knows?
 * @returns {boolean}
 */
export function difficultySupported() {
  return SYSTEMS.includes(game.system?.id);
}

/**
 * Does this user see difficulty: a GM who has not switched it off, in a system with known rules.
 * @returns {boolean}
 */
export function difficultyEnabled() {
  if ( !game.user?.isGM || !difficultySupported() ) return false;
  try {
    return !!setting("showDifficulty");
  } catch {
    return false;
  }
}

/**
 * The rule set for this world: Pathfinder 2e, or D&D 2024 or 2014 by the setting, the world's rules by default.
 * @returns {"dnd2024"|"dnd2014"|"pf2e"|null}
 */
export function rulesetOf() {
  if ( game.system?.id === "pf2e" ) return "pf2e";
  if ( game.system?.id !== "dnd5e" ) return null;
  const chosen = setting("difficultyRules");
  if ( chosen === "2024" ) return "dnd2024";
  if ( chosen === "2014" ) return "dnd2014";
  let version = "modern";
  try {
    version = game.settings.get("dnd5e", "rulesVersion");
  } catch {
    // An older dnd5e has no such setting: the 2014 rules were the only ones
    version = "legacy";
  }
  return version === "legacy" ? "dnd2014" : "dnd2024";
}

/**
 * The tables the system ships, in the form difficulty-math.mjs takes.
 * @returns {{dnd2024?: number[][]}}
 */
function systemTables() {
  const table = globalThis.CONFIG?.DND5E?.ENCOUNTER_DIFFICULTY;
  // The system's table starts with a row for level 0
  if ( Array.isArray(table) && (table.length >= 21) && table.slice(1, 21).every(row => Array.isArray(row)) ) {
    return {dnd2024: table.slice(1, 21)};
  }
  return {dnd2024: DND2024_BUDGET};
}

/* -------------------------------------------- */
/*  The party                                   */
/* -------------------------------------------- */

/**
 * The player characters: owned by a user who is not a GM.
 * @returns {Actor[]}
 */
function playerCharacters() {
  return game.actors.filter(actor => (actor.type === "character") && actor.hasPlayerOwner);
}

/**
 * The level of a character.
 * @param {Actor} actor
 * @returns {number}
 */
function levelOfCharacter(actor) {
  const level = (game.system.id === "pf2e") ? (actor.level ?? actor.system?.details?.level?.value)
    : actor.system?.details?.level;
  return Number(level) || 0;
}

/**
 * The party the difficulty is measured against: the party actor's characters (D&D: the primary party), else the player
 * characters. The GM can set level and size in the settings, they win over what is found.
 * @returns {{level: number, size: number, source: string, name: string, autoLevel: number, autoSize: number,
 *   levelSet: boolean, sizeSet: boolean}}
 */
export function partyOf() {
  let members = [];
  let source = "none";
  let name = "";
  const party = game.actors?.party ?? null;
  if ( party ) {
    members = (game.system.id === "pf2e") ? [...(party.members ?? [])].filter(a => a.type === "character")
      : [...(party.system?.playerCharacters ?? [])];
    if ( members.length ) {
      source = "party";
      name = party.name;
    }
  }
  if ( !members.length ) {
    members = playerCharacters();
    if ( members.length ) source = "players";
  }
  const levels = members.map(levelOfCharacter).filter(level => level > 0);
  const autoLevel = levels.length ? Math.round(levels.reduce((sum, level) => sum + level, 0) / levels.length) : 0;
  const autoSize = members.length;
  const levelSet = Number(setting("partyLevel")) || 0;
  const sizeSet = Number(setting("partySize")) || 0;
  if ( (levelSet || sizeSet) && !members.length ) source = "set";
  return {level: levelSet || autoLevel, size: sizeSet || autoSize, source, name, autoLevel, autoSize,
    levelSet: levelSet > 0, sizeSet: sizeSet > 0};
}

/* -------------------------------------------- */
/*  The actors                                  */
/* -------------------------------------------- */

/** What was read from an actor, by UUID, until an actor changes. */
const infoCache = new Map();

/** Forget what was read from the actors. */
export function clearInfoCache() {
  infoCache.clear();
}

/**
 * What the difficulty needs from an actor.
 * @param {Actor} actor
 * @returns {object|null}   null when this actor type does not take part in an encounter
 */
function readActor(actor) {
  if ( game.system.id === "pf2e" ) {
    if ( actor.type === "npc" ) return {kind: "creature", level: Number(actor.system?.details?.level?.value)};
    if ( actor.type === "hazard" ) {
      return {kind: "hazard", complex: !!actor.system?.details?.isComplex,
        level: Number(actor.system?.details?.level?.value)};
    }
    return {skip: true};
  }
  if ( actor.type !== "npc" ) return {skip: true};
  const cr = actor.system?.details?.cr;
  const given = Number(actor.system?.details?.xp?.value);
  const xp = ((cr !== null) && (cr !== undefined)) ? (Number.isFinite(given) && (given > 0) ? given : crXp(cr)) : null;
  return {kind: "creature", cr: (cr === undefined) ? null : cr, xp};
}

/**
 * What the difficulty needs from the actor behind a group. The world actor first, then the compendium actor.
 * @param {object} group
 * @returns {Promise<object|null>}   null when no actor is found
 */
export async function groupInfo(group) {
  const uuids = [group.actorUuid, group.sourceUuid].filter(Boolean);
  const cacheKey = uuids.join("|");
  if ( cacheKey && infoCache.has(cacheKey) ) return infoCache.get(cacheKey);
  let info = null;
  for ( const uuid of uuids ) {
    const actor = await fromUuid(uuid).catch(() => null);
    if ( actor instanceof Actor ) {
      info = readActor(actor);
      break;
    }
  }
  if ( cacheKey ) infoCache.set(cacheKey, info);
  return info;
}

/* -------------------------------------------- */
/*  The assessment                              */
/* -------------------------------------------- */

/**
 * The difficulty of an encounter.
 * @param {object} encounter                    Normalized encounter data
 * @param {object} [options]
 * @param {Record<string, number>|null} [options.counts]   Fixed counts per group (a placement), else the saved counts
 *   and the range of the count formulas
 * @param {string} [options.ruleset]            Defaults to the rules of the world
 * @param {object} [options.party]              Defaults to partyOf()
 * @param {(group: object) => Promise<object|null>} [options.infoOf]   What to know of a group's actor
 * @returns {Promise<object|null>}              null where the system has no known rules
 */
export async function assessEncounter(encounter, {counts = null, ruleset = rulesetOf(), party = partyOf(),
  infoOf = groupInfo} = {}) {
  if ( !ruleset || !encounter?.groups?.length ) return null;
  const saved = savedCounts(encounter);
  const groups = [];
  for ( const group of encounter.groups ) {
    const info = await infoOf(group);
    if ( info?.skip ) continue;
    const number = counts ? Number(counts[group.key] ?? saved[group.key]) || 0 : null;
    const count = counts ? {min: number, avg: number, max: number, ranged: false} : countRange(group, saved[group.key]);
    groups.push({key: group.key, name: group.name, ...(info ?? {}), unknown: !info, count});
  }
  if ( !groups.length ) return null;
  const result = assess({ruleset, party, groups, tables: systemTables()});
  result.partyInfo = party;
  return result;
}

/**
 * The XP of one scenario as the text of a badge part.
 * @param {{level: {key: string}|null, total: number}} scenario
 * @returns {string}
 */
function scenarioText(scenario) {
  // The XP the level was judged by: for the 2014 rules the adjusted XP, so the badge matches the thresholds
  const xp = formatXp(scenario.adjusted ?? scenario.total, game.i18n.lang);
  if ( !scenario.level ) return t("SSE.Difficulty.xpOnly", {xp});
  return t("SSE.Difficulty.badge", {level: t(`SSE.Difficulty.Level.${scenario.level.key}`), xp});
}

/**
 * The badge of an assessment: its text, its color tier and a tooltip.
 * @param {object|null} result
 * @param {object} [options]
 * @param {boolean} [options.click=true]   Tell that a click opens the calculation
 * @returns {{text: string, tier: number, key: string, tooltip: string, range: string}|null}
 */
export function badgeOf(result, {click = true} = {}) {
  if ( !result ) return null;
  const lines = [];
  const {low, avg, high} = result.scenarios;
  if ( result.hasRange ) {
    lines.push(`${esc(t("SSE.Difficulty.lowEnd"))}: ${esc(scenarioText(low))}`);
    lines.push(`${esc(t("SSE.Difficulty.average"))}: ${esc(scenarioText(avg))}`);
    lines.push(`${esc(t("SSE.Difficulty.highEnd"))}: ${esc(scenarioText(high))}`);
  }
  else lines.push(esc(scenarioText(avg)));
  const warning = result.warnings.find(w => w.code === "tooStrong");
  if ( warning ) lines.push(esc(t("SSE.Difficulty.warn.tooStrong", warning)));
  if ( click ) lines.push(esc(t("SSE.Difficulty.clickHint")));
  const range = result.hasRange ? t("SSE.Difficulty.rangeText", {low: scenarioText(low), high: scenarioText(high)}) : "";
  return {text: scenarioText(avg), tier: avg.level?.tier ?? 0, key: avg.level?.key ?? "none",
    tooltip: lines.join("<br>"), range};
}

/**
 * Show a badge on a button.
 * @param {HTMLElement|null} element
 * @param {object|null} badge
 */
export function applyBadge(element, badge) {
  if ( !element ) return;
  element.hidden = !badge;
  if ( !badge ) return;
  element.className = element.className.replace(/\bsse-tier-\d\b/g, "").trim() + ` sse-tier-${badge.tier}`;
  const label = element.querySelector(".sse-diff-text");
  if ( label ) label.textContent = badge.text;
  element.dataset.tooltip = badge.tooltip;
}

/**
 * The badge for a group of tokens about to be placed, with the counts that were rolled.
 * @param {object} encounter
 * @param {Record<string, number>} counts
 * @returns {Promise<{text: string, tier: number}|null>}
 */
export async function placementBadge(encounter, counts) {
  if ( !difficultyEnabled() ) return null;
  try {
    const result = await assessEncounter(encounter, {counts});
    const badge = badgeOf(result, {click: false});
    return badge ? {text: badge.text, tier: badge.tier} : null;
  } catch(err) {
    console.warn(`${MODULE_ID} | The difficulty could not be worked out`, err);
    return null;
  }
}

/**
 * The difficulty of an encounter for the API: the whole assessment.
 * @param {JournalEntry|string|object} ref   An encounter journal entry, its UUID or encounter data
 * @param {object} [options]                 As assessEncounter
 * @returns {Promise<object|null>}
 */
export async function difficultyOf(ref, options = {}) {
  const encounter = (ref && (typeof ref === "object") && Array.isArray(ref.groups)) ? ref
    : encounterOf(await findEncounter(ref));
  return encounter ? assessEncounter(encounter, options) : null;
}

/* -------------------------------------------- */
/*  The window                                  */
/* -------------------------------------------- */

/** The window with the whole calculation of one encounter. */
export class DifficultyApp extends HandlebarsApplicationMixin(ApplicationV2) {
  /**
   * @param {object} options
   * @param {() => Promise<object|null>|object|null} options.source   The encounter data, read on every draw (the editor
   *   passes its live state)
   * @param {string} [options.name]       The name of the encounter
   * @param {() => Promise<object|null>} [options.assessor]   Replaces the real assessment (sample windows)
   * @param {boolean} [options.sample]    Shows only: no setting is written
   */
  constructor({source, name = "", assessor = null, sample = false, ...options} = {}) {
    super({id: "sse-difficulty", ...options});
    this.source = source;
    this.encounterName = name;
    this.assessor = assessor;
    this.sample = sample;
  }

  /** @override */
  static DEFAULT_OPTIONS = {
    classes: ["sse-app", "sse-difficulty"],
    tag: "section",
    window: {icon: "fa-solid fa-scale-balanced", resizable: true},
    position: {width: 560, height: "auto"}
  };

  /** @override */
  static PARTS = {main: {template: `${TEMPLATES}/difficulty.hbs`, scrollable: [".sse-diff-body"]}};

  /** @override */
  get title() {
    return this.encounterName ? t("SSE.Difficulty.titleNamed", {name: this.encounterName}) : t("SSE.Difficulty.title");
  }

  /** @override */
  async _prepareContext() {
    const encounter = await this.source();
    const result = this.assessor ? await this.assessor() : (encounter ? await assessEncounter(encounter) : null);
    const lang = game.i18n.lang;
    const xp = value => formatXp(value, lang);
    const levelName = level => level ? t(`SSE.Difficulty.Level.${level.key}`) : "?";
    if ( !result ) return {empty: true, theme: setting("theme"), text: {empty: t("SSE.Difficulty.empty")}};
    const party = result.partyInfo ?? {};
    const ruleset = result.ruleset;
    const scenarios = ["low", "avg", "high"].filter(which => result.hasRange || (which === "avg")).map(which => {
      const s = result.scenarios[which];
      return {which, label: t(`SSE.Difficulty.${which === "avg" ? "average" : which === "low" ? "lowEnd" : "highEnd"}`),
        count: formatXp(s.count, lang), xp: xp(s.total), multiplier: s.multiplier, showMultiplier: ruleset === "dnd2014", adjusted: xp(s.adjusted),
        level: levelName(s.level), tier: s.level?.tier ?? 0, mark: which === "avg"};
    });
    const rows = result.rows.map(row => {
      const c = row.count;
      const countText = (c.max > c.min) ? t("SSE.Difficulty.countRange", {min: c.min, max: c.max, avg: formatXp(c.avg, lang)})
        : String(c.avg);
      let each = "?";
      if ( row.xpEach !== null ) each = xp(row.xpEach);
      const detail = (result.ruleset === "pf2e")
        ? (Number.isFinite(row.level) ? t(row.kind === "hazard" ? (row.complex ? "SSE.Difficulty.hazardComplex"
          : "SSE.Difficulty.hazardSimple") : "SSE.Difficulty.level", {level: row.level}) : "")
        : ((row.cr !== null) && (row.cr !== undefined) ? t("SSE.Difficulty.cr", {cr: crText(row.cr)}) : "");
      return {name: row.name, detail, count: countText, perCreature: each, subtotal: row.xpEach === null ? "?" : xp(row.xpEach * c.avg),
        note: row.note ? t(`SSE.Difficulty.note.${row.note}`) : "", unknown: row.unknown};
    });
    const current = result.level?.key;
    const thresholds = result.thresholds.map(item => ({label: t(`SSE.Difficulty.Level.${item.key}`), value: xp(item.value),
      tier: item.tier, current: item.key === current}));
    const sources = {party: "SSE.Difficulty.sourceParty", players: "SSE.Difficulty.sourcePlayers", set: "SSE.Difficulty.sourceSet",
      none: "SSE.Difficulty.sourceNone"};
    const warnings = result.warnings.map(w => t(`SSE.Difficulty.warn.${w.code}`, {...w, party: w.party ?? party.level}));
    const ruleNames = {dnd2024: "SSE.Difficulty.rules2024", dnd2014: "SSE.Difficulty.rules2014", pf2e: "SSE.Difficulty.rulesPf2e"};
    const badge = badgeOf(result, {click: false});
    return {
      theme: setting("theme"),
      empty: false,
      sample: this.sample,
      badge,
      ruleName: t(ruleNames[ruleset]),
      partyText: t(sources[party.source ?? "none"], {name: party.name, level: party.level, size: party.size}),
      party: {level: party.levelSet ? party.level : "", size: party.sizeSet ? party.size : "",
        autoLevel: party.autoLevel, autoSize: party.autoSize},
      isDnd: ruleset !== "pf2e",
      ruleChoice: setting("difficultyRules"),
      rows, scenarios, thresholds, warnings,
      showRange: result.hasRange,
      multiplier: ruleset === "dnd2014",
      budgetHint: t(ruleset === "dnd2014" ? "SSE.Difficulty.how2014" : (ruleset === "pf2e" ? "SSE.Difficulty.howPf2e"
        : "SSE.Difficulty.how2024")),
      text: {
        rules: t("SSE.Difficulty.rules"), rulesAuto: t("SSE.Difficulty.rulesAuto"), rules2024: t("SSE.Difficulty.rules2024"),
        rules2014: t("SSE.Difficulty.rules2014"), party: t("SSE.Difficulty.party"), level: t("SSE.Difficulty.partyLevel"),
        size: t("SSE.Difficulty.partySize"), auto: t("SSE.Difficulty.auto"), creatures: t("SSE.Difficulty.creatures"),
        count: t("SSE.Difficulty.count"), xpEach: t("SSE.Difficulty.xpEach"), subtotal: t("SSE.Difficulty.subtotal"),
        outcomes: t("SSE.Difficulty.outcomes"), monsters: t("SSE.Difficulty.monsters"), totalXp: t("SSE.Difficulty.totalXp"),
        multiplier: t("SSE.Difficulty.multiplier"), adjusted: t("SSE.Difficulty.adjusted"),
        difficulty: t("SSE.Difficulty.difficulty"), thresholds: t("SSE.Difficulty.thresholds"),
        close: t("SSE.Difficulty.close")
      }
    };
  }

  /** @override */
  async _renderFrame(options) {
    const frame = await super._renderFrame(options);
    addSettingsGear(frame);
    return frame;
  }

  /** @override */
  _onRender(context, options) {
    super._onRender(context, options);
    this.element.dataset.sseTheme = setting("theme");
    if ( this.sample ) return;
    const numbers = {partyLevel: "level", partySize: "size"};
    for ( const [key, name] of Object.entries(numbers) ) {
      const input = this.element.querySelector(`input[name=${name}]`);
      input?.addEventListener("change", () => {
        const value = Math.min(Math.max(Math.floor(Number(input.value) || 0), 0), key === "partyLevel" ? 30 : 20);
        game.settings.set(MODULE_ID, key, value);
      });
    }
    this.element.querySelector("select[name=rules]")?.addEventListener("change", event => {
      game.settings.set(MODULE_ID, "difficultyRules", event.target.value);
    });
    this.element.querySelector("[data-action=close]")?.addEventListener("click", () => this.close());
  }
}

/**
 * A challenge rating as written: 1/8, 1/4, 1/2 or the number.
 * @param {number|string} cr
 * @returns {string}
 */
export function crText(cr) {
  const n = Number(cr);
  if ( n === 0.125 ) return "1/8";
  if ( n === 0.25 ) return "1/4";
  if ( n === 0.5 ) return "1/2";
  return String(cr);
}

/**
 * Open the window with the calculation of an encounter.
 * @param {JournalEntry|string|(() => object)} ref   The encounter journal entry, its UUID or a function giving encounter data
 * @param {object} [options]   Passed to the window
 * @returns {Promise<DifficultyApp|null>}
 */
export async function openDifficulty(ref, options = {}) {
  if ( !game.user.isGM || !difficultySupported() ) return null;
  let source = ref;
  let name = options.name ?? "";
  if ( typeof ref !== "function" ) {
    const entry = await findEncounter(ref);
    if ( !entry ) return null;
    name = entry.name;
    source = () => encounterOf(entry);
  }
  const existing = foundry.applications.instances.get("sse-difficulty");
  if ( existing ) await existing.close();
  const app = new DifficultyApp({source, name, ...options});
  if ( !options.sample ) {
    countFeature(MODULE_ID, "difficultyDetails");
    tipUsed(MODULE_ID, "difficultyDetails");
  }
  return app.render({force: true});
}

/**
 * Redraw what shows difficulty after a setting or an actor changed: the calculation window, the editors and the list.
 */
export function refreshDifficulty() {
  for ( const app of foundry.applications.instances.values() ) {
    if ( !isShown(app) ) continue;
    if ( (app.id === "sse-difficulty") && !app.sample ) app.render();
    else if ( app.id?.startsWith("sse-editor-") && !app.isSample ) app.render();
  }
}
