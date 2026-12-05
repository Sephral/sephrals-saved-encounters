import assert from "node:assert/strict";
import test from "node:test";

globalThis.foundry = {applications: {api: {ApplicationV2: class {}, HandlebarsApplicationMixin: b => b}}};
globalThis.Hooks = {on() {}, once() {}};
const {DRAG_TYPE, dragPayload, droppedEncounter, hudSelection} = await import("../scripts/quick.mjs").catch(() => ({}));

test("the drag data carries the type and the uuid", {skip: !dragPayload}, () => {
  assert.deepEqual(dragPayload("JournalEntry.abc"), {type: DRAG_TYPE, uuid: "JournalEntry.abc"});
  assert.equal(droppedEncounter(dragPayload("JournalEntry.abc")), "JournalEntry.abc");
});

test("other drops are not ours", {skip: !dragPayload}, () => {
  assert.equal(droppedEncounter({type: "Actor", uuid: "Actor.x"}), null);
  assert.equal(droppedEncounter({type: DRAG_TYPE}), null);
  assert.equal(droppedEncounter(null), null);
});

test("the HUD saves the selection, or its token alone", {skip: !dragPayload}, () => {
  const a = {id: "a"}, b = {id: "b"}, c = {id: "c"};
  assert.deepEqual(hudSelection([a, b, c], b), [a, b, c]);
  assert.deepEqual(hudSelection([a, b], c), [c]);
  assert.deepEqual(hudSelection([], c), [c]);
  assert.deepEqual(hudSelection([a], null), [a]);
});
