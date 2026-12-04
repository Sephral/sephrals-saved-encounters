import assert from "node:assert/strict";
import test from "node:test";

import {DND2014_THRESHOLDS, DND2024_BUDGET, PF2E_CREATURE_XP, assess, countRange, crXp, formulaRange, levelOf,
  multiplier2014, pf2eBudgets, pf2eXp, thresholdsFor} from "../scripts/difficulty-math.mjs";

const group = (key, name, xp, min, avg = min, max = min, extra = {}) => ({key, name, xp, count: {min, avg, max}, ...extra});

test("tables have 20 levels and rise", () => {
  assert.equal(DND2024_BUDGET.length, 20);
  assert.equal(DND2014_THRESHOLDS.length, 20);
  for ( let i = 1; i < 20; i++ ) {
    assert.ok(DND2024_BUDGET[i][0] > DND2024_BUDGET[i - 1][0]);
    assert.ok(DND2014_THRESHOLDS[i][3] > DND2014_THRESHOLDS[i - 1][3]);
  }
  // 2024 Low is 2014 Medium from level 5 on, 2024 High is 2014 Deadly
  for ( let i = 4; i < 20; i++ ) {
    assert.equal(DND2024_BUDGET[i][0], DND2014_THRESHOLDS[i][1]);
    assert.equal(DND2024_BUDGET[i][2], DND2014_THRESHOLDS[i][3]);
  }
});

test("challenge rating XP", () => {
  assert.equal(crXp(0), 10);
  assert.equal(crXp(0.125), 25);
  assert.equal(crXp(0.25), 50);
  assert.equal(crXp(0.5), 100);
  assert.equal(crXp(1), 200);
  assert.equal(crXp(5), 1800);
  assert.equal(crXp(20), 25000);
  assert.equal(crXp(30), 155000);
  assert.equal(crXp(null), null);
  assert.equal(crXp(0.3), null);
});

test("2024: budget of four level 5 characters", () => {
  const party = {level: 5, size: 4};
  assert.deepEqual(thresholdsFor("dnd2024", party).map(t => t.value), [2000, 3000, 4400]);
  // three bugbears CR 3 = 3 x 700 = 2100: over Low, within Moderate
  const result = assess({ruleset: "dnd2024", party, groups: [group("a", "Bugbear", 700, 3)]});
  assert.equal(result.xp, 2100);
  assert.equal(result.level.key, "moderate");
  assert.equal(assess({ruleset: "dnd2024", party, groups: [group("a", "Ogre", 450, 4)]}).level.key, "low");
  assert.equal(assess({ruleset: "dnd2024", party, groups: [group("a", "Ogre", 450, 9)]}).level.key, "high");
  assert.equal(assess({ruleset: "dnd2024", party, groups: [group("a", "Ogre", 450, 10)]}).level.key, "over");
});

test("2024: the table of the system is used when given", () => {
  const own = DND2024_BUDGET.map(row => row.map(v => v * 2));
  const values = thresholdsFor("dnd2024", {level: 1, size: 2}, {dnd2024: own}).map(t => t.value);
  assert.deepEqual(values, [200, 300, 400]);
  assert.deepEqual(thresholdsFor("dnd2024", {level: 1, size: 2}, {dnd2024: [[1]]}).map(t => t.value), [100, 150, 200]);
});

test("2014: multiplier steps and party size", () => {
  assert.equal(multiplier2014(1, 4), 1);
  assert.equal(multiplier2014(2, 4), 1.5);
  assert.equal(multiplier2014(3, 4), 2);
  assert.equal(multiplier2014(6, 4), 2);
  assert.equal(multiplier2014(7, 4), 2.5);
  assert.equal(multiplier2014(10, 4), 2.5);
  assert.equal(multiplier2014(11, 4), 3);
  assert.equal(multiplier2014(14, 4), 3);
  assert.equal(multiplier2014(15, 4), 4);
  assert.equal(multiplier2014(1, 2), 1.5);
  assert.equal(multiplier2014(15, 2), 5);
  assert.equal(multiplier2014(1, 6), 0.5);
  assert.equal(multiplier2014(4, 6), 1.5);
  assert.equal(multiplier2014(0, 4), 1);
});

test("2014: four goblins against four level 3 characters", () => {
  const party = {level: 3, size: 4};
  assert.deepEqual(thresholdsFor("dnd2014", party).map(t => t.value), [300, 600, 900, 1600]);
  const result = assess({ruleset: "dnd2014", party, groups: [group("a", "Goblin", 50, 4)]});
  assert.equal(result.scenarios.avg.total, 200);
  assert.equal(result.scenarios.avg.multiplier, 2);
  assert.equal(result.scenarios.avg.adjusted, 400);
  assert.equal(result.level.key, "easy");
  // 12 goblins: 600 x 3 = 1800, past Deadly
  assert.equal(assess({ruleset: "dnd2014", party, groups: [group("a", "Goblin", 50, 12)]}).level.key, "deadly");
  // 1 goblin: 50, under Easy
  assert.equal(assess({ruleset: "dnd2014", party, groups: [group("a", "Goblin", 50, 1)]}).level.key, "trivial");
  // exactly the threshold counts
  assert.equal(levelOf("dnd2014", 600, thresholdsFor("dnd2014", party)).key, "medium");
});

test("PF2e: XP by level difference", () => {
  assert.deepEqual([-4, -3, -2, -1, 0, 1, 2, 3, 4].map(d => PF2E_CREATURE_XP[d]), [10, 15, 20, 30, 40, 60, 80, 120, 160]);
  assert.equal(pf2eXp(1, 1).xp, 40);
  assert.equal(pf2eXp(0, 1).xp, 30);
  assert.equal(pf2eXp(-3, 1).xp, 10);
  assert.equal(pf2eXp(5, 1).xp, 160);
  assert.equal(pf2eXp(4, 1).xp, 120);
  assert.equal(pf2eXp(-4, 1).tooWeak, true);
  assert.equal(pf2eXp(-4, 1).xp, 0);
  assert.equal(pf2eXp(6, 1).tooStrong, true);
  assert.equal(pf2eXp(1, 1, true).xp, 8);
  assert.equal(pf2eXp(3, 1, true).xp, 16);
});

test("PF2e: budgets for 3, 4 and 5 characters", () => {
  const values = size => pf2eBudgets(size).map(b => b.value);
  assert.deepEqual(values(4), [40, 60, 80, 120, 160]);
  assert.deepEqual(values(3), [30, 45, 60, 90, 120]);
  assert.deepEqual(values(5), [50, 75, 100, 150, 200]);
  assert.deepEqual(values(1), [10, 15, 20, 30, 40]);
});

test("PF2e: difficulty by budget", () => {
  const level = (size, groups) => assess({ruleset: "pf2e", party: {level: 3, size}, groups}).level.key;
  const mk = (lvl, count, extra = {}) => ({key: "a", name: "Foe", level: lvl, count: {min: count, avg: count, max: count}, ...extra});
  // one level 3 creature: 40 XP, trivial for 4
  assert.equal(level(4, [mk(3, 1)]), "trivial");
  // two: 80 XP, moderate for 4, severe for 3? 3 characters: moderate 60, severe 90 -> severe
  assert.equal(level(4, [mk(3, 2)]), "moderate");
  assert.equal(level(3, [mk(3, 2)]), "severe");
  assert.equal(level(5, [mk(3, 2)]), "moderate");
  assert.equal(level(6, [mk(3, 2)]), "low");
  // level 4 creature: 60 -> low for 4
  assert.equal(level(4, [mk(4, 1)]), "low");
  // level 6: +3 -> 120 severe; level 7: +4 -> 160 extreme
  assert.equal(level(4, [mk(6, 1)]), "severe");
  assert.equal(level(4, [mk(7, 1)]), "extreme");
  assert.equal(level(4, [mk(7, 2)]), "over");
});

test("PF2e: hazards and warnings", () => {
  const party = {level: 3, size: 4};
  const hazard = {key: "h", name: "Trap", kind: "hazard", level: 3, count: {min: 1, avg: 1, max: 1}};
  assert.equal(assess({ruleset: "pf2e", party, groups: [hazard]}).xp, 8);
  assert.equal(assess({ruleset: "pf2e", party, groups: [{...hazard, complex: true}]}).xp, 40);
  const strong = assess({ruleset: "pf2e", party, groups: [{key: "d", name: "Dragon", level: 9, count: {min: 1, avg: 1, max: 1}}]});
  assert.ok(strong.warnings.some(w => w.code === "tooStrong"));
  assert.equal(strong.level.key, "over");
  const weak = assess({ruleset: "pf2e", party, groups: [{key: "d", name: "Rat", level: -2, count: {min: 1, avg: 1, max: 1}}]});
  assert.equal(weak.xp, 0);
  assert.equal(weak.rows[0].note, "tooWeak");
});

test("formula ranges", () => {
  assert.deepEqual(formulaRange("1d4+1"), {min: 2, avg: 3.5, max: 5});
  assert.deepEqual(formulaRange("2d6"), {min: 2, avg: 7, max: 12});
  assert.deepEqual(formulaRange("d6"), {min: 1, avg: 3.5, max: 6});
  assert.deepEqual(formulaRange("3"), {min: 3, avg: 3, max: 3});
  assert.deepEqual(formulaRange("(1d4+1)*2"), {min: 4, avg: 7, max: 10});
  assert.deepEqual(formulaRange("2d4-1"), {min: 1, avg: 4, max: 7});
  assert.deepEqual(formulaRange("1d6/2"), {min: 0.5, avg: 1.75, max: 3});
  const best = formulaRange("4d6kh3");
  assert.equal(best.min, 3);
  assert.equal(best.max, 18);
  assert.ok(Math.abs(best.avg - 12.2446) < 0.001);
  assert.equal(formulaRange("2d20kl1").avg, 7.175);
  assert.equal(formulaRange("1d6x"), null);
  assert.equal(formulaRange("1d6+"), null);
  assert.equal(formulaRange("(1d6"), null);
  assert.equal(formulaRange("1/0"), null);
  assert.equal(formulaRange(""), null);
});

test("count ranges", () => {
  assert.deepEqual(countRange({formula: "1d4+1"}, 3), {min: 2, avg: 3.5, max: 5, ranged: true});
  assert.deepEqual(countRange({formula: ""}, 3), {min: 3, avg: 3, max: 3, ranged: false});
  assert.deepEqual(countRange({formula: "1d4", linked: true}, 1), {min: 1, avg: 1, max: 1, ranged: false});
  assert.deepEqual(countRange({formula: "nonsense"}, 2), {min: 2, avg: 2, max: 2, ranged: false});
  assert.equal(countRange({formula: "10d20"}, 1).max, 50);
  assert.equal(countRange({formula: "1d4-4"}, 1).min, 0);
});

test("formula range gives the low, average and high difficulty", () => {
  // Goblins 1d4+1 (50 XP each) against four level 3 characters, 2024: budgets 600, 900, 1600
  const result = assess({ruleset: "dnd2024", party: {level: 3, size: 4},
    groups: [{key: "g", name: "Goblin", xp: 50, count: countRange({formula: "1d4+1"}, 3)}]});
  assert.equal(result.hasRange, true);
  assert.equal(result.scenarios.low.total, 100);
  assert.equal(result.scenarios.avg.total, 175);
  assert.equal(result.scenarios.high.total, 250);
  assert.equal(result.scenarios.low.level.key, "low");
  // 2014: 2 goblins x1.5 = 150 (trivial, easy is 300), 5 goblins x2 = 500 (easy)
  const old = assess({ruleset: "dnd2014", party: {level: 3, size: 4},
    groups: [{key: "g", name: "Goblin", xp: 50, count: countRange({formula: "1d4+1"}, 3)}]});
  assert.equal(old.scenarios.low.adjusted, 150);
  assert.equal(old.scenarios.low.level.key, "trivial");
  assert.equal(old.scenarios.high.adjusted, 500);
  assert.equal(old.scenarios.high.level.key, "easy");
  assert.equal(old.scenarios.avg.multiplier, 2);
});

test("no party: only XP", () => {
  const result = assess({ruleset: "dnd2024", party: {level: 0, size: 0}, groups: [group("a", "Ogre", 450, 2)]});
  assert.equal(result.level, null);
  assert.equal(result.xp, 900);
  assert.ok(result.warnings.some(w => w.code === "noParty"));
});

test("missing rating and unknown actor are reported, not counted", () => {
  const result = assess({ruleset: "dnd2024", party: {level: 3, size: 4}, groups: [
    group("a", "Ogre", 450, 1), group("b", "Blob", null, 1), group("c", "Gone", null, 1, 1, 1, {unknown: true})]});
  assert.equal(result.xp, 450);
  assert.deepEqual(result.warnings.map(w => w.code).sort(), ["noCr", "unknown"]);
});
