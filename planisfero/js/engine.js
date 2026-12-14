import {
  DEFAULT_PREFS,
  MODE_META,
  SPECIAL_GEOM_ID,
  TERRITORY_PARENT_ID,
  VALID_ATTEMPTS,
  VALID_PROJECTIONS,
  VALID_SCOPES,
} from "./constants.js";
import {
  SUPPORTED_LANGS,
  VALID_LANGS,
  getEntryCapital,
  getEntryName,
  getScopeLabel,
  t,
} from "./i18n.js";

const FLAG_CODE_RE = /^[a-z]{2}$/;
const ENTRY_ID_RE = /^[A-Za-z0-9_-]{1,12}$/;

function parseLocalizedField(val) {
  if (typeof val === "string") {
    const trimmed = val.trim();
    if (!trimmed) return null;
    const out = {};
    for (const lang of SUPPORTED_LANGS) {
      out[lang] = trimmed;
    }
    return out;
  }
  if (!val || typeof val !== "object" || Array.isArray(val)) return null;
  const out = {};
  for (const lang of SUPPORTED_LANGS) {
    const s = typeof val[lang] === "string" ? val[lang].trim() : "";
    if (!s) return null;
    out[lang] = s;
  }
  return out;
}

export function shuffle(list, rng = Math.random) {
  const arr = list.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function formatTime(sec) {
  const safe = Number.isFinite(sec) && sec > 0 ? Math.floor(sec) : 0;
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function normalizeSearchText(str) {
  if (typeof str !== "string") return "";
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function searchEntries(entries, query, lang = "en", limit = 8) {
  const q = normalizeSearchText(query);
  if (!q || !Array.isArray(entries)) return [];
  const maxResults = Number.isFinite(limit) && limit > 0 ? Math.floor(limit) : 8;

  const scored = [];
  for (const entry of entries) {
    const name = normalizeSearchText(getEntryName(entry, lang));
    const capital = normalizeSearchText(getEntryCapital(entry, lang));
    const region = normalizeSearchText(getScopeLabel(entry.continent, lang));

    let rank = -1;
    if (name === q) rank = 0;
    else if (name.startsWith(q)) rank = 1;
    else if (capital === q) rank = 2;
    else if (capital.startsWith(q)) rank = 3;
    else if (name.includes(q)) rank = 4;
    else if (capital.includes(q)) rank = 5;
    else if (region.includes(q)) rank = 6;

    if (rank !== -1) {
      scored.push({ entry, rank, name });
    }
  }

  scored.sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name));
  return scored.slice(0, maxResults).map((item) => item.entry);
}

export function computeAccuracy(totalCorrectClicks, totalClicks) {
  if (!Number.isFinite(totalClicks) || totalClicks <= 0) return 100;
  const ratio = Math.max(0, Math.min(1, totalCorrectClicks / totalClicks));
  return Math.round(ratio * 100);
}

export function isValidFlagCode(code) {
  return typeof code === "string" && FLAG_CODE_RE.test(code);
}

export function validateEntries(rawEntries) {
  if (!Array.isArray(rawEntries)) {
    throw new Error("Formato inválido de countries.json");
  }
  const seenIds = new Set();
  const valid = [];

  for (const item of rawEntries) {
    if (!item || typeof item !== "object") continue;
    const id = typeof item.id === "string" ? item.id.trim() : "";
    const code = typeof item.code === "string" ? item.code.trim().toLowerCase() : "";
    const name = parseLocalizedField(item.name);
    const capital = parseLocalizedField(item.capital);
    const continent = typeof item.continent === "string" ? item.continent.trim() : "";
    const coords = item.coords;

    if (!ENTRY_ID_RE.test(id) || seenIds.has(id)) continue;
    if (!isValidFlagCode(code) || !name || !capital) continue;
    if (!VALID_SCOPES.has(continent) || continent === "all") continue;
    if (
      !Array.isArray(coords) ||
      coords.length !== 2 ||
      !Number.isFinite(coords[0]) ||
      !Number.isFinite(coords[1])
    ) {
      continue;
    }

    seenIds.add(id);
    valid.push({
      id,
      code,
      name,
      capital,
      continent,
      coords: [coords[0], coords[1]],
      pin: Boolean(item.pin),
      territory: Boolean(item.territory),
    });
  }

  if (valid.length === 0) {
    throw new Error("Nenhum país válido encontrado em countries.json");
  }
  return valid;
}

function toNonNegativeInt(val, fallback = 0) {
  if (typeof val !== "number" || !Number.isFinite(val) || val < 0) return fallback;
  return Math.floor(val);
}

function dedupeValidIds(list, entryById) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const out = [];
  for (const id of list) {
    if (typeof id === "string" && entryById.has(id) && !seen.has(id)) {
      seen.add(id);
      out.push(id);
    }
  }
  return out;
}

export function sanitizePrefs(raw, fallbackLang = DEFAULT_PREFS.lang) {
  const base = {
    ...DEFAULT_PREFS,
    lang: VALID_LANGS.has(fallbackLang) ? fallbackLang : DEFAULT_PREFS.lang,
  };
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return base;

  if (typeof raw.lang === "string" && VALID_LANGS.has(raw.lang)) {
    base.lang = raw.lang;
  }
  if (typeof raw.mode === "string" && Object.prototype.hasOwnProperty.call(MODE_META, raw.mode)) {
    base.mode = raw.mode;
  }
  if (typeof raw.scope === "string" && VALID_SCOPES.has(raw.scope)) {
    base.scope = raw.scope;
  }
  if (typeof raw.maxAttempts === "number" && VALID_ATTEMPTS.has(raw.maxAttempts)) {
    base.maxAttempts = raw.maxAttempts;
  }
  if (typeof raw.includeTerritories === "boolean") base.includeTerritories = raw.includeTerritories;
  if (typeof raw.showWrongName === "boolean") base.showWrongName = raw.showWrongName;
  if (typeof raw.showHoverNames === "boolean") base.showHoverNames = raw.showHoverNames;
  if (typeof raw.pinsVisible === "boolean") base.pinsVisible = raw.pinsVisible;
  if (typeof raw.timerEnabled === "boolean") base.timerEnabled = raw.timerEnabled;
  if (typeof raw.soundEnabled === "boolean") base.soundEnabled = raw.soundEnabled;
  if (typeof raw.projectionMode === "string" && VALID_PROJECTIONS.has(raw.projectionMode)) {
    base.projectionMode = raw.projectionMode;
  }

  return base;
}

export function createInitialGameState() {
  return {
    mode: "flags",
    scope: "all",
    includeTerritories: false,
    onlyTerritories: false,
    studyMode: false,
    showWrongName: true,
    maxAttempts: 3,
    timerEnabled: false,
    elapsedSeconds: 0,
    roundTotal: 0,
    customPoolIds: null,
    queue: [],
    correctIds: [],
    missedIds: [],
    attemptsUsed: 0,
    revealedCurrent: false,
    streak: 0,
    bestStreak: 0,
    totalClicks: 0,
    totalCorrectClicks: 0,
    locked: false,
    finished: false,
    started: false,
  };
}

export function getPool(entries, scope, includeTerritories, onlyTerritories = false) {
  return entries.filter((entry) => {
    if (onlyTerritories) {
      if (!entry.territory) return false;
    } else if (!includeTerritories && entry.territory) {
      return false;
    }
    if (scope !== "all" && entry.continent !== scope) return false;
    return true;
  });
}

export function isEntryInScope(
  entry,
  { scope, includeTerritories, onlyTerritories = false, customPoolIds }
) {
  if (!entry) return false;
  if (Array.isArray(customPoolIds) && customPoolIds.length > 0) {
    return customPoolIds.includes(entry.id);
  }
  if (onlyTerritories) {
    if (!entry.territory) return false;
  } else if (!includeTerritories && entry.territory) {
    return false;
  }
  if (scope !== "all" && entry.continent !== scope) return false;
  return true;
}

// histórico local de acertos/erros por país para o Modo Estudo
export function sanitizeStats(raw, entryById) {
  const out = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  for (const [id, rec] of Object.entries(raw)) {
    if (!entryById.has(id) || !rec || typeof rec !== "object" || Array.isArray(rec)) continue;
    const hits = toNonNegativeInt(rec.hits, 0);
    const misses = toNonNegativeInt(rec.misses, 0);
    const wrongClicks = toNonNegativeInt(rec.wrongClicks, 0);
    const lastMissedAt = toNonNegativeInt(rec.lastMissedAt, 0);
    if (hits > 0 || misses > 0 || wrongClicks > 0) {
      out[id] = { hits, misses, wrongClicks, lastMissedAt };
    }
  }
  return out;
}

export function recordAttemptStat(stats, id, outcome, nowMs = Date.now()) {
  if (!stats || !id) return stats;
  const cur = stats[id] || { hits: 0, misses: 0, wrongClicks: 0, lastMissedAt: 0 };
  if (outcome === "correct") {
    cur.hits += 1;
  } else if (outcome === "wrong") {
    cur.wrongClicks += 1;
    cur.lastMissedAt = Math.floor(nowMs);
  } else if (outcome === "missed") {
    cur.misses += 1;
    cur.lastMissedAt = Math.floor(nowMs);
  }
  stats[id] = cur;
  return stats;
}

export function getWeakSpots(stats, entries, limit = 25) {
  if (!stats || !Array.isArray(entries)) return [];
  const ranked = [];
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    const rec = stats[entry.id];
    if (!rec) continue;
    const errorCount = rec.misses + rec.wrongClicks;
    if (errorCount <= 0) continue;
    const score = rec.misses * 3 + rec.wrongClicks * 1.5 - rec.hits * 0.5;
    ranked.push({
      id: entry.id,
      entry,
      misses: rec.misses,
      wrongClicks: rec.wrongClicks,
      hits: rec.hits,
      errorCount,
      lastMissedAt: rec.lastMissedAt || 0,
      score,
    });
  }
  ranked.sort(
    (a, b) =>
      b.score - a.score ||
      b.misses - a.misses ||
      b.wrongClicks - a.wrongClicks ||
      b.lastMissedAt - a.lastMissedAt
  );
  return limit > 0 ? ranked.slice(0, limit) : ranked;
}

// recorde pessoal por modo / escopo / filtro
export function getRecordKey({
  mode,
  scope,
  includeTerritories,
  onlyTerritories,
  studyMode,
  customPoolIds,
}) {
  if (!mode) return null;
  if (customPoolIds && !studyMode) return null; // revisão pontual de erros
  const filter = onlyTerritories ? "territories" : includeTerritories ? "all" : "countries";
  if (studyMode) return `study|${mode}|${filter}`;
  return `${mode}|${filter}|${scope || "all"}`;
}

export function sanitizeRecords(raw) {
  const out = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  for (const [key, rec] of Object.entries(raw)) {
    if (typeof key !== "string" || !key || !rec || typeof rec !== "object" || Array.isArray(rec)) {
      continue;
    }
    const correct = toNonNegativeInt(rec.correct, 0);
    const total = toNonNegativeInt(rec.total, 0);
    const accuracy = Math.min(100, toNonNegativeInt(rec.accuracy, 0));
    const updatedAt = toNonNegativeInt(rec.updatedAt, 0);
    if (correct > 0 && total > 0) {
      out[key] = { correct: Math.min(correct, total), total, accuracy, updatedAt };
    }
  }
  return out;
}

export function updateRecordIfBetter(records, key, { correct, total, accuracy }, nowMs = Date.now()) {
  if (!records || !key || !Number.isFinite(correct) || !Number.isFinite(total)) return false;
  const c = Math.max(0, Math.floor(correct));
  const tot = Math.max(0, Math.floor(total));
  const acc = Math.max(0, Math.min(100, Math.round(accuracy || 0)));
  if (c <= 0 || tot <= 0) return false;

  const prev = records[key];
  const isBetter =
    !prev || c > prev.correct || (c === prev.correct && acc > prev.accuracy);
  if (!isBetter) return false;

  records[key] = {
    correct: Math.min(c, tot),
    total: tot,
    accuracy: acc,
    updatedAt: Math.floor(nowMs),
  };
  return true;
}

export function sanitizeSavedGame(raw, entryById) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  if (!raw.started || raw.finished) return null;

  const mode =
    typeof raw.mode === "string" && Object.prototype.hasOwnProperty.call(MODE_META, raw.mode)
      ? raw.mode
      : "flags";
  const scope =
    typeof raw.scope === "string" && VALID_SCOPES.has(raw.scope) ? raw.scope : "all";
  const maxAttempts =
    typeof raw.maxAttempts === "number" && VALID_ATTEMPTS.has(raw.maxAttempts)
      ? raw.maxAttempts
      : 3;

  const correctIds = dedupeValidIds(raw.correctIds, entryById);
  const correctSet = new Set(correctIds);
  const missedIds = dedupeValidIds(raw.missedIds, entryById).filter((id) => !correctSet.has(id));
  const missedSet = new Set(missedIds);

  let revealedCurrent = Boolean(raw.revealedCurrent);
  const rawQueue = dedupeValidIds(raw.queue, entryById);

  // id que já foi acertado não pode voltar pra fila (travava o jogo).
  // errado só pode estar em queue[0] se foi revelado
  const queue = rawQueue.filter((id, idx) => {
    if (correctSet.has(id)) return false;
    if (missedSet.has(id)) {
      return idx === 0 && revealedCurrent;
    }
    return true;
  });

  if (queue.length === 0) return null;
  if (revealedCurrent && !missedSet.has(queue[0])) {
    revealedCurrent = false;
  }

  const customPoolIds = Array.isArray(raw.customPoolIds)
    ? dedupeValidIds(raw.customPoolIds, entryById)
    : null;
  const normalizedCustomPool =
    customPoolIds && customPoolIds.length > 0 ? customPoolIds : null;

  const uniqueAll = new Set([...correctIds, ...missedIds, ...queue]).size;
  const roundTotal = Math.max(uniqueAll, toNonNegativeInt(raw.roundTotal, uniqueAll));

  const attemptsUsed =
    maxAttempts === 0
      ? toNonNegativeInt(raw.attemptsUsed, 0)
      : Math.min(maxAttempts, toNonNegativeInt(raw.attemptsUsed, 0));

  const totalClicks = toNonNegativeInt(raw.totalClicks, correctIds.length);
  const totalCorrectClicks = Math.min(
    totalClicks,
    toNonNegativeInt(raw.totalCorrectClicks, correctIds.length)
  );
  const streak = toNonNegativeInt(raw.streak, 0);
  const bestStreak = Math.max(streak, toNonNegativeInt(raw.bestStreak, streak));

  return {
    mode,
    scope,
    includeTerritories: Boolean(raw.includeTerritories),
    onlyTerritories: Boolean(raw.onlyTerritories),
    studyMode: Boolean(raw.studyMode),
    showWrongName: raw.showWrongName !== false,
    maxAttempts,
    timerEnabled: Boolean(raw.timerEnabled),
    elapsedSeconds: toNonNegativeInt(raw.elapsedSeconds, 0),
    roundTotal,
    customPoolIds: normalizedCustomPool,
    queue,
    correctIds,
    missedIds,
    attemptsUsed,
    revealedCurrent,
    streak,
    bestStreak,
    totalClicks,
    totalCorrectClicks,
    locked: false,
    finished: false,
    started: true,
  };
}

export function startRound(state, entries, entryById, options = {}, customIds = null, rng = Math.random) {
  const mode = options.mode && MODE_META[options.mode] ? options.mode : state.mode;
  const scope = options.scope && VALID_SCOPES.has(options.scope) ? options.scope : state.scope;
  const onlyTerritories =
    options.onlyTerritories !== undefined ? Boolean(options.onlyTerritories) : Boolean(state.onlyTerritories);
  const includeTerritories = onlyTerritories
    ? true
    : options.includeTerritories !== undefined
      ? Boolean(options.includeTerritories)
      : state.includeTerritories;
  const studyMode =
    options.studyMode !== undefined ? Boolean(options.studyMode) : Boolean(state.studyMode);
  const showWrongName =
    options.showWrongName !== undefined ? Boolean(options.showWrongName) : state.showWrongName;
  const maxAttempts =
    typeof options.maxAttempts === "number" && VALID_ATTEMPTS.has(options.maxAttempts)
      ? options.maxAttempts
      : state.maxAttempts;
  const timerEnabled =
    options.timerEnabled !== undefined ? Boolean(options.timerEnabled) : state.timerEnabled;

  let customPoolIds = null;
  let poolIds;
  if (Array.isArray(customIds) && customIds.length > 0) {
    poolIds = dedupeValidIds(customIds, entryById);
    customPoolIds = poolIds.slice();
  } else {
    poolIds = getPool(entries, scope, includeTerritories, onlyTerritories).map((c) => c.id);
  }

  const queue = shuffle(poolIds, rng);

  Object.assign(state, {
    mode,
    scope,
    includeTerritories,
    onlyTerritories,
    studyMode,
    showWrongName,
    maxAttempts,
    timerEnabled,
    elapsedSeconds: 0,
    roundTotal: queue.length,
    customPoolIds,
    queue,
    correctIds: [],
    missedIds: [],
    attemptsUsed: 0,
    revealedCurrent: false,
    streak: 0,
    bestStreak: 0,
    totalClicks: 0,
    totalCorrectClicks: 0,
    locked: false,
    finished: queue.length === 0,
    started: true,
  });

  return state;
}

export function formatEntryWithParent(entry, entryById, lang = "pt") {
  const name = getEntryName(entry, lang);
  if (!entry || !entry.territory || !entryById) return name;
  const parentId = TERRITORY_PARENT_ID[entry.id];
  if (!parentId) return name;
  const parent = entryById.get(parentId);
  if (!parent) return name;
  const parentName = getEntryName(parent, lang);
  if (!parentName || name.includes(`(${parentName})`)) return name;
  return `${name} (${parentName})`;
}

export function formatAnswerLabel(entry, mode, lang = "pt", entryById = null) {
  const name = formatEntryWithParent(entry, entryById, lang);
  if (mode === "capitals") {
    return `${getEntryCapital(entry, lang)} — ${name}`;
  }
  return name;
}

export function serializePersistableState(state) {
  // se der F5 durante a animação de acerto, salva a fila já avançada
  const queue =
    state.locked && state.queue.length > 0 && state.correctIds.includes(state.queue[0])
      ? state.queue.slice(1)
      : state.queue.slice();
  const finished = state.finished || (state.started && queue.length === 0);

  return {
    mode: state.mode,
    scope: state.scope,
    includeTerritories: state.includeTerritories,
    onlyTerritories: Boolean(state.onlyTerritories),
    studyMode: Boolean(state.studyMode),
    showWrongName: state.showWrongName,
    maxAttempts: state.maxAttempts,
    timerEnabled: state.timerEnabled,
    elapsedSeconds: state.elapsedSeconds,
    roundTotal: state.roundTotal,
    customPoolIds: state.customPoolIds,
    queue,
    correctIds: state.correctIds.slice(),
    missedIds: state.missedIds.slice(),
    attemptsUsed: state.locked ? 0 : state.attemptsUsed,
    revealedCurrent: state.locked ? false : state.revealedCurrent,
    streak: state.streak,
    bestStreak: state.bestStreak,
    totalClicks: state.totalClicks,
    totalCorrectClicks: state.totalCorrectClicks,
    finished,
    started: state.started,
  };
}

export function revealCurrentEntry(state, target) {
  if (!target || state.revealedCurrent || state.finished || state.locked) return false;
  state.revealedCurrent = true;
  state.streak = 0;
  if (!state.missedIds.includes(target.id)) {
    state.missedIds.push(target.id);
  }
  return true;
}

export function skipCurrentEntry(state) {
  if (state.finished || state.locked || state.revealedCurrent || state.queue.length <= 1) {
    return false;
  }
  const skippedId = state.queue.shift();
  state.queue.push(skippedId);
  state.attemptsUsed = 0;
  return true;
}

export function advanceQueue(state) {
  if (state.finished || state.queue.length === 0) {
    state.locked = false;
    return { advanced: false, finished: state.finished };
  }
  state.queue.shift();
  state.attemptsUsed = 0;
  state.revealedCurrent = false;
  state.locked = false;

  if (state.queue.length === 0) {
    state.finished = true;
    return { advanced: true, finished: true };
  }
  return { advanced: true, finished: false };
}

export function evaluateCountryClick(state, entryById, clickedId, lang = "pt") {
  if (state.locked || state.finished || state.queue.length === 0) {
    return { outcome: "ignored" };
  }
  const target = entryById.get(state.queue[0]);
  const clicked = entryById.get(clickedId);
  if (!target || !clicked) return { outcome: "ignored" };

  const targetName = getEntryName(target, lang);
  const clickedName = getEntryName(clicked, lang);
  const clickedCapital = getEntryCapital(clicked, lang);

  if (!isEntryInScope(clicked, state)) {
    if (state.customPoolIds) {
      return {
        outcome: "out-of-scope",
        message: t(lang, "errOutRevision"),
      };
    }
    if (state.mode === "countries") {
      return {
        outcome: "out-of-scope",
        message:
          clicked.territory && !state.includeTerritories
            ? t(lang, "errTerritoryCountries")
            : t(lang, "errOutScopeCountries"),
      };
    }
    if (state.onlyTerritories && !clicked.territory) {
      return {
        outcome: "out-of-scope",
        message: t(lang, "tooltipNotTerritoryOut", { name: clickedName }),
      };
    }
    if (clicked.territory && !state.includeTerritories) {
      return {
        outcome: "out-of-scope",
        message: t(lang, "errTerritoryNamed", { name: clickedName }),
      };
    }
    return {
      outcome: "out-of-scope",
      message: t(lang, "errOutScopeNamed", { name: clickedName }),
    };
  }

  if (state.revealedCurrent) {
    if (clickedId === target.id) {
      return { outcome: "advance-revealed", target };
    }
    return {
      outcome: "reminder-revealed",
      message: t(lang, "errReminderRevealed", { name: targetName }),
    };
  }

  if (state.correctIds.includes(clickedId) || state.missedIds.includes(clickedId)) {
    return {
      outcome: "already-answered",
      message: t(lang, "errAlreadyAnswered", { name: clickedName }),
    };
  }

  state.totalClicks++;

  if (clickedId === target.id) {
    state.totalCorrectClicks++;
    state.correctIds.push(target.id);
    state.streak++;
    if (state.streak > state.bestStreak) state.bestStreak = state.streak;
    state.locked = true;
    return {
      outcome: "correct",
      target,
      message: t(lang, "msgCorrect", {
        answer: formatAnswerLabel(target, state.mode, lang, entryById),
      }),
    };
  }

  state.attemptsUsed++;
  state.streak = 0;

  const canShowWrongName = state.showWrongName && state.mode !== "countries";
  const clickedDescriptor =
    state.mode === "capitals" ? `${clickedName} (${clickedCapital})` : clickedName;
  const clickedPrefix = canShowWrongName
    ? t(lang, "wrongPrefixNamed", { descriptor: clickedDescriptor })
    : t(lang, "wrongPrefixGeneric");

  if (state.maxAttempts === 0) {
    return {
      outcome: "wrong-retry",
      clicked,
      target,
      message: t(lang, "wrongRetryInfinite", { prefix: clickedPrefix }),
    };
  }

  const left = state.maxAttempts - state.attemptsUsed;
  if (left > 0) {
    return {
      outcome: "wrong-retry",
      clicked,
      target,
      message:
        left === 1
          ? t(lang, "wrongRetryLast", { prefix: clickedPrefix })
          : t(lang, "wrongRetryMore", { prefix: clickedPrefix, left }),
    };
  }

  revealCurrentEntry(state, target);
  const answer = formatAnswerLabel(target, state.mode, lang, entryById);
  const msg = canShowWrongName
    ? t(lang, "wrongExhaustedNamed", { answer, clicked: clickedName })
    : t(lang, "wrongExhaustedGeneric", { answer });
  return {
    outcome: "wrong-exhausted",
    clicked,
    target,
    message: msg,
  };
}

export function computePoliticalColoring(geometries, neighborsList, entryById) {
  const adj = new Map();
  const geomIdAt = geometries.map((g) => {
    const name = g.properties && g.properties.name;
    if (name && SPECIAL_GEOM_ID[name]) return SPECIAL_GEOM_ID[name];
    return g.id ? String(g.id) : null;
  });

  for (let i = 0; i < geometries.length; i++) {
    const id = geomIdAt[i];
    if (!id || !entryById.has(id)) continue;
    if (!adj.has(id)) adj.set(id, new Set());
    for (const nIdx of neighborsList[i]) {
      const nId = geomIdAt[nIdx];
      if (nId && nId !== id && entryById.has(nId)) {
        adj.get(id).add(nId);
      }
    }
  }

  const ids = Array.from(entryById.keys()).sort((a, b) => {
    const da = adj.has(a) ? adj.get(a).size : 0;
    const db = adj.has(b) ? adj.get(b).size : 0;
    return db - da;
  });

  const assigned = new Map();
  const colorCounts = [0, 0, 0, 0, 0];

  for (const id of ids) {
    const used = new Set();
    const nbrs = adj.get(id);
    if (nbrs) {
      for (const nId of nbrs) {
        if (assigned.has(nId)) used.add(assigned.get(nId));
      }
    }
    let bestColor = 0;
    let bestCount = Infinity;
    for (let c = 0; c < 5; c++) {
      if (!used.has(c) && colorCounts[c] < bestCount) {
        bestColor = c;
        bestCount = colorCounts[c];
      }
    }
    assigned.set(id, bestColor);
    colorCounts[bestColor]++;
  }

  return assigned;
}
