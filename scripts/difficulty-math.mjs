/**
 * Encounter difficulty and XP budget: the tables and the arithmetic, without Foundry, so the tests can check them.
 *
 * Three rule sets: the 2024 rules of D&D 5e (XP budget per character level: Low, Moderate, High), the 2014 rules
 * (thresholds Easy, Medium, Hard, Deadly and the group multiplier) and Pathfinder 2e (creature XP by level difference
 * and the budget by party size).
 */

/** The most tokens one group may have, as in encounter-data.mjs. */
const MAX_COUNT = 50;

/** The rule sets. */
export const RULESETS = ["dnd2024", "dnd2014", "pf2e"];

/**
 * The 2024 XP budget per character by level 1 to 20: Low, Moderate, High. D&D 5e ships the same table as
 * CONFIG.DND5E.ENCOUNTER_DIFFICULTY, the glue code passes that one when it is there.
 * @type {number[][]}
 */
export const DND2024_BUDGET = [
  [50, 75, 100], [100, 150, 200], [150, 225, 400], [250, 375, 500], [500, 750, 1100], [600, 1000, 1400],
  [750, 1300, 1700], [1000, 1700, 2100], [1300, 2000, 2600], [1600, 2300, 3100], [1900, 2900, 4100],
  [2200, 3700, 4700], [2600, 4200, 5400], [2900, 4900, 6200], [3300, 5400, 7800], [3800, 6100, 9800],
  [4500, 7200, 11700], [5000, 8700, 14200], [5500, 10700, 17200], [6400, 13200, 22000]
];

/**
 * The 2014 XP thresholds per character by level 1 to 20: Easy, Medium, Hard, Deadly.
 * @type {number[][]}
 */
export const DND2014_THRESHOLDS = [
  [25, 50, 75, 100], [50, 100, 150, 200], [75, 150, 225, 400], [125, 250, 375, 500], [250, 500, 750, 1100],
  [300, 600, 900, 1400], [350, 750, 1100, 1700], [450, 1000, 1400, 2100], [550, 1300, 1700, 2600],
  [600, 1600, 2100, 3100], [800, 1900, 2400, 4100], [1000, 2200, 3000, 4700], [1100, 2600, 3400, 5400],
  [1250, 2900, 3900, 6200], [1400, 3300, 4300, 7800], [1600, 3800, 5000, 9800], [2000, 4500, 5900, 11700],
  [2100, 5000, 6300, 14200], [2400, 5500, 7300, 17200], [2800, 6400, 8100, 22000]
];

/**
 * XP by challenge rating for the cases where the system gives none: 0, 1/8, 1/4, 1/2, then 1 to 30.
 * @type {Record<string, number>}
 */
const CR_XP = {0: 10, 0.125: 25, 0.25: 50, 0.5: 100};
[200, 450, 700, 1100, 1800, 2300, 2900, 3900, 5000, 5900, 7200, 8400, 10000, 11500, 13000, 15000, 18000, 20000, 22000,
  25000, 33000, 41000, 50000, 62000, 75000, 90000, 105000, 120000, 135000, 155000].forEach((xp, i) => CR_XP[i + 1] = xp);

/**
 * The XP of a challenge rating.
 * @param {number|null|undefined} cr
 * @returns {number|null}   null without a rating
 */
export function crXp(cr) {
  if ( (cr === null) || (cr === undefined) || (cr === "") ) return null;
  const n = Number(cr);
  if ( !Number.isFinite(n) || (n < 0) ) return null;
  if ( n in CR_XP ) return CR_XP[n];
  return n > 30 ? CR_XP[30] : null;
}

/** Pathfinder 2e: XP of a creature by its level minus the party level. */
export const PF2E_CREATURE_XP = {"-4": 10, "-3": 15, "-2": 20, "-1": 30, 0: 40, 1: 60, 2: 80, 3: 120, 4: 160};

/** Pathfinder 2e: XP of a simple hazard, one fifth of a creature of the same level. */
export const PF2E_SIMPLE_HAZARD_XP = {"-4": 2, "-3": 3, "-2": 4, "-1": 6, 0: 8, 1: 12, 2: 16, 3: 24, 4: 32};

/** Pathfinder 2e: the XP budget for a party of four, and the change for each character more or fewer. */
export const PF2E_BUDGET = [
  {key: "trivial", base: 40, perCharacter: 10},
  {key: "low", base: 60, perCharacter: 15},
  {key: "moderate", base: 80, perCharacter: 20},
  {key: "severe", base: 120, perCharacter: 30},
  {key: "extreme", base: 160, perCharacter: 40}
];

/** The color tier of every difficulty: 0 grey, 1 green, 2 yellow, 3 orange, 4 red, 5 beyond the table. */
export const TIERS = {trivial: 0, easy: 1, low: 1, medium: 2, moderate: 2, hard: 3, high: 3, severe: 3, deadly: 4,
  extreme: 4, over: 5};

/** The steps of the 2014 group multiplier. */
const MULTIPLIERS = [0.5, 1, 1.5, 2, 2.5, 3, 4, 5];

/* -------------------------------------------- */
/*  Count formulas                              */
/* -------------------------------------------- */

/**
 * The range of a number of dice: lowest, average and highest total, also with "keep highest/lowest" (kh, kl).
 * @param {number} n          Number of dice
 * @param {number} m          Sides
 * @param {string} [keep=""]  "kh", "kl", "dh", "dl", or ""
 * @param {number} [k]        How many to keep or drop
 * @returns {{min: number, avg: number, max: number}}
 */
function diceRange(n, m, keep = "", k = 1) {
  n = Math.min(Math.max(Math.floor(n), 0), 1000);
  m = Math.max(Math.floor(m), 0);
  let kept = n;
  let high = true;
  if ( keep ) {
    k = Math.min(Math.max(k, 0), n);
    if ( keep === "kh" ) kept = k;
    else if ( keep === "kl" ) {
      kept = k;
      high = false;
    }
    else if ( keep === "dh" ) {
      kept = n - k;
      high = false;
    }
    else if ( keep === "dl" ) kept = n - k;
  }
  const plain = {min: kept, avg: kept * (m + 1) / 2, max: kept * m};
  if ( !keep || (kept === n) || (m < 1) ) return plain;
  if ( Math.pow(m, n) > 60000 ) return plain;
  // Every outcome once: exact average of the kept dice
  let sum = 0;
  let total = 0;
  const dice = new Array(n).fill(1);
  for ( ;; ) {
    const sorted = [...dice].sort((a, b) => a - b);
    const pick = high ? sorted.slice(n - kept) : sorted.slice(0, kept);
    sum += pick.reduce((s, v) => s + v, 0);
    total++;
    let i = 0;
    while ( (i < n) && (dice[i] === m) ) dice[i++] = 1;
    if ( i === n ) break;
    dice[i]++;
  }
  return {min: kept, avg: sum / total, max: kept * m};
}

/**
 * The lowest, average and highest result of a dice formula such as 1d4+1, 2d6, (1d4+1)*2 or 4d6kh3.
 * @param {string} formula
 * @returns {{min: number, avg: number, max: number}|null}   null when it holds something this cannot read
 */
export function formulaRange(formula) {
  const text = String(formula ?? "").replace(/\s+/g, "").toLowerCase();
  if ( !text ) return null;
  let pos = 0;
  const add = (a, b) => ({min: a.min + b.min, avg: a.avg + b.avg, max: a.max + b.max});
  const sub = (a, b) => ({min: a.min - b.max, avg: a.avg - b.avg, max: a.max - b.min});
  const corners = (a, b, fn) => {
    const values = [fn(a.min, b.min), fn(a.min, b.max), fn(a.max, b.min), fn(a.max, b.max)];
    return {min: Math.min(...values), max: Math.max(...values)};
  };
  const mul = (a, b) => ({...corners(a, b, (x, y) => x * y), avg: a.avg * b.avg});
  const div = (a, b) => {
    if ( (b.min <= 0) && (b.max >= 0) ) throw new Error("division by zero");
    return {...corners(a, b, (x, y) => x / y), avg: a.avg / b.avg};
  };
  const number = () => {
    const match = /^\d+(\.\d+)?/.exec(text.slice(pos));
    if ( !match ) throw new Error("number");
    pos += match[0].length;
    const v = Number(match[0]);
    return {min: v, avg: v, max: v};
  };
  const factor = () => {
    if ( text[pos] === "-" ) {
      pos++;
      const v = factor();
      return {min: -v.max, avg: -v.avg, max: -v.min};
    }
    if ( text[pos] === "(" ) {
      pos++;
      const v = expression();
      if ( text[pos++] !== ")" ) throw new Error("bracket");
      return v;
    }
    const dice = /^(\d*)d(\d+)(?:(kh|kl|dh|dl|k)(\d*))?/.exec(text.slice(pos));
    if ( dice ) {
      pos += dice[0].length;
      const keep = dice[3] === "k" ? "kh" : (dice[3] ?? "");
      return diceRange(dice[1] === "" ? 1 : Number(dice[1]), Number(dice[2]), keep, dice[4] === "" ? 1 : Number(dice[4] ?? 1));
    }
    return number();
  };
  const term = () => {
    let v = factor();
    while ( (text[pos] === "*") || (text[pos] === "/") ) {
      const op = text[pos++];
      const r = factor();
      v = op === "*" ? mul(v, r) : div(v, r);
    }
    return v;
  };
  const expression = () => {
    let v = term();
    while ( (text[pos] === "+") || (text[pos] === "-") ) {
      const op = text[pos++];
      const r = term();
      v = op === "+" ? add(v, r) : sub(v, r);
    }
    return v;
  };
  try {
    const v = expression();
    if ( pos !== text.length ) return null;
    return [v.min, v.avg, v.max].every(Number.isFinite) ? v : null;
  } catch {
    return null;
  }
}

/**
 * The number of tokens of a group as a range: its count formula when it has one, else the saved count.
 * @param {{formula?: string, linked?: boolean}} group
 * @param {number} saved   The saved number of tokens
 * @returns {{min: number, avg: number, max: number, ranged: boolean}}
 */
export function countRange(group, saved) {
  const fixed = {min: saved, avg: saved, max: saved, ranged: false};
  if ( group?.linked || !group?.formula ) return fixed;
  const range = formulaRange(group.formula);
  if ( !range ) return fixed;
  const clamp = v => Math.min(Math.max(v, 0), MAX_COUNT);
  const min = clamp(Math.floor(range.min));
  const max = clamp(Math.floor(range.max));
  // The average of the clamped, floored results is a little under the plain average: floor takes half a token
  const avg = Math.min(Math.max(clamp(range.avg), min), max);
  return {min, avg, max, ranged: max > min};
}

/* -------------------------------------------- */
/*  Rules                                       */
/* -------------------------------------------- */

/**
 * The 2014 multiplier for the number of monsters, a step higher for a party below three characters and a step lower
 * for six or more.
 * @param {number} monsters
 * @param {number} partySize
 * @returns {number}
 */
export function multiplier2014(monsters, partySize) {
  const count = Math.round(monsters);
  let step = (count <= 1) ? 1 : (count === 2) ? 2 : (count <= 6) ? 3 : (count <= 10) ? 4 : (count <= 14) ? 5 : 6;
  if ( partySize < 3 ) step++;
  else if ( partySize >= 6 ) step--;
  return MULTIPLIERS[Math.min(Math.max(step, 0), MULTIPLIERS.length - 1)];
}

/**
 * The XP of a Pathfinder 2e creature or hazard against the party level.
 * @param {number} level        Creature level
 * @param {number} partyLevel
 * @param {boolean} [simpleHazard=false]
 * @returns {{xp: number, diff: number, tooWeak: boolean, tooStrong: boolean}}
 */
export function pf2eXp(level, partyLevel, simpleHazard = false) {
  const diff = Math.round(level) - Math.round(partyLevel);
  const table = simpleHazard ? PF2E_SIMPLE_HAZARD_XP : PF2E_CREATURE_XP;
  if ( diff < -4 ) return {xp: 0, diff, tooWeak: true, tooStrong: false};
  if ( diff > 4 ) return {xp: table[4], diff, tooWeak: false, tooStrong: true};
  return {xp: table[diff], diff, tooWeak: false, tooStrong: false};
}

/**
 * The Pathfinder 2e budgets for a party size.
 * @param {number} size
 * @returns {{key: string, value: number}[]}
 */
export function pf2eBudgets(size) {
  return PF2E_BUDGET.map(b => ({key: b.key, value: Math.max(b.base + (size - 4) * b.perCharacter, 0)}));
}

/**
 * The thresholds of a rule set for a party, lowest first.
 * @param {string} ruleset
 * @param {{level: number, size: number}} party
 * @param {{dnd2024?: number[][]}} [tables]   dnd2024: the budget by level, first entry level 1
 * @returns {{key: string, tier: number, value: number}[]}
 */
export function thresholdsFor(ruleset, party, tables = {}) {
  const size = Math.max(Math.floor(party.size), 0);
  const level = Math.min(Math.max(Math.round(party.level), 1), 20);
  let list;
  if ( ruleset === "pf2e" ) list = pf2eBudgets(size);
  else if ( ruleset === "dnd2014" ) {
    const row = DND2014_THRESHOLDS[level - 1];
    list = ["easy", "medium", "hard", "deadly"].map((key, i) => ({key, value: row[i] * size}));
  }
  else {
    const own = tables.dnd2024?.[level - 1];
    const row = (Array.isArray(own) && (own.length >= 3)) ? own : DND2024_BUDGET[level - 1];
    list = ["low", "moderate", "high"].map((key, i) => ({key, value: row[i] * size}));
  }
  return list.map(item => ({...item, tier: TIERS[item.key]}));
}

/**
 * The difficulty of an amount of XP.
 * @param {string} ruleset
 * @param {number} xp                 The XP to compare: for the 2014 rules the adjusted XP
 * @param {{key: string, tier: number, value: number}[]} thresholds
 * @returns {{key: string, tier: number}}
 */
export function levelOf(ruleset, xp, thresholds) {
  if ( ruleset === "dnd2014" ) {
    // 2014: the highest threshold reached
    for ( let i = thresholds.length - 1; i >= 0; i-- ) {
      if ( xp >= thresholds[i].value ) return {key: thresholds[i].key, tier: thresholds[i].tier};
    }
    return {key: "trivial", tier: TIERS.trivial};
  }
  // 2024 and Pathfinder 2e: the smallest budget the encounter fits in
  for ( const item of thresholds ) {
    if ( xp <= item.value ) return {key: item.key, tier: item.tier};
  }
  return {key: "over", tier: TIERS.over};
}

/* -------------------------------------------- */
/*  The assessment                              */
/* -------------------------------------------- */

/**
 * @typedef {object} DifficultyGroup
 * @property {string} key
 * @property {string} name
 * @property {"creature"|"hazard"} [kind]   Hazards exist in Pathfinder 2e
 * @property {boolean} [complex]            A complex hazard counts as a creature
 * @property {number|null} [xp]             D&D: XP of one creature
 * @property {number|null} [cr]             D&D: challenge rating, shown in the calculation
 * @property {number|null} [level]          Pathfinder 2e: creature or hazard level
 * @property {boolean} [unknown]            The actor could not be found
 * @property {{min: number, avg: number, max: number, ranged?: boolean}} count
 */

/**
 * Work out the difficulty of an encounter at the lowest, the average and the highest count its formulas can roll.
 * @param {object} input
 * @param {string} input.ruleset
 * @param {{level: number, size: number}} input.party   Level 0 or size 0: no party, only XP is counted
 * @param {DifficultyGroup[]} input.groups
 * @param {{dnd2024?: number[][]}} [input.tables]
 * @returns {object}
 */
export function assess({ruleset, party, groups, tables = {}}) {
  const level = Number(party?.level) || 0;
  const size = Number(party?.size) || 0;
  const havePartyData = (level > 0) && (size > 0);
  const warnings = [];
  const rows = [];
  for ( const group of groups ) {
    const kind = group.kind ?? "creature";
    let xpEach = null;
    let note = null;
    if ( group.unknown ) {
      warnings.push({code: "unknown", name: group.name});
    }
    else if ( ruleset === "pf2e" ) {
      if ( Number.isFinite(group.level) ) {
        if ( level > 0 ) {
          const result = pf2eXp(group.level, level, (kind === "hazard") && !group.complex);
          xpEach = result.xp;
          if ( result.tooWeak ) note = "tooWeak";
          if ( result.tooStrong ) {
            note = "tooStrong";
            warnings.push({code: "tooStrong", name: group.name, level: group.level, party: level});
          }
        }
      }
      else warnings.push({code: "noLevel", name: group.name});
    }
    else if ( Number.isFinite(group.xp) ) xpEach = group.xp;
    else warnings.push({code: "noCr", name: group.name});
    rows.push({key: group.key, name: group.name, kind, complex: !!group.complex, cr: group.cr ?? null,
      level: group.level ?? null, xpEach, note, unknown: !!group.unknown, count: group.count});
  }
  if ( !havePartyData ) warnings.push({code: "noParty"});

  const thresholds = havePartyData ? thresholdsFor(ruleset, {level, size}, tables) : [];
  const scenario = which => {
    const monsters = rows.reduce((sum, row) => sum + ((row.xpEach === null) ? 0 : row.count[which]), 0);
    const total = rows.reduce((sum, row) => sum + (row.xpEach ?? 0) * row.count[which], 0);
    const multiplier = (ruleset === "dnd2014") ? (monsters > 0 ? multiplier2014(monsters, size || 4) : 1) : 1;
    const adjusted = total * multiplier;
    let result = null;
    if ( havePartyData && ((ruleset !== "pf2e") || !rows.some(row => row.note === "tooStrong")) ) {
      result = levelOf(ruleset, adjusted, thresholds);
    }
    else if ( havePartyData ) result = {key: "over", tier: TIERS.over};
    return {count: monsters, total, multiplier, adjusted, level: result};
  };
  const scenarios = {low: scenario("min"), avg: scenario("avg"), high: scenario("max")};
  const hasRange = rows.some(row => row.count.max > row.count.min);
  return {ruleset, party: {level, size}, havePartyData, rows, thresholds, scenarios, hasRange, warnings,
    level: scenarios.avg.level, xp: scenarios.avg.total};
}

/**
 * XP as a short text: 450, 1,250.
 * @param {number} xp
 * @param {string} [locale]
 * @returns {string}
 */
export function formatXp(xp, locale = "en") {
  const value = Math.round(xp * 10) / 10;
  try {
    return new Intl.NumberFormat(locale, {maximumFractionDigits: 1}).format(value);
  } catch {
    return String(value);
  }
}
