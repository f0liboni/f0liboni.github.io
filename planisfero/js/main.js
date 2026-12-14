import {
  APP_VERSION,
  DEFAULT_PREFS,
  LEGACY_STORAGE_KEYS,
  PREFS_KEY,
  RECORDS_KEY,
  SCOPE_TO_REGION,
  STATS_KEY,
  STORAGE_KEY,
} from "./constants.js";
import { playTone } from "./audio.js";
import {
  CHANGELOG_RELEASES,
  LANG_META,
  applyDomTranslations,
  detectBrowserLang,
  getEntryCapital,
  getEntryName,
  getModeMeta,
  getScopeInPhrase,
  getScopeLabel,
  normalizeLang,
  t,
} from "./i18n.js";
import {
  advanceQueue,
  computeAccuracy,
  createInitialGameState,
  evaluateCountryClick,
  formatAnswerLabel,
  formatEntryWithParent,
  formatTime,
  getPool,
  getRecordKey,
  getWeakSpots,
  isEntryInScope,
  isValidFlagCode,
  recordAttemptStat,
  revealCurrentEntry,
  sanitizePrefs,
  sanitizeRecords,
  sanitizeSavedGame,
  sanitizeStats,
  searchEntries,
  serializePersistableState,
  skipCurrentEntry,
  startRound,
  updateRecordIfBetter,
  validateEntries,
} from "./engine.js";
import { createMapController } from "./map.js";

// elementos
const appEl = document.getElementById("app");
const stageEl = document.getElementById("map-stage");
const canvasEl = document.getElementById("world-map");
const tooltipEl = document.getElementById("map-tooltip");
const toastEl = document.getElementById("feedback-toast");

const hudTopEl = document.querySelector(".hud-top");
const hudBottomLeftEl = document.querySelector(".hud-bottom-left");
const hudBottomRightEl = document.querySelector(".hud-bottom-right");

// menu inicial
const startOverlay = document.getElementById("start-overlay");
const menuStepMode = document.getElementById("menu-step-mode");
const menuStepFilter = document.getElementById("menu-step-filter");
const menuStepSettings = document.getElementById("menu-step-settings");
const filterModeTitle = document.getElementById("filter-mode-title");
const menuFilterList = document.getElementById("menu-filter-list");
const btnBackFilter = document.getElementById("btn-back-filter");
const btnBackFilterFooter = document.getElementById("btn-back-filter-footer");
const menuModeGrid = document.getElementById("menu-mode-grid");
const btnStartStudy = document.getElementById("btn-start-study");
const studyWeakBadge = document.getElementById("study-weak-badge");
const btnStartExplore = document.getElementById("btn-start-explore");
const langDropdowns = document.querySelectorAll(".lang-dropdown");
const modeResumeFooter = document.getElementById("mode-resume-footer");
const btnBackModes = document.getElementById("btn-back-modes");
const btnBackModesFooter = document.getElementById("btn-back-modes-footer");
const settingsModeTitle = document.getElementById("settings-mode-title");
const settingsModeSubtitle = document.getElementById("settings-mode-subtitle");
const menuSectionQuizType = document.getElementById("menu-section-quiz-type");
const menuQuizTypeGroup = document.getElementById("menu-quiz-type-group");
const menuSectionStudyScope = document.getElementById("menu-section-study-scope");
const menuStudyScopeGroup = document.getElementById("menu-study-scope-group");
const menuSectionWeakSpots = document.getElementById("menu-section-weak-spots");
const weakSpotsListEl = document.getElementById("weak-spots-list");
const btnClearStats = document.getElementById("btn-clear-stats");
const menuSectionRegion = document.getElementById("menu-section-region");
const menuScopeChips = document.getElementById("menu-scope-chips");
const menuCountBadge = document.getElementById("menu-count-badge");
const menuAttemptsGroup = document.getElementById("menu-attempts-group");
const toggleTerritoriesRow = document.getElementById("toggle-territories-row");
const optTerritories = document.getElementById("opt-territories");
const menuSectionHelps = document.getElementById("menu-section-helps");
const optWrongName = document.getElementById("opt-wrong-name");
const toggleWrongNameCard = document.getElementById("toggle-wrong-name-card");
const optPins = document.getElementById("opt-pins");
const optTimer = document.getElementById("opt-timer");
const optHoverNames = document.getElementById("opt-hover-names");
const toggleHoverCard = document.getElementById("toggle-hover-card");
const optSound = document.getElementById("opt-sound");
const btnResumeSaved = document.getElementById("btn-resume-saved");
const btnStartQuiz = document.getElementById("btn-start-quiz");

// HUD
const scoreHeroEl = document.getElementById("score-hero");
const scoreCorrectEl = document.getElementById("score-correct");
const scoreTotalEl = document.getElementById("score-total");
const scopeSubtitleEl = document.getElementById("scope-subtitle");
const progressCorrectEl = document.getElementById("progress-correct");
const progressMissedEl = document.getElementById("progress-missed");
const statRemainingEl = document.getElementById("stat-remaining");
const statStreakEl = document.getElementById("stat-streak");
const statAccuracyEl = document.getElementById("stat-accuracy");
const timerSepEl = document.getElementById("timer-sep");
const statTimerWrapEl = document.getElementById("stat-timer-wrap");
const statTimerEl = document.getElementById("stat-timer");
const scoreRecordEl = document.getElementById("score-record");
const statRecordEl = document.getElementById("stat-record");

const flagCardEl = document.getElementById("flag-card");
const flagCardInnerEl = document.getElementById("prompt-card-inner");
const flagFrameEl = document.getElementById("flag-frame");
const flagImgEl = document.getElementById("flag-img");
const promptTextBoxEl = document.getElementById("prompt-text-box");
const promptKickerEl = document.getElementById("prompt-kicker");
const promptTargetTextEl = document.getElementById("prompt-target-text");
const flagPromptEl = document.getElementById("flag-prompt");
const flagHintLineEl = document.getElementById("flag-hint-line");
const flagActionsEl = document.getElementById("flag-actions");
const attemptsDotsEl = document.getElementById("attempts-dots");
const btnSkip = document.getElementById("btn-skip");
const btnReveal = document.getElementById("btn-reveal");
const btnNext = document.getElementById("btn-next");
const summaryBannerEl = document.getElementById("summary-banner");
const btnShowSummary = document.getElementById("btn-show-summary");

// Explore HUD
const exploreSearchPanelEl = document.getElementById("explore-search-panel");
const exploreSearchInputEl = document.getElementById("explore-search-input");
const exploreSearchResultsEl = document.getElementById("explore-search-results");
const exploreCardEl = document.getElementById("explore-card");
const exploreEmptyEl = document.getElementById("explore-empty");
const exploreDetailsEl = document.getElementById("explore-details");
const exploreFlagFrameEl = document.getElementById("explore-flag-frame");
const exploreFlagImgEl = document.getElementById("explore-flag-img");
const flagLightboxEl = document.getElementById("flag-lightbox");
const flagLightboxImgEl = document.getElementById("flag-lightbox-img");
const exploreKickerEl = document.getElementById("explore-kicker");
const exploreNameEl = document.getElementById("explore-name");
const exploreCapitalEl = document.getElementById("explore-capital");
const exploreRegionEl = document.getElementById("explore-region");
const btnExploreCenter = document.getElementById("btn-explore-center");
const btnExploreClose = document.getElementById("btn-explore-close");

const btnOpenMenu = document.getElementById("btn-open-menu");
const btnHoverNames = document.getElementById("btn-hover-names");
const btnPins = document.getElementById("btn-pins");
const btnSound = document.getElementById("btn-sound");
const iconSoundOn = document.getElementById("icon-sound-on");
const iconSoundOff = document.getElementById("icon-sound-off");
const btnRestart = document.getElementById("btn-restart");
const regionPillsEl = document.getElementById("region-pills");

const btnGlobe = document.getElementById("btn-globe");
const iconProj2d = document.getElementById("icon-proj-2d");
const iconProj3d = document.getElementById("icon-proj-3d");
const labelProjMode = document.getElementById("label-proj-mode");
const btnZoomIn = document.getElementById("btn-zoom-in");
const btnZoomOut = document.getElementById("btn-zoom-out");
const btnZoomReset = document.getElementById("btn-zoom-reset");

const finishModal = document.getElementById("finish-modal");
const finishTitle = document.getElementById("finish-title");
const finishBadge = document.getElementById("finish-badge");
const finishSubtitle = document.getElementById("finish-subtitle");
const finalCorrectEl = document.getElementById("final-correct");
const finalAccuracyEl = document.getElementById("final-accuracy");
const finalStreakEl = document.getElementById("final-streak");
const finalTimeStatEl = document.getElementById("final-time-stat");
const finalTimeEl = document.getElementById("final-time");
const btnPlayAgain = document.getElementById("btn-play-again");
const btnRetryMissed = document.getElementById("btn-retry-missed");
const btnFinishMenu = document.getElementById("btn-finish-menu");
const btnInspectMap = document.getElementById("btn-inspect-map");

const appVersionPill = document.getElementById("app-version-pill");
const btnOpenChangelog = document.getElementById("btn-open-changelog");
const aboutModal = document.getElementById("about-modal");
const aboutVersionBadge = document.getElementById("about-version-badge");
const changelogListEl = document.getElementById("changelog-list");
const btnCloseAbout = document.getElementById("btn-close-about");
const btnCloseAboutFooter = document.getElementById("btn-close-about-footer");

// estado
let allEntries = [];
let entryById = new Map();
let mapCtrl = null;

let toastTimer = null;
let autoAdvanceTimer = null;
let scorePopTimer = null;
let timerInterval = null;
let timerLastTickMs = null;
let preloadedFlagCode = null;
let menuOpen = true;
let menuStep = "mode";
let menuPreset = "standard"; // "standard" | "territories" | "study"
let studyFilter = "all"; // "all" | "countries" | "territories"
let exploreMode = false;
let exploreSelectedId = null;
let lifetimeStats = {};
let modeRecords = {};

const config = { ...DEFAULT_PREFS };
const state = createInitialGameState();

// localStorage
function cleanupLegacyStorage() {
  try {
    for (const key of LEGACY_STORAGE_KEYS) {
      localStorage.removeItem(key);
    }
  } catch {
  }
}

function savePrefs() {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(config));
  } catch {
  }
}

function loadPrefs() {
  const detectedLang = detectBrowserLang();
  config.lang = detectedLang;
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return;
    Object.assign(config, sanitizePrefs(JSON.parse(raw), detectedLang));
  } catch {
  }
}

function saveGameState() {
  if (!state.started) return;
  try {
    const payload = serializePersistableState(state);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
  }
}

function loadSavedGame() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return sanitizeSavedGame(JSON.parse(raw), entryById);
  } catch {
    return null;
  }
}

function loadStats() {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) {
      lifetimeStats = {};
      return;
    }
    lifetimeStats = sanitizeStats(JSON.parse(raw), entryById);
  } catch {
    lifetimeStats = {};
  }
}

function saveStats() {
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(lifetimeStats));
  } catch {
  }
}

function loadRecords() {
  try {
    const raw = localStorage.getItem(RECORDS_KEY);
    if (!raw) {
      modeRecords = {};
      return;
    }
    modeRecords = sanitizeRecords(JSON.parse(raw));
  } catch {
    modeRecords = {};
  }
}

function saveRecords() {
  try {
    localStorage.setItem(RECORDS_KEY, JSON.stringify(modeRecords));
  } catch {
  }
}

function syncCurrentModeRecord() {
  const key = getRecordKey(state);
  if (!key) return;
  const total =
    state.roundTotal ||
    getPool(allEntries, state.scope, state.includeTerritories, state.onlyTerritories).length;
  const accuracy = computeAccuracy(state.totalCorrectClicks, state.totalClicks);
  if (
    updateRecordIfBetter(modeRecords, key, {
      correct: state.correctIds.length,
      total,
      accuracy,
    })
  ) {
    saveRecords();
  }
}

function renderChangelog() {
  const versionText = `v${APP_VERSION}`;
  if (appVersionPill) appVersionPill.textContent = versionText;
  if (aboutVersionBadge) aboutVersionBadge.textContent = versionText;
  if (!changelogListEl) return;

  const lang = config.lang;
  const nodes = CHANGELOG_RELEASES.slice(0, 1).map((rel) => {
    const section = document.createElement("section");
    section.className = "changelog-release";

    const head = document.createElement("div");
    head.className = "changelog-release-head";

    const ver = document.createElement("span");
    ver.className = "changelog-release-ver";
    ver.textContent = `v${rel.version}`;

    const date = document.createElement("span");
    date.className = "changelog-release-date";
    date.textContent = rel.date;

    head.append(ver, date);

    const ul = document.createElement("ul");
    ul.className = "changelog-items";
    const list = rel.items[lang] || rel.items.en;
    for (const line of list) {
      const li = document.createElement("li");
      li.textContent = line;
      ul.appendChild(li);
    }

    section.append(head, ul);
    return section;
  });

  changelogListEl.replaceChildren(...nodes);
}

function openAboutModal() {
  renderChangelog();
  aboutModal.hidden = false;
  focusDialogContainer(aboutModal.querySelector(".modal-card"));
}

function closeAboutModal() {
  if (aboutModal.hidden) return;
  aboutModal.hidden = true;
  if (menuOpen) {
    focusDialogContainer(menuStep === "mode" ? menuStepMode : menuStepSettings);
  }
}

function closeAllLangDropdowns() {
  langDropdowns.forEach((dd) => {
    dd.classList.remove("open");
    const trigger = dd.querySelector(".lang-trigger");
    const menu = dd.querySelector(".lang-menu");
    if (trigger) trigger.setAttribute("aria-expanded", "false");
    if (menu) menu.hidden = true;
  });
}

function applyLanguageUI() {
  applyDomTranslations(config.lang);
  renderChangelog();
  const meta = LANG_META[config.lang] || LANG_META.pt;
  langDropdowns.forEach((dd) => {
    const triggerFlag = dd.querySelector(".lang-trigger .lang-flag");
    const triggerCode = dd.querySelector(".lang-trigger .lang-code");
    if (triggerFlag) triggerFlag.setAttribute("src", `assets/flags/${meta.flag}.svg`);
    if (triggerCode) triggerCode.textContent = meta.code;
    dd.querySelectorAll(".lang-option[data-lang]").forEach((btn) => {
      const active = btn.dataset.lang === config.lang;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", String(active));
    });
  });
  if (allEntries.length > 0) {
    syncMenuControls();
    applyProjectionUI();
    if (state.started || exploreMode) {
      renderUI();
      if (!finishModal.hidden) showFinishModal();
    }
  }
}

// deixa o fundo inerte quando tem modal aberto
function syncBackgroundInert() {
  const modalActive = menuOpen || !finishModal.hidden;
  const targets = [stageEl, hudTopEl, hudBottomLeftEl, hudBottomRightEl];
  for (const el of targets) {
    if (el) el.inert = modalActive;
  }
}

function focusDialogContainer(container) {
  if (!container) return;
  container.focus({ preventScroll: true });
}

// toast / preload
function showToast(text, kind = "info", duration = 2200) {
  clearTimeout(toastTimer);
  toastEl.textContent = text;
  toastEl.className = `feedback-toast ${kind}`;
  toastEl.hidden = false;
  toastTimer = setTimeout(() => {
    toastEl.hidden = true;
  }, duration);
}

function preloadNextFlag() {
  if (state.mode !== "flags" || state.queue.length < 2) return;
  const nextEntry = entryById.get(state.queue[1]);
  if (!nextEntry || !isValidFlagCode(nextEntry.code)) return;
  if (preloadedFlagCode === nextEntry.code) return;
  preloadedFlagCode = nextEntry.code;
  const img = new Image();
  img.src = `assets/flags/${nextEntry.code}.svg`;
}

// cronômetro (pausa quando a aba fica oculta)
function stopTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
  timerLastTickMs = null;
}

function syncTimerNow() {
  if (timerLastTickMs === null) return;
  const now = Date.now();
  const deltaSec = Math.floor((now - timerLastTickMs) / 1000);
  if (deltaSec > 0) {
    state.elapsedSeconds += deltaSec;
    timerLastTickMs += deltaSec * 1000;
    statTimerEl.textContent = formatTime(state.elapsedSeconds);
    if (state.elapsedSeconds % 5 === 0) saveGameState();
  }
}

function startTimerIfEnabled() {
  stopTimer();
  if (exploreMode || !state.timerEnabled || state.finished || menuOpen || document.hidden) return;
  timerLastTickMs = Date.now();
  timerInterval = setInterval(syncTimerNow, 500);
}

function getStudyWeakSpots(filter = studyFilter) {
  const pool = getPool(allEntries, "all", filter !== "countries", filter === "territories");
  return getWeakSpots(lifetimeStats, pool, 25);
}

// sync com o mapa
function syncFullMap(useMenuPreview = false) {
  if (!mapCtrl) return;
  if (!useMenuPreview && exploreMode) {
    mapCtrl.applyAllStates({
      isInScopeFn: () => true,
      correctSet: new Set(),
      missedSet: new Set(),
      pinsVisible: config.pinsVisible,
    });
    mapCtrl.setSelectedId(exploreSelectedId);
    return;
  }

  let scopeConfig = state;
  if (useMenuPreview) {
    if (menuPreset === "study") {
      const weakIds = getStudyWeakSpots(studyFilter).map((w) => w.id);
      scopeConfig = {
        scope: "all",
        includeTerritories: studyFilter !== "countries",
        onlyTerritories: studyFilter === "territories",
        customPoolIds: weakIds.length ? weakIds : null,
      };
    } else if (menuPreset === "territories") {
      scopeConfig = {
        scope: config.scope,
        includeTerritories: true,
        onlyTerritories: true,
        customPoolIds: null,
      };
    } else {
      scopeConfig = {
        scope: config.scope,
        includeTerritories: config.includeTerritories,
        onlyTerritories: false,
        customPoolIds: null,
      };
    }
  }

  mapCtrl.setSelectedId(null);
  mapCtrl.applyAllStates({
    isInScopeFn: (entry) => isEntryInScope(entry, scopeConfig),
    correctSet: new Set(useMenuPreview ? [] : state.correctIds),
    missedSet: new Set(useMenuPreview ? [] : state.missedIds),
    pinsVisible: config.pinsVisible,
  });
}

function getCurrentEntry() {
  if (!state.queue.length) return null;
  return entryById.get(state.queue[0]) || null;
}

// se abrir o menu no meio da animação de acerto, avança de uma vez
function flushPendingAutoAdvance() {
  if (!autoAdvanceTimer) return;
  clearTimeout(autoAdvanceTimer);
  autoAdvanceTimer = null;
  if (state.locked && state.queue.length > 0 && state.correctIds.includes(state.queue[0])) {
    advanceQueue(state);
    saveGameState();
  } else {
    state.locked = false;
  }
}

// menu inicial: modo -> escopo (países/territórios) -> configurações
function setMenuStep(step) {
  closeAllLangDropdowns();
  menuStep = step === "settings" ? "settings" : step === "filter" ? "filter" : "mode";
  menuStepMode.hidden = menuStep !== "mode";
  if (menuStepFilter) menuStepFilter.hidden = menuStep !== "filter";
  menuStepSettings.hidden = menuStep !== "settings";
  if (btnOpenChangelog) btnOpenChangelog.hidden = menuStep !== "mode";
  syncMenuControls();
  const focusTarget =
    menuStep === "mode"
      ? menuStepMode
      : menuStep === "filter"
        ? menuStepFilter
        : menuStepSettings;
  focusDialogContainer(focusTarget);
}

function syncMenuControls() {
  const isTerritoriesPreset = menuPreset === "territories";
  const isStudyPreset = menuPreset === "study";
  const allWeakSpots = getWeakSpots(lifetimeStats, allEntries, 25);
  const studyWeakSpots = isStudyPreset ? getStudyWeakSpots(studyFilter) : allWeakSpots;

  if (studyWeakBadge) {
    studyWeakBadge.textContent = String(allWeakSpots.length);
    studyWeakBadge.classList.toggle("has-weak", allWeakSpots.length > 0);
  }

  // se o escopo escolhido não tem territórios no modo só territórios, volta pra "all"
  if (isTerritoriesPreset && getPool(allEntries, config.scope, true, true).length === 0) {
    config.scope = "all";
  }

  if (menuSectionQuizType) {
    menuSectionQuizType.hidden = !isStudyPreset;
  }
  if (menuQuizTypeGroup) {
    menuQuizTypeGroup.querySelectorAll(".seg-btn[data-quiz-mode]").forEach((btn) => {
      const active = btn.dataset.quizMode === config.mode;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-checked", String(active));
    });
  }

  if (menuSectionStudyScope) {
    menuSectionStudyScope.hidden = !isStudyPreset;
  }
  if (menuStudyScopeGroup) {
    menuStudyScopeGroup.querySelectorAll(".seg-btn[data-study-filter]").forEach((btn) => {
      const active = btn.dataset.studyFilter === studyFilter;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-checked", String(active));
    });
  }

  if (menuSectionWeakSpots) {
    menuSectionWeakSpots.hidden = !isStudyPreset;
  }
  if (isStudyPreset && weakSpotsListEl) {
    if (studyWeakSpots.length === 0) {
      const emptyEl = document.createElement("span");
      emptyEl.className = "weak-spots-empty";
      emptyEl.textContent = t(config.lang, "studyScopeEmpty");
      weakSpotsListEl.replaceChildren(emptyEl);
    } else {
      const chips = studyWeakSpots.slice(0, 12).map((item) => {
        const chip = document.createElement("span");
        chip.className = "weak-spot-chip";
        if (isValidFlagCode(item.entry.code)) {
          const img = document.createElement("img");
          img.src = `assets/flags/${item.entry.code}.svg`;
          img.alt = "";
          chip.appendChild(img);
        }
        const label = document.createElement("span");
        label.textContent = getEntryName(item.entry, config.lang);
        const countEl = document.createElement("span");
        countEl.className = "weak-spot-count";
        countEl.textContent = `${item.errorCount}×`;
        chip.append(label, countEl);
        return chip;
      });
      weakSpotsListEl.replaceChildren(...chips);
    }
  }

  if (menuSectionRegion) {
    menuSectionRegion.hidden = isStudyPreset;
  }
  if (toggleTerritoriesRow) {
    // já escolheu Países / Territórios / Países + Territórios na etapa anterior
    toggleTerritoriesRow.hidden = true;
  }

  menuScopeChips.querySelectorAll(".scope-chip").forEach((btn) => {
    const scopeKey = btn.dataset.scope;
    const emptyInTerritories =
      isTerritoriesPreset && getPool(allEntries, scopeKey, true, true).length === 0;
    btn.hidden = emptyInTerritories;
    const active = scopeKey === config.scope;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-checked", String(active));
  });

  menuAttemptsGroup.querySelectorAll(".seg-btn").forEach((btn) => {
    const active = Number(btn.dataset.attempts) === config.maxAttempts;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-checked", String(active));
  });

  optTerritories.checked = config.includeTerritories;
  optPins.checked = config.pinsVisible;
  optTimer.checked = config.timerEnabled;
  optSound.checked = config.soundEnabled;

  // no modo países não faz sentido mostrar nome no hover ou ao errar
  const isCountriesMode = config.mode === "countries";
  menuSectionHelps.hidden = isCountriesMode;
  toggleHoverCard.hidden = isCountriesMode;
  toggleWrongNameCard.hidden = isCountriesMode;
  optHoverNames.checked = !isCountriesMode && config.showHoverNames;
  optWrongName.checked = !isCountriesMode && config.showWrongName;

  const lang = config.lang;
  const meta = getModeMeta(config.mode, lang);
  if (filterModeTitle) {
    filterModeTitle.textContent = meta.label;
  }
  let count;
  if (isStudyPreset) {
    count = studyWeakSpots.length;
    settingsModeTitle.textContent = t(lang, "modeStudyName");
    settingsModeSubtitle.textContent = t(lang, "studySubtitle");
    menuCountBadge.textContent = `${count} ${meta.unit}`;
  } else if (isTerritoriesPreset) {
    count = getPool(allEntries, config.scope, true, true).length;
    settingsModeTitle.textContent = `${meta.label} · ${t(lang, "subTerritories")}`;
    settingsModeSubtitle.textContent = t(lang, "territoriesSubtitle");
    menuCountBadge.textContent = `${count} ${t(lang, "territoriesUnit")}`;
  } else {
    count = getPool(allEntries, config.scope, config.includeTerritories, false).length;
    const filterLabel = config.includeTerritories
      ? t(lang, "subAll")
      : config.mode === "countries"
        ? null
        : t(lang, "subCountries");
    settingsModeTitle.textContent = filterLabel ? `${meta.label} · ${filterLabel}` : meta.label;
    settingsModeSubtitle.textContent = meta.subtitle;
    menuCountBadge.textContent = `${count} ${meta.unit}`;
  }
  btnStartQuiz.textContent = t(lang, "startBtn", { count });
  btnStartQuiz.disabled = count === 0;

  const resumeSource = state.started && !state.finished ? state : loadSavedGame();
  if (resumeSource && resumeSource.queue && resumeSource.queue.length > 0) {
    const done = resumeSource.correctIds.length;
    const total = resumeSource.roundTotal || resumeSource.queue.length + done + resumeSource.missedIds.length;
    const savedMeta = getModeMeta(resumeSource.mode, lang);
    const savedLabel = resumeSource.studyMode
      ? t(lang, "studyLabel")
      : resumeSource.onlyTerritories
        ? t(lang, "modeTerritoriesName")
        : savedMeta.label;
    btnResumeSaved.textContent = t(lang, "resumeBtn", { mode: savedLabel, done, total });
    modeResumeFooter.hidden = false;
  } else {
    modeResumeFooter.hidden = true;
  }

  if (menuOpen && mapCtrl) {
    syncFullMap(true);
  }
}

function openStartMenu(step = "mode") {
  flushPendingAutoAdvance();
  menuOpen = true;
  stopTimer();
  hideTooltip();
  hideExploreSearchResults();
  finishModal.hidden = true;
  aboutModal.hidden = true;
  appEl.classList.add("menu-open");
  startOverlay.hidden = false;
  syncBackgroundInert();
  setMenuStep(step);
}

function closeStartMenu() {
  menuOpen = false;
  appEl.classList.remove("menu-open");
  startOverlay.hidden = true;
  applyHoverNamesUI();
  syncFullMap(false);
  renderUI();
  syncBackgroundInert();
  startTimerIfEnabled();
}

function hideExploreSearchResults() {
  if (!exploreSearchResultsEl) return;
  exploreSearchResultsEl.hidden = true;
  exploreSearchResultsEl.replaceChildren();
}

function renderExploreSearchResults() {
  if (!exploreMode || !exploreSearchInputEl || !exploreSearchResultsEl) return;
  const query = exploreSearchInputEl.value.trim();
  if (!query) {
    hideExploreSearchResults();
    return;
  }

  const lang = config.lang;
  const matches = searchEntries(allEntries, query, lang, 8);
  if (matches.length === 0) {
    const empty = document.createElement("div");
    empty.className = "explore-search-empty";
    empty.textContent = t(lang, "exploreNoResults");
    exploreSearchResultsEl.replaceChildren(empty);
    exploreSearchResultsEl.hidden = false;
    return;
  }

  const nodes = matches.map((entry) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "explore-search-item";
    btn.setAttribute("role", "option");
    btn.dataset.entryId = entry.id;

    if (isValidFlagCode(entry.code)) {
      const img = document.createElement("img");
      img.className = "explore-search-flag";
      img.src = `assets/flags/${entry.code}.svg`;
      img.alt = "";
      btn.appendChild(img);
    }

    const copy = document.createElement("span");
    copy.className = "explore-search-copy";

    const nameEl = document.createElement("span");
    nameEl.className = "explore-search-name";
    nameEl.textContent = getEntryName(entry, lang);

    const subEl = document.createElement("span");
    subEl.className = "explore-search-sub";
    subEl.textContent = `${getEntryCapital(entry, lang)} • ${getScopeLabel(entry.continent, lang)}`;

    copy.append(nameEl, subEl);
    btn.appendChild(copy);
    return btn;
  });

  exploreSearchResultsEl.replaceChildren(...nodes);
  exploreSearchResultsEl.hidden = false;
}

function selectExploreEntry(entryId, { fly = false } = {}) {
  const entry = entryId ? entryById.get(entryId) || null : null;
  exploreSelectedId = entry ? entry.id : null;
  if (mapCtrl) {
    mapCtrl.setSelectedId(exploreSelectedId);
    if (fly && entry) {
      const targetZoom = entry.pin
        ? Math.max(mapCtrl.getZoomK(), 5.2)
        : Math.max(mapCtrl.getZoomK(), 3.2);
      mapCtrl.flyToCoords(entry.coords[0], entry.coords[1], targetZoom, 620);
    }
  }
  renderUI();
}

function enterExploreMode() {
  clearTimeout(autoAdvanceTimer);
  autoAdvanceTimer = null;
  stopTimer();
  exploreMode = true;
  exploreSelectedId = null;
  if (exploreSearchInputEl) exploreSearchInputEl.value = "";
  hideExploreSearchResults();

  finishModal.hidden = true;
  if (mapCtrl) {
    mapCtrl.clearAllFlashes();
    mapCtrl.clearBeacon();
    mapCtrl.setSelectedId(null);
  }
  closeStartMenu();
  if (mapCtrl) mapCtrl.flyToRegion("world");
}

function exitExploreMode() {
  exploreMode = false;
  exploreSelectedId = null;
  hideExploreSearchResults();
  if (mapCtrl) mapCtrl.setSelectedId(null);
  appEl.classList.remove("explore-mode");
}

function startQuizFromMenu() {
  exitExploreMode();
  savePrefs();
  if (menuPreset === "study") {
    const weakIds = getStudyWeakSpots(studyFilter).map((w) => w.id);
    if (!weakIds.length) {
      showToast(t(config.lang, "studyScopeEmpty"), "info", 2400);
      return;
    }
    startNewQuiz(
      {
        mode: config.mode,
        scope: "all",
        includeTerritories: studyFilter !== "countries",
        onlyTerritories: studyFilter === "territories",
        studyMode: true,
        showWrongName: config.showWrongName,
        maxAttempts: config.maxAttempts,
        timerEnabled: config.timerEnabled,
      },
      weakIds
    );
    closeStartMenu();
    return;
  }

  const onlyTerritories = menuPreset === "territories";
  startNewQuiz({
    mode: config.mode,
    scope: config.scope,
    includeTerritories: onlyTerritories ? true : config.includeTerritories,
    onlyTerritories,
    studyMode: false,
    showWrongName: config.showWrongName,
    maxAttempts: config.maxAttempts,
    timerEnabled: config.timerEnabled,
  });
  closeStartMenu();
}

function resumeExistingGame() {
  exitExploreMode();
  if (state.started && !state.finished) {
    applyPinsUI();
    applySoundUI();
    closeStartMenu();
    return;
  }
  const saved = loadSavedGame();
  if (!saved) {
    startQuizFromMenu();
    return;
  }
  restoreGameState(saved);
  closeStartMenu();
}

// tooltip / hover
function showTooltip(event, text, flagCode) {
  const nodes = [];
  if (flagCode && isValidFlagCode(flagCode)) {
    const img = document.createElement("img");
    img.src = `assets/flags/${flagCode}.svg`;
    img.alt = "";
    nodes.push(img);
  }
  const span = document.createElement("span");
  span.textContent = text;
  nodes.push(span);
  tooltipEl.replaceChildren(...nodes);
  tooltipEl.hidden = false;
  moveTooltip(event);
}

function moveTooltip(event) {
  if (tooltipEl.hidden) return;
  const x = Math.min(event.clientX, window.innerWidth - 250);
  const y = Math.max(24, Math.min(event.clientY, window.innerHeight - 24));
  // transform em vez de left/top pra não recalcular layout
  tooltipEl.style.transform = `translate3d(${x + 12}px, ${y}px, 0) translateY(-50%)`;
}

function hideTooltip() {
  tooltipEl.hidden = true;
}

function handleNonPlayableHover(event, rawName, entering) {
  if (menuOpen || !finishModal.hidden) return;
  if (!entering) {
    hideTooltip();
    return;
  }
  if (!exploreMode && state.mode === "countries") {
    hideTooltip();
    return;
  }
  const label =
    rawName === "Antarctica"
      ? t(config.lang, "nonPlayableAntarctica")
      : rawName || t(config.lang, "nonPlayableFallback");
  showTooltip(event, label, null);
}

function handleCountryHover(event, entryId, entering) {
  if (menuOpen || !finishModal.hidden) return;
  const entry = entryById.get(entryId);
  if (!entry) return;

  if (exploreMode) {
    mapCtrl.setCountryHover(entryId, entering);
    if (!entering) {
      hideTooltip();
      return;
    }
    showTooltip(event, formatEntryWithParent(entry, entryById, config.lang), entry.code);
    return;
  }

  const inScope = isEntryInScope(entry, state);
  mapCtrl.setCountryHover(entryId, entering && inScope);

  if (!entering) {
    hideTooltip();
    return;
  }

  const lang = config.lang;
  const name = getEntryName(entry, lang);
  const displayName = formatEntryWithParent(entry, entryById, lang);
  const capital = getEntryCapital(entry, lang);
  const isAnswered = state.correctIds.includes(entryId) || state.missedIds.includes(entryId);
  if (isAnswered || state.finished) {
    const label = state.mode === "capitals" ? `${displayName} • ${capital}` : displayName;
    showTooltip(event, label, entry.code);
  } else if (!inScope) {
    if (state.mode === "countries" || state.customPoolIds) {
      hideTooltip();
    } else {
      const reason =
        state.onlyTerritories && !entry.territory
          ? t(lang, "tooltipNotTerritoryOut", { name })
          : entry.territory && !state.includeTerritories
            ? t(lang, "tooltipTerritoryOut", { name })
            : t(lang, "tooltipRegionOut", { name });
      showTooltip(event, reason, entry.code);
    }
  } else if (config.showHoverNames && state.mode !== "countries") {
    showTooltip(event, displayName, null);
  } else {
    hideTooltip();
  }
}

// jogo
function startNewQuiz(options = {}, customIds = null) {
  clearTimeout(autoAdvanceTimer);
  autoAdvanceTimer = null;
  stopTimer();
  preloadedFlagCode = null;

  startRound(state, allEntries, entryById, options, customIds);

  finishModal.hidden = true;
  mapCtrl.clearAllFlashes();
  mapCtrl.clearBeacon();
  applyHoverNamesUI();
  syncFullMap(false);
  renderUI();
  syncBackgroundInert();
  saveGameState();
  startTimerIfEnabled();
  mapCtrl.flyToRegion(SCOPE_TO_REGION[state.scope] || "world");
}

function restoreGameState(saved) {
  clearTimeout(autoAdvanceTimer);
  autoAdvanceTimer = null;
  stopTimer();
  preloadedFlagCode = null;

  Object.assign(state, saved);

  finishModal.hidden = true;
  mapCtrl.clearAllFlashes();
  mapCtrl.clearBeacon();
  applyHoverNamesUI();
  syncFullMap(false);
  renderUI();
  if (state.revealedCurrent && getCurrentEntry()) {
    mapCtrl.showBeaconOn(getCurrentEntry());
  }
  mapCtrl.flyToRegion(SCOPE_TO_REGION[state.scope] || "world");
}

function triggerRevealCurrent(customToast = null) {
  const target = getCurrentEntry();
  if (!revealCurrentEntry(state, target)) return;

  recordAttemptStat(lifetimeStats, target.id, "missed");
  saveStats();

  mapCtrl.setCountryResult(target.id, "missed");
  mapCtrl.showBeaconOn(target);

  const targetZoom = target.pin
    ? Math.max(mapCtrl.getZoomK(), 5.2)
    : Math.max(mapCtrl.getZoomK(), 2.8);
  mapCtrl.flyToCoords(target.coords[0], target.coords[1], targetZoom, 680);

  const lang = config.lang;
  showToast(
    customToast ||
      t(lang, "toastRevealed", {
        answer: formatAnswerLabel(target, state.mode, lang, entryById),
        continent: getScopeLabel(target.continent, lang),
      }),
    "info",
    3200
  );
  renderUI();
  saveGameState();
}

function advanceToNext() {
  clearTimeout(autoAdvanceTimer);
  autoAdvanceTimer = null;
  mapCtrl.clearBeacon();

  const wasRevealed = state.revealedCurrent;
  const { advanced, finished } = advanceQueue(state);
  if (!advanced) return;

  if (wasRevealed) {
    mapCtrl.flyToRegion(SCOPE_TO_REGION[state.scope] || "world");
  }

  if (finished) {
    syncCurrentModeRecord();
    stopTimer();
    playTone("complete", config.soundEnabled);
    renderUI();
    showFinishModal();
  } else {
    renderUI();
  }
  saveGameState();
}

function handleCountryClick(clickedId) {
  if (menuOpen || !finishModal.hidden) return;
  if (exploreMode) {
    selectExploreEntry(clickedId);
    return;
  }
  const result = evaluateCountryClick(state, entryById, clickedId, config.lang);

  switch (result.outcome) {
    case "ignored":
      return;
    case "out-of-scope":
    case "reminder-revealed":
    case "already-answered":
      showToast(result.message, "info", 1900);
      return;
    case "advance-revealed":
      advanceToNext();
      return;
    case "correct":
      recordAttemptStat(lifetimeStats, result.target.id, "correct");
      saveStats();
      syncCurrentModeRecord();
      playTone("correct", config.soundEnabled);
      mapCtrl.setCountryResult(result.target.id, "correct");
      renderUI(true);
      showToast(result.message, "correct", 1300);
      saveGameState();
      autoAdvanceTimer = setTimeout(() => {
        autoAdvanceTimer = null;
        advanceToNext();
      }, 650);
      return;
    case "wrong-retry":
    case "wrong-exhausted": {
      const targetId = result.target ? result.target.id : getCurrentEntry()?.id;
      if (targetId) {
        recordAttemptStat(
          lifetimeStats,
          targetId,
          result.outcome === "wrong-exhausted" ? "missed" : "wrong"
        );
        saveStats();
      }
      playTone("wrong", config.soundEnabled);
      mapCtrl.flashWrong(clickedId);
      flagCardInnerEl.classList.remove("shake");
      void flagCardInnerEl.offsetWidth;
      flagCardInnerEl.classList.add("shake");
      if (flagFrameEl && !flagFrameEl.hidden) {
        flagFrameEl.classList.remove("flag-shake");
        void flagFrameEl.offsetWidth;
        flagFrameEl.classList.add("flag-shake");
      }

      if (result.outcome === "wrong-exhausted") {
        mapCtrl.setCountryResult(result.target.id, "missed");
        mapCtrl.showBeaconOn(result.target);
        const targetZoom = result.target.pin
          ? Math.max(mapCtrl.getZoomK(), 5.2)
          : Math.max(mapCtrl.getZoomK(), 2.8);
        mapCtrl.flyToCoords(result.target.coords[0], result.target.coords[1], targetZoom, 680);
        showToast(result.message, "info", 3200);
      } else {
        showToast(result.message, "wrong", 2200);
      }
      renderUI();
      saveGameState();
      return;
    }
  }
}

// HUD
function renderAttemptsIndicator() {
  const nodes = [];
  if (state.maxAttempts === 0) {
    const inf = document.createElement("span");
    inf.className = "attempts-infinity";
    inf.title = t(config.lang, "attemptsUnlimited");
    inf.textContent = "∞";
    nodes.push(inf);
  } else {
    for (let i = 0; i < state.maxAttempts; i++) {
      const dot = document.createElement("span");
      dot.className = "attempt-dot";
      if (i >= state.maxAttempts - state.attemptsUsed) {
        dot.classList.add("used");
      }
      nodes.push(dot);
    }
  }
  attemptsDotsEl.replaceChildren(...nodes);
}

function renderUI(animateScore = false) {
  const lang = config.lang;

  appEl.classList.toggle("explore-mode", exploreMode);
  scoreHeroEl.hidden = exploreMode;
  exploreSearchPanelEl.hidden = !exploreMode;
  btnSound.hidden = exploreMode;
  btnRestart.hidden = exploreMode;
  btnHoverNames.hidden = exploreMode || state.mode === "countries";

  if (exploreMode) {
    flagCardEl.hidden = true;
    summaryBannerEl.hidden = true;
    exploreCardEl.hidden = false;
    scopeSubtitleEl.textContent = t(lang, "exploreSubtitle", { count: allEntries.length });

    const selected = exploreSelectedId ? entryById.get(exploreSelectedId) || null : null;
    if (!selected) {
      exploreEmptyEl.hidden = false;
      exploreDetailsEl.hidden = true;
    } else {
      exploreEmptyEl.hidden = true;
      exploreDetailsEl.hidden = false;
      if (isValidFlagCode(selected.code)) {
        const flagUrl = `assets/flags/${selected.code}.svg`;
        if (exploreFlagImgEl.getAttribute("src") !== flagUrl) {
          exploreFlagImgEl.setAttribute("src", flagUrl);
        }
      }
      exploreKickerEl.textContent = selected.territory
        ? t(lang, "kickerTerritory")
        : t(lang, "kickerCountry");
      exploreNameEl.textContent = getEntryName(selected, lang);
      exploreCapitalEl.textContent = getEntryCapital(selected, lang);
      exploreRegionEl.textContent = getScopeLabel(selected.continent, lang);
    }

    if (!exploreSearchResultsEl.hidden) {
      renderExploreSearchResults();
    }
    return;
  }

  exploreCardEl.hidden = true;

  const scopedTotal =
    state.roundTotal ||
    getPool(allEntries, state.scope, state.includeTerritories, state.onlyTerritories).length;
  const correctCount = state.correctIds.length;
  const missedCount = state.missedIds.length;
  const remaining = Math.max(0, scopedTotal - correctCount - missedCount);

  scoreCorrectEl.textContent = String(correctCount);
  scoreTotalEl.textContent = `/ ${scopedTotal}`;

  if (animateScore) {
    clearTimeout(scorePopTimer);
    scoreCorrectEl.classList.remove("pop");
    void scoreCorrectEl.offsetWidth;
    scoreCorrectEl.classList.add("pop");
    scorePopTimer = setTimeout(() => {
      scoreCorrectEl.classList.remove("pop");
      scorePopTimer = null;
    }, 220);
  }

  const correctPct = scopedTotal ? (correctCount / scopedTotal) * 100 : 0;
  const missedPct = scopedTotal ? (missedCount / scopedTotal) * 100 : 0;
  progressCorrectEl.style.width = `${correctPct.toFixed(2)}%`;
  progressMissedEl.style.width = `${missedPct.toFixed(2)}%`;

  statRemainingEl.textContent = String(remaining);
  statStreakEl.textContent = String(state.streak);
  statAccuracyEl.textContent = `${computeAccuracy(state.totalCorrectClicks, state.totalClicks)}%`;

  timerSepEl.hidden = !state.timerEnabled;
  statTimerWrapEl.hidden = !state.timerEnabled;
  statTimerEl.textContent = formatTime(state.elapsedSeconds);

  if (scoreRecordEl && statRecordEl) {
    const recKey = getRecordKey(state);
    const rec = recKey ? modeRecords[recKey] : null;
    if (rec) {
      statRecordEl.textContent = `${rec.correct}/${rec.total} • ${rec.accuracy}%`;
      scoreRecordEl.hidden = false;
    } else {
      scoreRecordEl.hidden = true;
    }
  }

  const modeMeta = getModeMeta(state.mode, lang);
  if (state.studyMode) {
    scopeSubtitleEl.textContent = `${t(lang, "studyLabel")} • ${modeMeta.label} (${scopedTotal})`;
  } else if (state.customPoolIds) {
    scopeSubtitleEl.textContent = `${modeMeta.label} • ${t(lang, "revisionLabel")} (${scopedTotal})`;
  } else if (state.onlyTerritories) {
    const scopeName = getScopeLabel(state.scope, lang);
    const suffix = state.scope === "all" ? modeMeta.label : `${modeMeta.label} · ${scopeName}`;
    scopeSubtitleEl.textContent = `${t(lang, "modeTerritoriesName")} • ${suffix} (${scopedTotal})`;
  } else {
    const scopeName = getScopeLabel(state.scope, lang);
    scopeSubtitleEl.textContent = `${modeMeta.label} • ${scopeName} (${scopedTotal})`;
  }

  const current = getCurrentEntry();
  if (!current || state.finished) {
    flagCardEl.hidden = true;
    summaryBannerEl.hidden = !(state.finished && finishModal.hidden);
    return;
  }

  summaryBannerEl.hidden = true;
  flagCardEl.hidden = false;
  renderAttemptsIndicator();

  const currentName = getEntryName(current, lang);
  const currentCapital = getEntryCapital(current, lang);

  const shouldShowFlag = state.mode === "flags" || state.revealedCurrent;
  flagFrameEl.hidden = !shouldShowFlag;
  if (shouldShowFlag && isValidFlagCode(current.code)) {
    const flagUrl = `assets/flags/${current.code}.svg`;
    if (flagImgEl.getAttribute("src") !== flagUrl) {
      flagImgEl.setAttribute("src", flagUrl);
    }
  }
  if (state.mode === "flags") {
    preloadNextFlag();
  }

  if (state.mode === "flags") {
    promptTextBoxEl.hidden = true;
  } else if (state.mode === "capitals") {
    promptTextBoxEl.hidden = false;
    promptKickerEl.textContent = t(lang, "kickerCapital");
    promptTargetTextEl.textContent = currentCapital;
  } else {
    promptTextBoxEl.hidden = false;
    promptKickerEl.textContent = current.territory
      ? t(lang, "kickerTerritory")
      : t(lang, "kickerCountry");
    promptTargetTextEl.textContent = currentName;
  }

  if (state.revealedCurrent) {
    flagPromptEl.textContent =
      state.mode === "capitals"
        ? t(lang, "revealedCapitalLabel", { name: currentName })
        : currentName;
    const revChip = document.createElement("span");
    revChip.className = "flag-hint-line revealed";
    revChip.textContent = t(lang, "revealedHint", {
      continent: getScopeLabel(current.continent, lang),
    });
    flagHintLineEl.replaceChildren(revChip);
    flagHintLineEl.hidden = false;
    flagActionsEl.hidden = false;
    btnSkip.hidden = true;
    btnReveal.hidden = true;
    btnNext.hidden = false;
  } else {
    if (state.mode === "flags") {
      flagPromptEl.textContent = current.territory
        ? t(lang, "promptFlagTerritory")
        : t(lang, "promptFlagCountry");
    } else if (state.mode === "capitals") {
      flagPromptEl.textContent = current.territory
        ? t(lang, "promptCapitalTerritory")
        : t(lang, "promptCapitalCountry");
    } else {
      flagPromptEl.textContent = current.territory
        ? t(lang, "promptTerritory")
        : t(lang, "promptCountry");
    }

    flagHintLineEl.replaceChildren();
    flagHintLineEl.hidden = true;

    const canManualReveal = state.maxAttempts === 0;
    const canSkip = state.queue.length > 1;
    flagActionsEl.hidden = false;
    btnSkip.hidden = false;
    btnSkip.disabled = !canSkip;
    btnSkip.title = canSkip ? t(lang, "btnSkipTitle") : t(lang, "btnSkipLastTitle");
    btnReveal.hidden = !canManualReveal;
    btnNext.hidden = true;
  }
}

function showFinishModal() {
  const lang = config.lang;
  const total = state.correctIds.length + state.missedIds.length;
  const acc = computeAccuracy(state.totalCorrectClicks, state.totalClicks);
  const modeMeta = getModeMeta(state.mode, lang);

  finishBadge.textContent = state.customPoolIds
    ? `${modeMeta.label} • ${t(lang, "revisionLower")}`
    : modeMeta.label;
  finalCorrectEl.textContent = `${state.correctIds.length}/${total}`;
  finalAccuracyEl.textContent = `${acc}%`;
  finalStreakEl.textContent = String(state.bestStreak);

  finalTimeStatEl.hidden = !state.timerEnabled;
  if (state.timerEnabled) {
    finalTimeEl.textContent = formatTime(state.elapsedSeconds);
  }

  if (state.correctIds.length === total) {
    finishTitle.textContent = t(lang, "finishPerfectTitle");
    finishSubtitle.textContent = t(lang, "finishPerfectSub", {
      mode: modeMeta.label.toLowerCase(),
    });
  } else {
    const scopeText = state.customPoolIds
      ? t(lang, "finishScopeRevision")
      : state.scope === "all"
      ? t(lang, "finishScopeAll")
      : getScopeInPhrase(state.scope, lang);
    finishTitle.textContent = t(lang, "gameOverText");
    finishSubtitle.textContent = t(lang, "finishSub", {
      correct: state.correctIds.length,
      total,
      unit: modeMeta.unit,
      scopeText,
    });
  }

  btnRetryMissed.hidden = state.missedIds.length === 0;
  summaryBannerEl.hidden = true;
  finishModal.hidden = false;
  syncBackgroundInert();
  focusDialogContainer(finishModal.querySelector(".modal-card"));
}

function hideFinishModalToInspect() {
  finishModal.hidden = true;
  summaryBannerEl.hidden = !state.finished;
  syncBackgroundInert();
}

function applySoundUI() {
  btnSound.setAttribute("aria-pressed", String(config.soundEnabled));
  iconSoundOn.toggleAttribute("hidden", !config.soundEnabled);
  iconSoundOff.toggleAttribute("hidden", config.soundEnabled);
  optSound.checked = config.soundEnabled;
}

function applyPinsUI() {
  btnPins.setAttribute("aria-pressed", String(config.pinsVisible));
  optPins.checked = config.pinsVisible;
  if (mapCtrl) mapCtrl.setPinsVisible(config.pinsVisible);
}

function applyProjectionUI() {
  const isGlobe = config.projectionMode === "globe";
  if (btnGlobe) {
    btnGlobe.setAttribute("aria-pressed", String(!isGlobe));
    btnGlobe.setAttribute(
      "title",
      t(config.lang, isGlobe ? "btnFlatTitle" : "btnGlobeTitle")
    );
  }
  if (iconProj2d) iconProj2d.hidden = !isGlobe;
  if (iconProj3d) iconProj3d.hidden = isGlobe;
  if (labelProjMode) labelProjMode.textContent = isGlobe ? "2D" : "3D";
  if (mapCtrl) mapCtrl.setProjectionMode(config.projectionMode);
}

function toggleProjectionMode() {
  config.projectionMode = config.projectionMode === "globe" ? "flat" : "globe";
  applyProjectionUI();
  savePrefs();
  showToast(
    t(config.lang, config.projectionMode === "globe" ? "toastGlobeOn" : "toastGlobeOff"),
    "info",
    1700
  );
}

function applyHoverNamesUI() {
  const hiddenForMode = exploreMode || state.mode === "countries";
  btnHoverNames.hidden = hiddenForMode;
  btnHoverNames.setAttribute("aria-pressed", String(config.showHoverNames));
  optHoverNames.checked = config.mode !== "countries" && config.showHoverNames;
  if (!config.showHoverNames || hiddenForMode) hideTooltip();
}

// eventos
function bindEvents() {
  langDropdowns.forEach((dd) => {
    const trigger = dd.querySelector(".lang-trigger");
    const menu = dd.querySelector(".lang-menu");
    if (!trigger || !menu) return;

    trigger.addEventListener("click", (event) => {
      event.stopPropagation();
      const willOpen = menu.hidden;
      closeAllLangDropdowns();
      if (willOpen) {
        dd.classList.add("open");
        trigger.setAttribute("aria-expanded", "true");
        menu.hidden = false;
      }
    });

    menu.addEventListener("click", (event) => {
      const btn = event.target.closest(".lang-option[data-lang]");
      if (!btn) return;
      const nextLang = normalizeLang(btn.dataset.lang);
      closeAllLangDropdowns();
      if (!nextLang || nextLang === config.lang) return;
      config.lang = nextLang;
      savePrefs();
      applyLanguageUI();
    });
  });

  document.addEventListener("click", (event) => {
    if (!event.target.closest(".lang-dropdown")) {
      closeAllLangDropdowns();
    }
    if (!event.target.closest("#explore-search-panel")) {
      hideExploreSearchResults();
    }
  });

  menuModeGrid.addEventListener("click", (event) => {
    const btn = event.target.closest(".mode-row[data-mode]");
    if (!btn) return;
    config.mode = btn.dataset.mode;
    savePrefs();
    setMenuStep("filter");
  });

  if (menuFilterList) {
    menuFilterList.addEventListener("click", (event) => {
      const btn = event.target.closest(".mode-row[data-filter]");
      if (!btn) return;
      const filter = btn.dataset.filter;
      if (filter === "territories") {
        menuPreset = "territories";
        config.includeTerritories = true;
      } else if (filter === "all") {
        menuPreset = "standard";
        config.includeTerritories = true;
      } else {
        menuPreset = "standard";
        config.includeTerritories = false;
      }
      savePrefs();
      setMenuStep("settings");
    });
  }

  if (btnBackFilter) btnBackFilter.addEventListener("click", () => setMenuStep("mode"));
  if (btnBackFilterFooter) btnBackFilterFooter.addEventListener("click", () => setMenuStep("mode"));

  if (btnStartStudy) {
    btnStartStudy.addEventListener("click", () => {
      const weakSpots = getWeakSpots(lifetimeStats, allEntries, 25);
      if (!weakSpots.length) {
        showToast(t(config.lang, "toastStudyEmpty"), "info", 2800);
        return;
      }
      menuPreset = "study";
      setMenuStep("settings");
    });
  }

  if (menuQuizTypeGroup) {
    menuQuizTypeGroup.addEventListener("click", (event) => {
      const btn = event.target.closest(".seg-btn[data-quiz-mode]");
      if (!btn) return;
      config.mode = btn.dataset.quizMode;
      savePrefs();
      syncMenuControls();
    });
  }

  if (menuStudyScopeGroup) {
    menuStudyScopeGroup.addEventListener("click", (event) => {
      const btn = event.target.closest(".seg-btn[data-study-filter]");
      if (!btn) return;
      studyFilter = btn.dataset.studyFilter;
      syncMenuControls();
    });
  }

  if (btnClearStats) {
    btnClearStats.addEventListener("click", () => {
      lifetimeStats = {};
      saveStats();
      showToast(t(config.lang, "toastStatsCleared"), "info", 1800);
      setMenuStep("mode");
    });
  }

  btnStartExplore.addEventListener("click", enterExploreMode);

  exploreSearchInputEl.addEventListener("input", renderExploreSearchResults);
  exploreSearchInputEl.addEventListener("focus", () => {
    if (exploreSearchInputEl.value.trim()) renderExploreSearchResults();
  });
  exploreSearchInputEl.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      hideExploreSearchResults();
      exploreSearchInputEl.blur();
    } else if (event.key === "Enter") {
      const first = exploreSearchResultsEl.querySelector(".explore-search-item[data-entry-id]");
      if (first) {
        event.preventDefault();
        selectExploreEntry(first.dataset.entryId, { fly: true });
        exploreSearchInputEl.value = "";
        hideExploreSearchResults();
        exploreSearchInputEl.blur();
      }
    }
  });

  exploreSearchResultsEl.addEventListener("click", (event) => {
    const item = event.target.closest(".explore-search-item[data-entry-id]");
    if (!item) return;
    selectExploreEntry(item.dataset.entryId, { fly: true });
    exploreSearchInputEl.value = "";
    hideExploreSearchResults();
  });

  btnExploreCenter.addEventListener("click", () => {
    if (!exploreSelectedId) return;
    selectExploreEntry(exploreSelectedId, { fly: true });
  });

  btnExploreClose.addEventListener("click", () => {
    selectExploreEntry(null);
  });

  const goBackFromSettings = () => setMenuStep(menuPreset === "study" ? "mode" : "filter");
  btnBackModes.addEventListener("click", goBackFromSettings);
  btnBackModesFooter.addEventListener("click", goBackFromSettings);

  menuScopeChips.addEventListener("click", (event) => {
    const btn = event.target.closest(".scope-chip[data-scope]");
    if (!btn) return;
    config.scope = btn.dataset.scope;
    savePrefs();
    syncMenuControls();
  });

  menuAttemptsGroup.addEventListener("click", (event) => {
    const btn = event.target.closest(".seg-btn[data-attempts]");
    if (!btn) return;
    config.maxAttempts = Number(btn.dataset.attempts);
    savePrefs();
    syncMenuControls();
  });

  optTerritories.addEventListener("change", () => {
    config.includeTerritories = optTerritories.checked;
    savePrefs();
    syncMenuControls();
  });

  optWrongName.addEventListener("change", () => {
    config.showWrongName = optWrongName.checked;
    savePrefs();
  });

  optPins.addEventListener("change", () => {
    config.pinsVisible = optPins.checked;
    applyPinsUI();
    savePrefs();
  });

  optTimer.addEventListener("change", () => {
    config.timerEnabled = optTimer.checked;
    savePrefs();
  });

  optHoverNames.addEventListener("change", () => {
    if (config.mode === "countries") return;
    config.showHoverNames = optHoverNames.checked;
    applyHoverNamesUI();
    savePrefs();
  });

  optSound.addEventListener("change", () => {
    config.soundEnabled = optSound.checked;
    applySoundUI();
    savePrefs();
  });

  btnStartQuiz.addEventListener("click", startQuizFromMenu);
  btnResumeSaved.addEventListener("click", resumeExistingGame);

  btnOpenChangelog.addEventListener("click", openAboutModal);
  btnCloseAbout.addEventListener("click", closeAboutModal);
  btnCloseAboutFooter.addEventListener("click", closeAboutModal);
  aboutModal.addEventListener("click", (event) => {
    if (event.target === aboutModal) closeAboutModal();
  });

  btnOpenMenu.addEventListener("click", () => openStartMenu("mode"));

  function triggerSkipCurrent() {
    if (!skipCurrentEntry(state)) return;
    renderUI();
    saveGameState();
    showToast(t(config.lang, "toastSkipped"), "info", 1400);
  }

  btnSkip.addEventListener("click", triggerSkipCurrent);

  btnReveal.addEventListener("click", () => {
    if (state.maxAttempts !== 0) return;
    triggerRevealCurrent();
  });

  btnNext.addEventListener("click", () => {
    if (!state.revealedCurrent) return;
    advanceToNext();
  });

  btnShowSummary.addEventListener("click", () => {
    if (state.finished) showFinishModal();
  });

  btnHoverNames.addEventListener("click", () => {
    if (state.mode === "countries") return;
    config.showHoverNames = !config.showHoverNames;
    applyHoverNamesUI();
    savePrefs();
    showToast(
      t(config.lang, config.showHoverNames ? "toastHoverOn" : "toastHoverOff"),
      "info",
      1500
    );
  });

  btnPins.addEventListener("click", () => {
    config.pinsVisible = !config.pinsVisible;
    applyPinsUI();
    savePrefs();
  });

  btnSound.addEventListener("click", () => {
    config.soundEnabled = !config.soundEnabled;
    applySoundUI();
    savePrefs();
  });

  btnRestart.addEventListener("click", () => {
    // no modo estudo ou revisão, reinicia com os pontos fracos / que errou
    let keepPool = state.customPoolIds ? state.customPoolIds.slice() : null;
    if (state.studyMode) {
      const activeFilter = state.onlyTerritories
        ? "territories"
        : state.includeTerritories
          ? "all"
          : "countries";
      const refreshed = getStudyWeakSpots(activeFilter).map((w) => w.id);
      if (refreshed.length) keepPool = refreshed;
    }
    startNewQuiz({}, keepPool);
    showToast(
      t(config.lang, keepPool ? "toastRestartRevision" : "toastRestart"),
      "info",
      1700
    );
  });

  regionPillsEl.addEventListener("click", (event) => {
    const btn = event.target.closest(".pill[data-region]");
    if (!btn) return;
    mapCtrl.flyToRegion(btn.dataset.region);
  });

  if (btnGlobe) btnGlobe.addEventListener("click", toggleProjectionMode);
  btnZoomIn.addEventListener("click", () => mapCtrl.zoomBy(1.55));
  btnZoomOut.addEventListener("click", () => mapCtrl.zoomBy(1 / 1.55));
  btnZoomReset.addEventListener("click", () => mapCtrl.flyToRegion("world"));

  btnPlayAgain.addEventListener("click", () => {
    startNewQuiz({}, null);
  });

  btnRetryMissed.addEventListener("click", () => {
    const missedCopy = state.missedIds.slice();
    startNewQuiz({}, missedCopy);
  });

  btnFinishMenu.addEventListener("click", () => {
    finishModal.hidden = true;
    openStartMenu("mode");
  });

  function openFlagLightbox(imgEl) {
    if (!flagLightboxEl || !flagLightboxImgEl || !imgEl) return;
    const src = imgEl.getAttribute("src");
    if (!src) return;
    flagLightboxImgEl.setAttribute("src", src);
    flagLightboxImgEl.setAttribute("alt", imgEl.getAttribute("alt") || "");
    flagLightboxEl.hidden = false;
  }

  function closeFlagLightbox() {
    if (!flagLightboxEl || flagLightboxEl.hidden) return;
    flagLightboxEl.hidden = true;
  }

  function bindFlagZoom(frameEl, imgEl) {
    if (!frameEl || !imgEl) return;
    frameEl.addEventListener("click", () => openFlagLightbox(imgEl));
    frameEl.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openFlagLightbox(imgEl);
      }
    });
  }

  bindFlagZoom(flagFrameEl, flagImgEl);
  bindFlagZoom(exploreFlagFrameEl, exploreFlagImgEl);

  if (flagLightboxEl) {
    flagLightboxEl.addEventListener("click", closeFlagLightbox);
  }

  btnInspectMap.addEventListener("click", hideFinishModalToInspect);

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      syncTimerNow();
      stopTimer();
      saveGameState();
    } else {
      startTimerIfEnabled();
    }
  });

  // atalhos
  window.addEventListener("keydown", (event) => {
    const tag = event.target && event.target.tagName;
    const isFormField = tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA";

    if (flagLightboxEl && !flagLightboxEl.hidden) {
      if (event.key === "Escape") {
        closeFlagLightbox();
      }
      return;
    }

    if (!aboutModal.hidden) {
      if (event.key === "Escape") {
        closeAboutModal();
      }
      return;
    }

    if (menuOpen) {
      if (event.key === "Escape") {
        const hadOpenDropdown = Array.from(langDropdowns).some((dd) => dd.classList.contains("open"));
        if (hadOpenDropdown) {
          closeAllLangDropdowns();
        } else if (menuStep === "settings") {
          setMenuStep(menuPreset === "study" ? "mode" : "filter");
        } else if (menuStep === "filter") {
          setMenuStep("mode");
        }
      } else if (
        event.key === "Enter" &&
        menuStep === "settings" &&
        !isFormField &&
        tag !== "BUTTON"
      ) {
        startQuizFromMenu();
      }
      return;
    }

    if (!finishModal.hidden) {
      if (event.key === "Escape") {
        hideFinishModalToInspect();
      }
      return;
    }

    if (isFormField) return;

    if (event.key === "+" || event.key === "=") {
      mapCtrl.zoomBy(1.45);
    } else if (event.key === "-") {
      mapCtrl.zoomBy(1 / 1.45);
    } else if (event.key === "0") {
      mapCtrl.flyToRegion("world");
    } else if (event.key.toLowerCase() === "g") {
      toggleProjectionMode();
    } else if (event.key === "/" && exploreMode) {
      event.preventDefault();
      exploreSearchInputEl.focus();
    } else if (event.key.toLowerCase() === "p" && !exploreMode) {
      triggerSkipCurrent();
    } else if (event.key === "Enter" && !exploreMode && state.revealedCurrent) {
      advanceToNext();
    } else if (event.key === "Escape") {
      openStartMenu("mode");
    }
  });
}

// init
async function init() {
  try {
    cleanupLegacyStorage();
    loadPrefs();
    applyLanguageUI();

    const [worldTopo, rawEntries] = await Promise.all([
      fetch("data/countries-50m.json").then((r) => {
        if (!r.ok) throw new Error(`Map (${r.status})`);
        return r.json();
      }),
      fetch("data/countries.json").then((r) => {
        if (!r.ok) throw new Error(`Countries (${r.status})`);
        return r.json();
      }),
    ]);

    allEntries = validateEntries(rawEntries);
    entryById = new Map(allEntries.map((c) => [c.id, c]));
    loadStats();
    loadRecords();

    mapCtrl = createMapController({
      canvasEl,
      stageEl,
      regionPillsEl,
      allEntries,
      entryById,
      worldTopo,
      callbacks: {
        onCountryHover: handleCountryHover,
        onNonPlayableHover: handleNonPlayableHover,
        onPointerMove: moveTooltip,
        onCountryClick: handleCountryClick,
      },
    });

    bindEvents();
    applySoundUI();
    applyPinsUI();
    applyHoverNamesUI();
    applyProjectionUI();

    openStartMenu("mode");
  } catch (err) {
    console.error(err);
    showToast(t(config.lang, "toastLoadError", { message: err.message }), "wrong", 8000);
  }
}

init();
