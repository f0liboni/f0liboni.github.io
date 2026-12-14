export const APP_VERSION = "1.2.0";
export const STORAGE_KEY = "planisfero_state_v1";
export const PREFS_KEY = "planisfero_prefs_v1";
export const STATS_KEY = "planisfero_stats_v1";
export const RECORDS_KEY = "planisfero_records_v1";

export const LEGACY_STORAGE_KEYS = [
  "atlas_bandeiras_state_v1",
  "atlas_bandeiras_state_v2",
  "atlas_bandeiras_prefs_v2",
  "meridiano_state_v3",
  "meridiano_prefs_v3",
];

export const MODE_META = Object.freeze({
  flags: {
    label: "Bandeiras",
    unit: "bandeiras",
    subtitle: "Aparece uma bandeira, você clica no país",
  },
  capitals: {
    label: "Capitais",
    unit: "capitais",
    subtitle: "Aparece a capital, você acha o país",
  },
  countries: {
    label: "Países",
    unit: "países",
    subtitle: "Só o nome do país",
  },
});

export const VALID_SCOPES = new Set([
  "all",
  "América do Sul",
  "América do Norte",
  "América Central",
  "Caribe",
  "Europa",
  "África",
  "Ásia",
  "Oceania",
]);

export const VALID_ATTEMPTS = new Set([0, 1, 3]);
export const VALID_PROJECTIONS = new Set(["flat", "globe"]);

export const DEFAULT_PREFS = Object.freeze({
  lang: "en",
  mode: "flags",
  scope: "all",
  includeTerritories: false,
  showWrongName: true,
  showHoverNames: false,
  maxAttempts: 3,
  pinsVisible: true,
  timerEnabled: false,
  soundEnabled: true,
  projectionMode: "globe",
});

// features do Natural Earth sem id ISO numérico
export const SPECIAL_GEOM_ID = Object.freeze({
  Kosovo: "XKX",
  Somaliland: "706", // Somália
  "N. Cyprus": "196", // Chipre
});

// país soberano ao qual cada território pertence (ISO numérico em countries.json)
export const TERRITORY_PARENT_ID = Object.freeze({
  "304": "208", // Groenlândia -> Dinamarca
  "234": "208", // Ilhas Faroé -> Dinamarca
  "060": "826", // Bermudas -> Reino Unido
  "238": "826", // Ilhas Malvinas -> Reino Unido
  "239": "826", // Geórgia do Sul -> Reino Unido
  "660": "826", // Anguila -> Reino Unido
  "136": "826", // Ilhas Cayman -> Reino Unido
  "796": "826", // Ilhas Turcas e Caicos -> Reino Unido
  "092": "826", // Ilhas Virgens Britânicas -> Reino Unido
  "500": "826", // Montserrat -> Reino Unido
  "831": "826", // Guernsey -> Reino Unido
  "833": "826", // Ilha de Man -> Reino Unido
  "832": "826", // Jersey -> Reino Unido
  "654": "826", // Santa Helena -> Reino Unido
  "086": "826", // Território Britânico do Oceano Índico -> Reino Unido
  "612": "826", // Ilhas Pitcairn -> Reino Unido
  "666": "250", // São Pedro e Miquelão -> França
  "652": "250", // São Bartolomeu -> França
  "663": "250", // São Martinho -> França
  "260": "250", // Terras Austrais e Antárticas Francesas -> França
  "258": "250", // Polinésia Francesa -> França
  "540": "250", // Nova Caledônia -> França
  "876": "250", // Wallis e Futuna -> França
  "533": "528", // Aruba -> Países Baixos
  "531": "528", // Curaçao -> Países Baixos
  "534": "528", // Sint Maarten -> Países Baixos
  "850": "840", // Ilhas Virgens Americanas -> Estados Unidos
  "630": "840", // Porto Rico -> Estados Unidos
  "016": "840", // Samoa Americana -> Estados Unidos
  "316": "840", // Guam -> Estados Unidos
  "580": "840", // Ilhas Marianas do Norte -> Estados Unidos
  "248": "246", // Ilhas Åland -> Finlândia
  "344": "156", // Hong Kong -> China
  "446": "156", // Macau -> China
  "184": "554", // Ilhas Cook -> Nova Zelândia
  "570": "554", // Niue -> Nova Zelândia
  "574": "036", // Ilha Norfolk -> Austrália
});

// [lon, lat, zoom]
export const REGION_VIEWS = Object.freeze({
  world: [10, 12, 1],
  americas: [-75, 10, 2.05],
  caribbean: [-70, 17, 6.2],
  europe: [14, 51, 4.3],
  africa: [20, 2, 2.55],
  asia: [86, 30, 2.45],
  oceania: [152, -16, 3.05],
});

export const SCOPE_TO_REGION = Object.freeze({
  all: "world",
  "América do Sul": "americas",
  "América do Norte": "americas",
  "América Central": "americas",
  Caribe: "caribbean",
  Europa: "europe",
  África: "africa",
  Ásia: "asia",
  Oceania: "oceania",
});

export const BASE_WIDTH = 1200;
export const BASE_HEIGHT = 640;
