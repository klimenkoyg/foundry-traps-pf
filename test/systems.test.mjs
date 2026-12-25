/* Pathfinder 2e и Starfinder 2e: что предлагается в списках и как узнаётся «Поиск». */
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { choices, isSearching, isSupported, offered } from "../scripts/foundry/pf2e.mjs";

const SF2E_CONDITIONS = ["glitching", "suppressed", "untethered"];

/** Мир с этой системой; own — навыки и состояния, которые она знает сверх общих. */
function world(id, { skills = [], conditions = [] } = {}) {
  globalThis.game = {
    system: { id },
    i18n: { localize: (s) => s, has: () => false },
    pf2e: { ConditionManager: { conditions: new Map(conditions.map((x) => [x, {}])), getCondition: () => null } },
  };
  globalThis.CONFIG = { PF2E: { skills: Object.fromEntries(skills.map((x) => [x, { label: x }])) } };
}
afterEach(() => {
  delete globalThis.game;
  delete globalThis.CONFIG;
});

test("системы: Pathfinder 2e и Starfinder 2e подходят, D&D — нет", () => {
  for (const [id, ok] of [["pf2e", true], ["sf2e", true], ["dnd5e", false]]) {
    world(id);
    assert.equal(isSupported(), ok, id);
  }
});

test("списки: навык и состояния Starfinder 2e видны только там, где они есть", () => {
  world("pf2e");
  assert.ok(!("computers" in offered(choices.skills, "thievery")()));
  assert.ok("thievery" in offered(choices.skills, "thievery")());
  for (const c of SF2E_CONDITIONS) assert.ok(!(c in offered(choices.conditions, "")()), c);
  assert.ok("" in offered(choices.conditions, "")(), "«без состояния» остаётся");
  world("sf2e");
  assert.ok("computers" in offered(choices.skills, "thievery")());
  for (const c of SF2E_CONDITIONS) assert.ok(c in offered(choices.conditions, "")(), c);
  // Мир Pathfinder 2e с содержимым Starfinder 2e: система сама знает навык и состояния.
  world("pf2e", { skills: ["computers"], conditions: ["glitching"] });
  assert.ok("computers" in offered(choices.skills, "thievery")());
  assert.deepEqual(SF2E_CONDITIONS.filter((c) => c in offered(choices.conditions, "")()), ["glitching"]);
});

test("списки: выбранное в ловушке не пропадает, схема принимает всё", () => {
  world("pf2e");
  assert.ok("computers" in offered(choices.skills, "computers")());
  assert.ok("suppressed" in offered(choices.conditions, "suppressed")());
  assert.ok("computers" in choices.skills());
  for (const c of SF2E_CONDITIONS) assert.ok(c in choices.conditions(), c);
});

test("«Поиск» узнаётся по записи справочника обеих систем", () => {
  const actor = (sourceId) => ({ system: { exploration: ["a"] }, items: new Map([["a", { sourceId }]]) });
  assert.equal(isSearching(actor("Compendium.pf2e.actionspf2e.Item.TiNDYUGlMmxzxBYU")), true);
  assert.equal(isSearching(actor("Compendium.sf2e.actions.Item.TiNDYUGlMmxzxBYU")), true);
  assert.equal(isSearching(actor("Compendium.sf2e.actions.Item.kV3XM0YJeS2KCSOb")), false);
  assert.equal(isSearching(actor(undefined)), false);
});
