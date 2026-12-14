import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
  APP_VERSION,
  MODE_META,
  SPECIAL_GEOM_ID,
  VALID_SCOPES,
} from "../js/constants.js";
import { validateEntries } from "../js/engine.js";
import {
  CHANGELOG_RELEASES,
  LANG_META,
  MESSAGES,
  MODE_I18N,
  SCOPE_LABELS,
  SUPPORTED_LANGS,
} from "../js/i18n.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.join(__dirname, "..");

const countriesRaw = JSON.parse(
  fs.readFileSync(path.join(rootDir, "data", "countries.json"), "utf8")
);
const worldTopo = JSON.parse(
  fs.readFileSync(path.join(rootDir, "data", "countries-50m.json"), "utf8")
);
const indexHtml = fs.readFileSync(path.join(rootDir, "index.html"), "utf8");

function extractPlaceholders(str) {
  return [...str.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
}

test("countries.json has no dropped entries, unique ids/codes, and valid coordinates", () => {
  const entries = validateEntries(countriesRaw);
  assert.equal(
    entries.length,
    countriesRaw.length,
    "Some entries in data/countries.json were silently dropped by validateEntries"
  );

  const seenIds = new Set();
  const seenCodes = new Set();
  for (const entry of entries) {
    assert.ok(!seenIds.has(entry.id), `Duplicate country id: ${entry.id}`);
    seenIds.add(entry.id);

    assert.ok(!seenCodes.has(entry.code), `Duplicate flag code: ${entry.code}`);
    seenCodes.add(entry.code);

    const [lon, lat] = entry.coords;
    assert.ok(lon >= -180 && lon <= 180, `Longitude out of bounds for ${entry.id}: ${lon}`);
    assert.ok(lat >= -90 && lat <= 90, `Latitude out of bounds for ${entry.id}: ${lat}`);
  }
});

test("assets/flags SVGs match countries.json 1:1 and cover all LANG_META flags", () => {
  const flagsDir = path.join(rootDir, "assets", "flags");
  const diskFlags = fs
    .readdirSync(flagsDir)
    .filter((f) => f.endsWith(".svg"))
    .sort();
  const diskFlagSet = new Set(diskFlags);

  const expectedFlags = countriesRaw.map((e) => `${e.code}.svg`).sort();
  assert.deepEqual(
    diskFlags,
    expectedFlags,
    "Mismatch between assets/flags/*.svg and codes in data/countries.json"
  );

  for (const file of diskFlags) {
    const stat = fs.statSync(path.join(flagsDir, file));
    assert.ok(stat.size > 0, `Empty flag SVG: ${file}`);
  }

  for (const lang of SUPPORTED_LANGS) {
    const flagFile = `${LANG_META[lang].flag}.svg`;
    assert.ok(diskFlagSet.has(flagFile), `Missing LANG_META flag SVG for ${lang}: ${flagFile}`);
  }
});

test("every entry in countries.json is clickable via TopoJSON geometry or pin", () => {
  const geomIds = new Set(
    worldTopo.objects.countries.geometries
      .map((g) => {
        const name = g.properties && g.properties.name;
        if (name && SPECIAL_GEOM_ID[name]) return SPECIAL_GEOM_ID[name];
        return g.id ? String(g.id) : null;
      })
      .filter(Boolean)
  );

  const unclickable = countriesRaw.filter((e) => !geomIds.has(e.id) && !e.pin);
  assert.deepEqual(
    unclickable.map((e) => e.id),
    [],
    "Entries without TopoJSON geometry must have pin: true"
  );
});

test("i18n MESSAGES have identical keys, non-empty values, and matching placeholders across all languages", () => {
  const baseLang = SUPPORTED_LANGS[0];
  const baseKeys = Object.keys(MESSAGES[baseLang]).sort();

  for (const lang of SUPPORTED_LANGS) {
    const dict = MESSAGES[lang];
    assert.ok(dict, `Missing MESSAGES dictionary for ${lang}`);
    assert.deepEqual(
      Object.keys(dict).sort(),
      baseKeys,
      `MESSAGES key mismatch between ${baseLang} and ${lang}`
    );

    for (const key of baseKeys) {
      const val = dict[key];
      assert.equal(typeof val, "string", `MESSAGES.${lang}.${key} must be a string`);
      assert.ok(val.trim().length > 0, `MESSAGES.${lang}.${key} is empty`);
      assert.deepEqual(
        extractPlaceholders(val),
        extractPlaceholders(MESSAGES[baseLang][key]),
        `Placeholder mismatch for MESSAGES.${lang}.${key}`
      );
    }
  }
});

test("SCOPE_LABELS and MODE_I18N cover all scopes and modes in every language", () => {
  const scopes = [...VALID_SCOPES];
  const modes = Object.keys(MODE_META);

  for (const lang of SUPPORTED_LANGS) {
    for (const scope of scopes) {
      const label = SCOPE_LABELS[lang]?.[scope];
      assert.ok(
        typeof label === "string" && label.trim().length > 0,
        `Missing SCOPE_LABELS.${lang}["${scope}"]`
      );
    }

    for (const mode of modes) {
      const meta = MODE_I18N[lang]?.[mode];
      assert.ok(meta, `Missing MODE_I18N.${lang}.${mode}`);
      for (const field of ["label", "unit", "subtitle"]) {
        assert.ok(
          typeof meta[field] === "string" && meta[field].trim().length > 0,
          `Missing MODE_I18N.${lang}.${mode}.${field}`
        );
      }
    }
  }
});

test("all data-i18n* attributes in index.html resolve to valid keys", () => {
  const msgMatches = [
    ...indexHtml.matchAll(/data-i18n(?:-(?:title|aria|alt|placeholder))?="([^"]+)"/g),
  ];
  assert.ok(msgMatches.length > 0, "Expected data-i18n* attributes in index.html");

  for (const [, key] of msgMatches) {
    for (const lang of SUPPORTED_LANGS) {
      assert.ok(
        Object.prototype.hasOwnProperty.call(MESSAGES[lang], key),
        `index.html references unknown i18n key "${key}" (missing in ${lang})`
      );
    }
  }

  const scopeMatches = [...indexHtml.matchAll(/data-i18n-scope="([^"]+)"/g)];
  assert.ok(scopeMatches.length > 0, "Expected data-i18n-scope attributes in index.html");

  for (const [, scope] of scopeMatches) {
    assert.ok(VALID_SCOPES.has(scope), `index.html references unknown scope "${scope}"`);
  }
});

test("CHANGELOG_RELEASES covers all languages and matches APP_VERSION", () => {
  assert.ok(CHANGELOG_RELEASES.length > 0, "CHANGELOG_RELEASES must not be empty");
  assert.equal(
    CHANGELOG_RELEASES[0].version,
    APP_VERSION,
    `Top CHANGELOG_RELEASES version (${CHANGELOG_RELEASES[0].version}) does not match APP_VERSION (${APP_VERSION})`
  );

  for (const rel of CHANGELOG_RELEASES) {
    for (const lang of SUPPORTED_LANGS) {
      const list = rel.items?.[lang];
      assert.ok(
        Array.isArray(list) && list.length > 0,
        `Missing changelog items for v${rel.version} in ${lang}`
      );
    }
  }
});
