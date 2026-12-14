import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
  advanceQueue,
  computeAccuracy,
  createInitialGameState,
  evaluateCountryClick,
  formatAnswerLabel,
  formatTime,
  isEntryInScope,
  normalizeSearchText,
  revealCurrentEntry,
  sanitizePrefs,
  sanitizeSavedGame,
  searchEntries,
  serializePersistableState,
  skipCurrentEntry,
  startRound,
  validateEntries,
} from "../js/engine.js";
import {
  SUPPORTED_LANGS,
  detectBrowserLang,
  getEntryCapital,
  getEntryName,
  getModeMeta,
  getScopeInPhrase,
  getScopeLabel,
  normalizeLang,
} from "../js/i18n.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const countriesRaw = JSON.parse(
  fs.readFileSync(path.join(__dirname, "..", "data", "countries.json"), "utf8")
);
const entries = validateEntries(countriesRaw);
const entryById = new Map(entries.map((e) => [e.id, e]));

test("validateEntries accepts all 235 real entries with valid PT/EN/ES/IT names and capitals", () => {
  assert.equal(entries.length, 235);
  assert.equal(entries.filter((e) => !e.territory).length, 197);
  assert.equal(entries.filter((e) => e.territory).length, 38);

  for (const e of entries) {
    for (const lang of SUPPORTED_LANGS) {
      assert.ok(getEntryName(e, lang).length > 0, `Missing name[${lang}] for ${e.id}`);
      assert.ok(getEntryCapital(e, lang).length > 0, `Missing capital[${lang}] for ${e.id}`);
    }
  }

  const brazil = entryById.get("076");
  assert.equal(getEntryName(brazil, "pt"), "Brasil");
  assert.equal(getEntryName(brazil, "en"), "Brazil");
  assert.equal(getEntryName(brazil, "es"), "Brasil");
  assert.equal(getEntryName(brazil, "it"), "Brasile");

  const germany = entryById.get("276");
  assert.equal(getEntryName(germany, "pt"), "Alemanha");
  assert.equal(getEntryName(germany, "en"), "Germany");
  assert.equal(getEntryName(germany, "es"), "Alemania");
  assert.equal(getEntryName(germany, "it"), "Germania");
  assert.equal(getEntryCapital(germany, "pt"), "Berlim");
  assert.equal(getEntryCapital(germany, "en"), "Berlin");
  assert.equal(getEntryCapital(germany, "es"), "Berlín");
  assert.equal(getEntryCapital(germany, "it"), "Berlino");
});

test("validateEntries rejects malformed entries, missing lang keys, and path-traversal codes", () => {
  const mixed = [
    ...countriesRaw.slice(0, 2),
    { id: "999", code: "../etc", name: "Bad", capital: "X", continent: "Europa", coords: [0, 0] },
    { id: "bad id!", code: "xx", name: "Bad2", capital: "X", continent: "Europa", coords: [0, 0] },
    { id: "998", code: "zz", name: "Bad3", capital: "X", continent: "Marte", coords: [0, 0] },
    { id: "997", code: "aa", name: { pt: "Só PT" }, capital: "X", continent: "Europa", coords: [0, 0] },
  ];
  const valid = validateEntries(mixed);
  assert.equal(valid.length, 2);
});

test("serializePersistableState and sanitizeSavedGame prevent mid-animation soft-lock", () => {
  const state = createInitialGameState();
  startRound(state, entries, entryById, { mode: "flags", scope: "América do Norte" }, null, () => 0);

  const firstId = state.queue[0];
  const res = evaluateCountryClick(state, entryById, firstId, "pt");
  assert.equal(res.outcome, "correct");
  assert.equal(state.locked, true);
  assert.equal(state.queue[0], firstId);

  const persisted = serializePersistableState(state);
  assert.ok(persisted.correctIds.includes(firstId));
  assert.ok(!persisted.queue.includes(firstId));

  const corrupted = { ...persisted, queue: [firstId, ...persisted.queue] };
  const restored = sanitizeSavedGame(corrupted, entryById);
  assert.ok(restored);
  assert.ok(!restored.queue.includes(firstId));
});

test("sanitizePrefs validates lang, rejects invalid scopes, huge maxAttempts, and non-objects", () => {
  const p1 = sanitizePrefs({
    lang: "es",
    mode: "invalid",
    scope: "Atlântida",
    maxAttempts: 999999,
    soundEnabled: false,
  });
  assert.equal(p1.lang, "es");
  assert.equal(p1.mode, "flags");
  assert.equal(p1.scope, "all");
  assert.equal(p1.maxAttempts, 3);
  assert.equal(p1.soundEnabled, false);

  const pDefault = sanitizePrefs({});
  assert.equal(pDefault.lang, "en");

  const pInvalidLang = sanitizePrefs({ lang: "jp" }, "en");
  assert.equal(pInvalidLang.lang, "en");

  const p2 = sanitizePrefs(["array", "corrupt"], "pt");
  assert.equal(p2.lang, "pt");
  assert.equal(p2.mode, "flags");
  assert.equal(p2.scope, "all");
});

test("normalizeLang and detectBrowserLang match PT/EN/ES/IT locales and default to EN", () => {
  assert.equal(normalizeLang("pt-BR"), "pt");
  assert.equal(normalizeLang("it_CH"), "it");
  assert.equal(normalizeLang("ES-419"), "es");
  assert.equal(normalizeLang("en-GB"), "en");
  assert.equal(normalizeLang("fr-FR"), null);
  assert.equal(normalizeLang("fil-PH"), null);

  assert.equal(detectBrowserLang(["pt-BR", "en-US"]), "pt");
  assert.equal(detectBrowserLang(["it-IT"]), "it");
  assert.equal(detectBrowserLang(["es-ES"]), "es");
  assert.equal(detectBrowserLang(["fr-FR", "it-CH"]), "it");
  assert.equal(detectBrowserLang(["fr-FR", "de-DE", "ja-JP"]), "en");
  assert.equal(detectBrowserLang([]), "en");
});

test("sanitizeSavedGame handles NaN counters, non-array fields, and empty queues safely", () => {
  const bad = sanitizeSavedGame(
    {
      started: true,
      finished: false,
      mode: "capitals",
      scope: "Europa",
      maxAttempts: -10,
      elapsedSeconds: Number.NaN,
      totalClicks: -5,
      correctIds: "not-an-array",
      missedIds: null,
      queue: ["076", "076", "NON_EXISTENT", "250"],
    },
    entryById
  );
  assert.ok(bad);
  assert.equal(bad.maxAttempts, 3);
  assert.equal(bad.elapsedSeconds, 0);
  assert.deepEqual(bad.queue, ["076", "250"]);
  assert.deepEqual(bad.correctIds, []);
  assert.equal(formatTime(bad.elapsedSeconds), "00:00");
  assert.equal(computeAccuracy(bad.totalCorrectClicks, bad.totalClicks), 100);

  const emptyQueue = sanitizeSavedGame(
    { started: true, finished: false, queue: ["DOES_NOT_EXIST"] },
    entryById
  );
  assert.equal(emptyQueue, null);
});

test("advanceQueue is idempotent on empty queue and finishes cleanly", () => {
  const state = createInitialGameState();
  startRound(state, entries, entryById, { mode: "flags" }, ["076"]);
  const r1 = advanceQueue(state);
  assert.deepEqual(r1, { advanced: true, finished: true });
  assert.equal(state.finished, true);

  const r2 = advanceQueue(state);
  assert.deepEqual(r2, { advanced: false, finished: true });
});

test("Countries mode never leaks clicked country name on wrong click in PT, EN, ES, and IT", () => {
  const expectedPrefix = {
    pt: /País errado/,
    en: /Wrong country/,
    es: /País equivocado/,
    it: /Paese sbagliato/,
  };
  for (const lang of SUPPORTED_LANGS) {
    const state = createInitialGameState();
    startRound(state, entries, entryById, {
      mode: "countries",
      scope: "América do Sul",
      showWrongName: true,
      maxAttempts: 3,
    });

    const targetId = state.queue[0];
    const wrongId = state.queue[1];
    const wrongEntry = entryById.get(wrongId);

    const res = evaluateCountryClick(state, entryById, wrongId, lang);
    assert.equal(res.outcome, "wrong-retry");
    assert.ok(!res.message.includes(getEntryName(wrongEntry, lang)));
    assert.match(res.message, expectedPrefix[lang]);

    evaluateCountryClick(state, entryById, wrongId, lang);
    const finalRes = evaluateCountryClick(state, entryById, wrongId, lang);
    assert.equal(finalRes.outcome, "wrong-exhausted");
    assert.ok(!finalRes.message.includes(getEntryName(wrongEntry, lang)));
    assert.ok(finalRes.message.includes(getEntryName(entryById.get(targetId), lang)));
  }
});

test("Capitals mode localizes clicked country + capital and answer label across PT, EN, ES, IT", () => {
  for (const lang of SUPPORTED_LANGS) {
    const state = createInitialGameState();
    startRound(state, entries, entryById, {
      mode: "capitals",
      scope: "América do Norte",
      showWrongName: true,
      maxAttempts: 3,
    });

    const target = entryById.get(state.queue[0]);
    const wrong = entryById.get(state.queue[1]);

    const wrongRes = evaluateCountryClick(state, entryById, wrong.id, lang);
    assert.equal(wrongRes.outcome, "wrong-retry");
    assert.ok(
      wrongRes.message.includes(`${getEntryName(wrong, lang)} (${getEntryCapital(wrong, lang)})`)
    );

    const rightRes = evaluateCountryClick(state, entryById, target.id, lang);
    assert.equal(rightRes.outcome, "correct");
    assert.ok(rightRes.message.includes(formatAnswerLabel(target, "capitals", lang)));
  }

  assert.equal(getScopeLabel("all", "en"), "Whole planet");
  assert.equal(getScopeLabel("Europa", "en"), "Europe");
  assert.equal(getScopeLabel("Oceania", "es"), "Oceanía");
  assert.equal(getScopeLabel("all", "it"), "Tutto il pianeta");
  assert.equal(getScopeLabel("Caribe", "it"), "Caraibi");
  assert.equal(getScopeInPhrase("Europa", "pt"), " na Europa");
  assert.equal(getScopeInPhrase("Caribe", "pt"), " no Caribe");
  assert.equal(getScopeInPhrase("Caribe", "en"), " in the Caribbean");
  assert.equal(getScopeInPhrase("Caribe", "es"), " en el Caribe");
  assert.equal(getScopeInPhrase("Caribe", "it"), " nei Caraibi");
  assert.equal(getModeMeta("flags", "en").label, "Flags");
  assert.equal(getModeMeta("flags", "es").label, "Banderas");
  assert.equal(getModeMeta("flags", "it").label, "Bandiere");
});

test("customPoolIds scopes clicks to revision subset and persists through sanitization", () => {
  const state = createInitialGameState();
  startRound(state, entries, entryById, { mode: "flags", scope: "all" }, ["076", "250"]);
  assert.deepEqual(state.customPoolIds, ["076", "250"]);
  assert.equal(isEntryInScope(entryById.get("076"), state), true);
  assert.equal(isEntryInScope(entryById.get("840"), state), false);

  const outRes = evaluateCountryClick(state, entryById, "840", "en");
  assert.equal(outRes.outcome, "out-of-scope");

  const restored = sanitizeSavedGame(serializePersistableState(state), entryById);
  assert.deepEqual(restored.customPoolIds, ["076", "250"]);
});

test("revealCurrentEntry is idempotent and marks missed once", () => {
  const state = createInitialGameState();
  startRound(state, entries, entryById, { mode: "flags" }, ["076", "250"]);
  const target = entryById.get(state.queue[0]);

  assert.equal(revealCurrentEntry(state, target), true);
  assert.equal(revealCurrentEntry(state, target), false);
  assert.deepEqual(state.missedIds, [target.id]);
});

test("skipCurrentEntry moves item to end of queue without affecting accuracy or streak", () => {
  const state = createInitialGameState();
  startRound(state, entries, entryById, { mode: "flags" }, ["076", "250", "840"], () => 0);
  state.streak = 4;
  state.totalClicks = 4;
  state.totalCorrectClicks = 4;
  state.attemptsUsed = 1;

  const first = state.queue[0];
  const second = state.queue[1];
  assert.equal(skipCurrentEntry(state), true);
  assert.equal(state.queue[0], second);
  assert.equal(state.queue[state.queue.length - 1], first);
  assert.equal(state.attemptsUsed, 0);
  assert.equal(state.streak, 4);
  assert.equal(state.totalClicks, 4);
  assert.equal(state.totalCorrectClicks, 4);
  assert.equal(computeAccuracy(state.totalCorrectClicks, state.totalClicks), 100);

  const single = createInitialGameState();
  startRound(single, entries, entryById, { mode: "flags" }, ["076"]);
  assert.equal(skipCurrentEntry(single), false);
});

test("searchEntries matches localized names, capitals, and regions accent-insensitively", () => {
  assert.equal(normalizeSearchText("  Brasília  "), "brasilia");
  assert.deepEqual(searchEntries(entries, "   ", "pt"), []);

  const brByCapital = searchEntries(entries, "brasilia", "pt");
  assert.ok(brByCapital.length > 0);
  assert.equal(brByCapital[0].id, "076");

  const jpByPtCapital = searchEntries(entries, "toquio", "pt");
  assert.ok(jpByPtCapital.some((e) => e.id === "392"));

  const deInIt = searchEntries(entries, "germania", "it");
  assert.equal(deInIt[0].id, "276");

  const chInPt = searchEntries(entries, "suica", "pt");
  assert.equal(chInPt[0].id, "756");

  const caribbean = searchEntries(entries, "caribbean", "en", 5);
  assert.equal(caribbean.length, 5);
  assert.ok(caribbean.every((e) => e.continent === "Caribe"));
});
