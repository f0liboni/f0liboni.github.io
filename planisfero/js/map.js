import {
  BASE_HEIGHT,
  BASE_WIDTH,
  REGION_VIEWS,
  SPECIAL_GEOM_ID,
} from "./constants.js";
import { computePoliticalColoring } from "./engine.js";

const MIN_ZOOM = 1;
const MAX_ZOOM = 100;
const ZOOM_SMOOTH_RATE = 16;
const INERTIA_FRICTION = 6; // menor = desliza mais
const MAX_FLING_SPEED = 4500; // px/s
const DRAG_THRESHOLD_SQ = 16; // 4px

// tolerâncias do LOD em unidades do mapa (espaço BASE_WIDTH).
// usa o nível mais grosso cujo erro na tela fica abaixo de LOD_MAX_DEVICE_PX
const LOD_TOLERANCES = [1.2, 0.5, 0.2, 0.08, 0];
const LOD_MAX_DEVICE_PX = 0.5;
const GLOBE_IDLE_LOD_PX = 0.75;
const GLOBE_MOTION_LOD_PX = 1.4;
const DEG2RAD = Math.PI / 180;

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function wrapLon(deg) {
  const d = (((deg + 180) % 360) + 360) % 360 - 180;
  return d === -180 ? 180 : d;
}

function buildSmoothGraticule(stepDeg = 10, sampleDeg = 4) {
  const lines = [];
  for (let lon = -180; lon < 180; lon += stepDeg) {
    const meridian = [];
    for (let lat = -80; lat <= 80; lat += sampleDeg) {
      meridian.push([lon, lat]);
    }
    lines.push(meridian);
  }
  for (let lat = -80; lat <= 80; lat += stepDeg) {
    const parallel = [];
    for (let lon = -180; lon <= 180; lon += sampleDeg) {
      parallel.push([lon, lat]);
    }
    lines.push(parallel);
  }
  return { type: "MultiLineString", coordinates: lines };
}

// esfera envolvente 3D na esfera unitária para culling rápido no globo
function computeGeoBoundSphere(geometry) {
  if (!geometry) return { cx: 0, cy: 0, cz: 1, angR: Math.PI };
  const rings =
    geometry.type === "Polygon"
      ? [geometry.coordinates[0]]
      : geometry.type === "MultiPolygon"
        ? geometry.coordinates.map((p) => p[0])
        : [];
  if (!rings.length) return { cx: 0, cy: 0, cz: 1, angR: Math.PI };

  let sx = 0;
  let sy = 0;
  let sz = 0;
  for (let r = 0; r < rings.length; r++) {
    const ring = rings[r];
    if (!ring) continue;
    for (let i = 0; i < ring.length; i++) {
      const lam = ring[i][0] * DEG2RAD;
      const phi = ring[i][1] * DEG2RAD;
      const cosPhi = Math.cos(phi);
      sx += cosPhi * Math.cos(lam);
      sy += cosPhi * Math.sin(lam);
      sz += Math.sin(phi);
    }
  }
  const len = Math.hypot(sx, sy, sz);
  if (len < 1e-6) return { cx: 0, cy: 0, cz: 1, angR: Math.PI };
  const cx = sx / len;
  const cy = sy / len;
  const cz = sz / len;

  let minDot = 1;
  for (let r = 0; r < rings.length; r++) {
    const ring = rings[r];
    if (!ring) continue;
    for (let i = 0; i < ring.length; i++) {
      const lam = ring[i][0] * DEG2RAD;
      const phi = ring[i][1] * DEG2RAD;
      const cosPhi = Math.cos(phi);
      const dot = cx * (cosPhi * Math.cos(lam)) + cy * (cosPhi * Math.sin(lam)) + cz * Math.sin(phi);
      if (dot < minDot) minDot = dot;
    }
  }
  const angR = Math.min(Math.PI, Math.acos(clamp(minDot, -1, 1)) + 0.045);
  return { cx, cy, cz, angR };
}

// douglas-peucker num arco [lon, lat], mantendo as pontas
export function simplifyArc(points, tol) {
  const n = points.length;
  if (tol <= 0 || n <= 3) return points;
  const tol2 = tol * tol;
  const keep = new Uint8Array(n);
  keep[0] = 1;
  keep[n - 1] = 1;

  const closed = points[0][0] === points[n - 1][0] && points[0][1] === points[n - 1][1];
  const stack = [];
  if (closed) {
    // anel fechado num arco só: divide no ponto mais distante
    let far = 1;
    let farD = -1;
    const [ax, ay] = points[0];
    for (let i = 1; i < n - 1; i++) {
      const d = (points[i][0] - ax) ** 2 + (points[i][1] - ay) ** 2;
      if (d > farD) {
        farD = d;
        far = i;
      }
    }
    keep[far] = 1;
    stack.push(0, far, far, n - 1);
  } else {
    stack.push(0, n - 1);
  }

  while (stack.length) {
    const last = stack.pop();
    const first = stack.pop();
    const [ax, ay] = points[first];
    const [bx, by] = points[last];
    const dx = bx - ax;
    const dy = by - ay;
    const len2 = dx * dx + dy * dy;
    let maxD = -1;
    let idx = -1;
    for (let i = first + 1; i < last; i++) {
      const [px, py] = points[i];
      let d;
      if (len2 === 0) {
        d = (px - ax) ** 2 + (py - ay) ** 2;
      } else {
        const t = clamp(((px - ax) * dx + (py - ay) * dy) / len2, 0, 1);
        d = (px - ax - t * dx) ** 2 + (py - ay - t * dy) ** 2;
      }
      if (d > maxD) {
        maxD = d;
        idx = i;
      }
    }
    if (idx !== -1 && maxD > tol2) {
      keep[idx] = 1;
      stack.push(first, idx, idx, last);
    }
  }

  const out = [];
  for (let i = 0; i < n; i++) if (keep[i]) out.push(points[i]);
  if (closed && out.length < 4) {
    // não deixa ilha virar uma linha sem área
    const a = Math.floor(n / 3);
    const b = Math.floor((2 * n) / 3);
    return [points[0], points[a], points[b], points[n - 1]];
  }
  return out;
}

function ringExtent(ring) {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const [x, y] of ring) {
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
  }
  return Math.max(x1 - x0, y1 - y0);
}

// tira ilhotas menores que minSize (graus). com zoom afastado nem aparecem e são a
// maior parte dos vértices. microestados continuam com o pin.
export function cullTinyParts(geometry, minSize) {
  if (!geometry || minSize <= 0) return geometry;
  if (geometry.type === "MultiPolygon") {
    let best = null;
    let bestSize = -1;
    const kept = geometry.coordinates.filter((poly) => {
      const size = ringExtent(poly[0]);
      if (size > bestSize) {
        bestSize = size;
        best = poly;
      }
      return size >= minSize;
    });
    // mantém pelo menos o maior polígono
    return { type: "MultiPolygon", coordinates: kept.length ? kept : best ? [best] : [] };
  }
  if (geometry.type === "MultiLineString") {
    return {
      type: "MultiLineString",
      coordinates: geometry.coordinates.filter((line) => ringExtent(line) >= minSize),
    };
  }
  return geometry;
}

export function decodeArcs(topo) {
  const t = topo.transform;
  if (!t) return topo.arcs.map((arc) => arc.map((p) => [p[0], p[1]]));
  const [sx, sy] = t.scale;
  const [tx, ty] = t.translate;
  return topo.arcs.map((arc) => {
    let x = 0;
    let y = 0;
    return arc.map((p) => {
      x += p[0];
      y += p[1];
      return [x * sx + tx, y * sy + ty];
    });
  });
}

function readPalette() {
  const s = getComputedStyle(document.documentElement);
  const v = (name, fallback) => s.getPropertyValue(name).trim() || fallback;
  return {
    backdrop: v("--bg-backdrop", "#08131d"),
    ocean: v("--ocean-fill", "#0f2232"),
    graticule: v("--graticule", "rgba(173, 198, 222, 0.07)"),
    sphereEdge: v("--sphere-edge", "rgba(190, 210, 228, 0.28)"),
    lands: [
      v("--land-0", "#2b3a4a"),
      v("--land-1", "#253b3a"),
      v("--land-2", "#3a313e"),
      v("--land-3", "#36394c"),
      v("--land-4", "#3b372c"),
    ],
    nonQuiz: v("--land-nonquiz", "#192634"),
    border: v("--land-border", "#627b94"),
    borderNonQuiz: v("--land-border-nonquiz", "#32465a"),
    hoverFill: v("--land-hover", "#3f5873"),
    hoverBorder: v("--land-hover-border", "#f8fafc"),
    correctFill: v("--state-correct", "#22c55e"),
    correctBorder: v("--state-correct-border", "#86efac"),
    missedFill: v("--state-missed", "#f59e0b"),
    missedBorder: v("--state-missed-border", "#fde68a"),
    wrongFill: v("--state-wrong", "#f43f5e"),
    wrongBorder: "#881337",
    targetFill: v("--state-target", "#fbbf24"),
    targetBorder: "#78350f",
    selectedFill: v("--state-selected", "#e9dfc8"),
    selectedBorder: v("--state-selected-border", "#ffffff"),
  };
}

export function createMapController({
  canvasEl,
  stageEl,
  regionPillsEl,
  allEntries,
  entryById,
  worldTopo,
  callbacks,
}) {
  const d3 = window.d3;
  const topojson = window.topojson;
  const ctx = canvasEl.getContext("2d", { alpha: false });
  const palette = readPalette();

  // geometria
  const geometries = worldTopo.objects.countries.geometries;
  const neighbors = topojson.neighbors(geometries);
  const colorClassById = computePoliticalColoring(geometries, neighbors, entryById);
  const geojson = topojson.feature(worldTopo, worldTopo.objects.countries);

  const projection = d3
    .geoNaturalEarth1()
    .fitExtent(
      [
        [20, 74],
        [BASE_WIDTH - 20, BASE_HEIGHT - 44],
      ],
      { type: "Sphere" }
    );

  const pathGen = d3.geoPath(projection);
  const sphereGeo = { type: "Sphere" };
  const graticuleGeo = buildSmoothGraticule(10, 4);
  const spherePath = new Path2D(pathGen(sphereGeo) || "");
  const graticulePath = new Path2D(pathGen(graticuleGeo) || "");

  const globeProjection = d3.geoOrthographic().clipAngle(90).precision(0);
  const globePathGen = d3.geoPath(globeProjection);

  const nonPlayableItems = [];
  const playableItems = [];
  const itemsById = new Map();
  const featureSlots = [];

  geojson.features.forEach((feat, featIdx) => {
    const dStr = pathGen(feat);
    if (!dStr) return;
    const [[x0, y0], [x1, y1]] = pathGen.bounds(feat);
    const path2d = new Path2D(dStr);
    const bound = computeGeoBoundSphere(feat.geometry);
    const rawName = feat.properties && feat.properties.name;
    const normalizedId =
      (rawName && SPECIAL_GEOM_ID[rawName]) || (feat.id ? String(feat.id) : null);

    if (normalizedId && entryById.has(normalizedId)) {
      const item = {
        id: normalizedId,
        colorIdx: colorClassById.get(normalizedId) ?? 0,
        path2d, // resolução cheia, usado no hit-test
        geo: feat.geometry,
        cx: bound.cx,
        cy: bound.cy,
        cz: bound.cz,
        angR: bound.angR,
        lod: [],
        geoLod: [],
        x0,
        y0,
        x1,
        y1,
        inScope: true,
      };
      playableItems.push(item);
      featureSlots[featIdx] = { playable: true, item };
      let list = itemsById.get(normalizedId);
      if (!list) {
        list = [];
        itemsById.set(normalizedId, list);
      }
      list.push(item);
    } else {
      const item = {
        rawName: rawName || "",
        path2d,
        geo: feat.geometry,
        cx: bound.cx,
        cy: bound.cy,
        cz: bound.cz,
        angR: bound.angR,
        lod: [],
        geoLod: [],
        x0,
        y0,
        x1,
        y1,
      };
      nonPlayableItems.push(item);
      featureSlots[featIdx] = { playable: false, item };
    }
  });

  // LOD: simplifica os arcos da topologia (e não cada país) pra fronteiras vizinhas
  // continuarem coladas. Com os 80k pontos completos o frame no zoom 1 passava de 16ms.
  const unitsPerDegree = Math.abs(projection([1, 0])[0] - projection([0, 0])[0]) || 3;
  let decodedArcs = null;
  const lodLevels = LOD_TOLERANCES.map((tol) => ({ tol, built: false, nonPlayableBatch: null, mesh: null }));

  function buildLodLevel(levelIdx) {
    const level = lodLevels[levelIdx];
    if (level.built) return level;

    let levelFeatures;
    let meshGeo;
    if (level.tol === 0) {
      levelFeatures = geojson.features;
      meshGeo = topojson.mesh(worldTopo, worldTopo.objects.countries);
    } else {
      if (!decodedArcs) decodedArcs = decodeArcs(worldTopo);
      const tolDeg = level.tol / unitsPerDegree;
      const topoLevel = {
        type: "Topology",
        objects: worldTopo.objects,
        arcs: decodedArcs.map((arc) => simplifyArc(arc, tolDeg)),
      };
      const minSize = tolDeg * 1.5;
      levelFeatures = topojson
        .feature(topoLevel, topoLevel.objects.countries)
        .features.map((f, i) => ({
          ...f,
          geometry: fixInvertedParts(
            cullTinyParts(f.geometry, minSize),
            geojson.features[i].geometry
          ),
        }));
      meshGeo = cullTinyParts(topojson.mesh(topoLevel, topoLevel.objects.countries), minSize);
    }

    const nonPlayableBatch = new Path2D();
    levelFeatures.forEach((feat, featIdx) => {
      const slot = featureSlots[featIdx];
      if (!slot) return;
      const p =
        level.tol === 0 ? slot.item.path2d : new Path2D(pathGen(feat) || "");
      const geom = level.tol === 0 ? slot.item.geo : feat.geometry;
      slot.item.lod[levelIdx] = p;
      slot.item.geoLod[levelIdx] = geom;
      if (!slot.playable) nonPlayableBatch.addPath(p);
    });

    level.nonPlayableBatch = nonPlayableBatch;
    level.mesh = new Path2D(pathGen(meshGeo) || "");
    level.built = true;
    level.batchVersion = -1;
    if (decodedArcs && lodLevels.every((l) => l.built)) {
      decodedArcs = null;
    }
    return level;
  }

  // simplificar um anel pequeno pode inverter o sentido dele, e aí o d3 pinta o
  // globo inteiro. joga fora essas partes ou volta pra geometria original.
  const HALF_SPHERE = 2 * Math.PI;
  function fixInvertedParts(geometry, original) {
    if (!geometry) return geometry;
    if (geometry.type === "MultiPolygon") {
      const coords = geometry.coordinates.filter(
        (poly) => d3.geoArea({ type: "Polygon", coordinates: poly }) < HALF_SPHERE
      );
      if (coords.length) return { type: "MultiPolygon", coordinates: coords };
      return original;
    }
    if (geometry.type === "Polygon" && d3.geoArea(geometry) >= HALF_SPHERE) return original;
    return geometry;
  }

  function pickLodLevel(pxPerUnit, maxDevicePx = LOD_MAX_DEVICE_PX) {
    for (let i = 0; i < lodLevels.length; i++) {
      if (lodLevels[i].tol * pxPerUnit <= maxDevicePx) return i;
    }
    return lodLevels.length - 1;
  }

  // monta os outros níveis com o browser ocioso
  function prebuildLevelsWhenIdle() {
    const idle =
      window.requestIdleCallback || ((cb) => setTimeout(() => cb({ timeRemaining: () => 8 }), 32));
    const pending = lodLevels.map((_, i) => i);
    const work = () => {
      const next = pending.find((i) => !lodLevels[i].built);
      if (next === undefined) return;
      buildLodLevel(next);
      idle(work);
    };
    idle(work);
  }

  const pinItems = allEntries
    .filter((c) => c.pin)
    .map((entry) => {
      const [x, y] = projection(entry.coords);
      const lam = entry.coords[0] * DEG2RAD;
      const phi = entry.coords[1] * DEG2RAD;
      const cosPhi = Math.cos(phi);
      return {
        id: entry.id,
        entry,
        colorIdx: colorClassById.get(entry.id) ?? 0,
        x,
        y,
        ux: cosPhi * Math.cos(lam),
        uy: cosPhi * Math.sin(lam),
        uz: Math.sin(phi),
        inScope: true,
      };
    });

  // batches por nível; refeitos quando stateVersion muda
  let stateVersion = 0;

  function ensureBatches(level, levelIdx) {
    if (level.batchVersion === stateVersion) return level;
    const outOfScopeBatch = new Path2D();
    const landBatches = [new Path2D(), new Path2D(), new Path2D(), new Path2D(), new Path2D()];
    const correctBatch = new Path2D();
    const missedBatch = new Path2D();
    let hasOutOfScope = false;
    let hasCorrect = false;
    let hasMissed = false;

    for (let i = 0; i < playableItems.length; i++) {
      const item = playableItems[i];
      const p = item.lod[levelIdx];
      if (!item.inScope) {
        outOfScopeBatch.addPath(p);
        hasOutOfScope = true;
      } else if (correctSet.has(item.id)) {
        correctBatch.addPath(p);
        hasCorrect = true;
      } else if (missedSet.has(item.id)) {
        missedBatch.addPath(p);
        hasMissed = true;
      } else {
        landBatches[item.colorIdx].addPath(p);
      }
    }
    Object.assign(level, {
      outOfScopeBatch,
      landBatches,
      correctBatch,
      missedBatch,
      hasOutOfScope,
      hasCorrect,
      hasMissed,
      batchVersion: stateVersion,
    });
    return level;
  }

  // viewport / câmera
  let cssWidth = 1;
  let cssHeight = 1;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let baseScale = 1;
  let baseOffsetX = 0;
  let baseOffsetY = 0;

  // modo de projeção: "globe" (Ortográfica 3D, padrão) ou "flat" (Natural Earth)
  let projectionMode = "globe";

  // câmera (px css) — modo plano
  let camK = 1;
  let camX = 0;
  let camY = 0;

  // câmera — modo globo 3D
  let globeBaseRadius = 200;
  let globeCX = 0;
  let globeCY = 0;
  let globeK = 1;
  let globeRot = [-10, -12]; // [lambda, phi]
  let globeTargetK = 1;
  let globeZoomAnchorSX = 0;
  let globeZoomAnchorSY = 0;
  let globeZoomAnchorLonLat = null;
  let globeVelLon = 0; // deg/s
  let globeVelLat = 0; // deg/s

  // zoom suave ancorado no cursor
  let zoomAnimActive = false;
  let targetK = 1;
  let zoomAnchorSX = 0;
  let zoomAnchorSY = 0;
  let zoomAnchorMX = 0;
  let zoomAnchorMY = 0;

  let flyAnim = null;

  // inércia (px/s)
  let velX = 0;
  let velY = 0;

  let pinsVisible = true;
  let correctSet = new Set();
  let missedSet = new Set();
  let hoveredId = null;
  let hoveredNonPlayable = null;
  let selectedId = null;
  let targetEntry = null;
  let targetX = 0;
  let targetY = 0;
  let targetStartMs = 0;
  const wrongUntilById = new Map();

  const activePointers = new Map();
  let isDragging = false;
  let dragPointerId = null;
  let dragStartX = 0;
  let dragStartY = 0;
  let lastDragX = 0;
  let lastDragY = 0;
  let lastDragMs = 0;
  let wasDragged = false;
  let pinchLastDist = 0;
  let pinchLastMidX = 0;
  let pinchLastMidY = 0;
  let pendingHoverEvent = null;
  // última posição do mouse, pra refazer o hover quando o mapa se mexe sozinho
  let lastMouse = null;
  let cameraMovedSinceHover = false;

  let canvasLeft = 0;
  let canvasTop = 0;

  let rafId = null;
  let lastFrameMs = 0;

  function scheduleRender() {
    if (rafId !== null) return;
    rafId = requestAnimationFrame(renderFrame);
  }

  function clampCamera(x, y, k) {
    const mapW = BASE_WIDTH * baseScale * k;
    const mapH = BASE_HEIGHT * baseScale * k;
    const marginX = cssWidth * 0.35;
    const marginY = cssHeight * 0.35;

    const minOffsetX = cssWidth - mapW - marginX;
    const maxOffsetX = marginX;
    const minOffsetY = cssHeight - mapH - marginY;
    const maxOffsetY = marginY;

    const rawOffsetX = x + baseOffsetX * k;
    const rawOffsetY = y + baseOffsetY * k;

    const clampedOffsetX =
      minOffsetX <= maxOffsetX ? clamp(rawOffsetX, minOffsetX, maxOffsetX) : (minOffsetX + maxOffsetX) / 2;
    const clampedOffsetY =
      minOffsetY <= maxOffsetY ? clamp(rawOffsetY, minOffsetY, maxOffsetY) : (minOffsetY + maxOffsetY) / 2;

    return [clampedOffsetX - baseOffsetX * k, clampedOffsetY - baseOffsetY * k];
  }

  const HALF_PI = Math.PI / 2;

  function syncGlobeProjection() {
    globeProjection
      .scale(globeBaseRadius * globeK)
      .translate([globeCX, globeCY])
      .rotate([globeRot[0], globeRot[1], 0]);
  }

  function isOnFrontHemisphere(coords) {
    return d3.geoDistance(coords, [-globeRot[0], -globeRot[1]]) < HALF_PI - 0.005;
  }

  function resizeCanvas() {
    const rect = stageEl.getBoundingClientRect();
    const canvasRect = canvasEl.getBoundingClientRect();
    canvasLeft = canvasRect.left;
    canvasTop = canvasRect.top;
    cssWidth = Math.max(1, rect.width);
    cssHeight = Math.max(1, rect.height);
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    const targetW = Math.round(cssWidth * dpr);
    const targetH = Math.round(cssHeight * dpr);
    if (canvasEl.width !== targetW || canvasEl.height !== targetH) {
      canvasEl.width = targetW;
      canvasEl.height = targetH;
    }

    baseScale = Math.min(cssWidth / BASE_WIDTH, cssHeight / BASE_HEIGHT);
    baseOffsetX = (cssWidth - BASE_WIDTH * baseScale) / 2;
    baseOffsetY = (cssHeight - BASE_HEIGHT * baseScale) / 2;

    globeBaseRadius = Math.max(40, Math.min(cssWidth, cssHeight) * 0.43);
    globeCX = cssWidth / 2;
    globeCY = cssHeight / 2;
    syncGlobeProjection();

    [camX, camY] = clampCamera(camX, camY, camK);
    invalidateStaticCache();
    scheduleRender();
  }

  function clientToMap(clientX, clientY) {
    const sx = clientX - canvasLeft;
    const sy = clientY - canvasTop;
    const totalScale = baseScale * camK;
    const offsetX = camX + baseOffsetX * camK;
    const offsetY = camY + baseOffsetY * camK;
    return [(sx - offsetX) / totalScale, (sy - offsetY) / totalScale];
  }

  function getPinRadii(k) {
    return {
      dotR: Math.min(9, 3.4 * Math.pow(k, 0.22)) / k,
      hitR: Math.min(18, 8.2 * Math.pow(k, 0.2)) / k,
    };
  }

  function getGlobePinRadii(k) {
    return {
      dotR: Math.min(9, 3.4 * Math.pow(k, 0.22)),
      hitR: Math.min(18, 8.2 * Math.pow(k, 0.2)),
    };
  }

  function hitTestMapPoint(mx, my) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);

    for (let i = playableItems.length - 1; i >= 0; i--) {
      const item = playableItems[i];
      if (mx < item.x0 || mx > item.x1 || my < item.y0 || my > item.y1) continue;
      if (ctx.isPointInPath(item.path2d, mx, my)) {
        return { type: "country", id: item.id };
      }
    }

    for (let i = nonPlayableItems.length - 1; i >= 0; i--) {
      const item = nonPlayableItems[i];
      if (mx < item.x0 || mx > item.x1 || my < item.y0 || my > item.y1) continue;
      if (ctx.isPointInPath(item.path2d, mx, my)) {
        return { type: "non-playable", rawName: item.rawName };
      }
    }

    return null;
  }

  function hitTestAt(clientX, clientY) {
    if (projectionMode === "globe") {
      const sx = clientX - canvasLeft;
      const sy = clientY - canvasTop;
      const R = globeBaseRadius * globeK;
      const dx = sx - globeCX;
      const dy = sy - globeCY;
      if (dx * dx + dy * dy > R * R) return null;

      syncGlobeProjection();

      if (pinsVisible) {
        const camLam = -globeRot[0] * DEG2RAD;
        const camPhi = -globeRot[1] * DEG2RAD;
        const cosCamPhi = Math.cos(camPhi);
        const vx = cosCamPhi * Math.cos(camLam);
        const vy = cosCamPhi * Math.sin(camLam);
        const vz = Math.sin(camPhi);
        const { hitR } = getGlobePinRadii(globeK);
        const hitR2 = hitR * hitR;
        let bestPin = null;
        let bestDist2 = hitR2;
        for (let i = 0; i < pinItems.length; i++) {
          const p = pinItems[i];
          if (!p.inScope) continue;
          if (p.ux * vx + p.uy * vy + p.uz * vz <= 0.01) continue;
          const pt = globeProjection(p.entry.coords);
          if (!pt) continue;
          const pdx = sx - pt[0];
          const pdy = sy - pt[1];
          const d2 = pdx * pdx + pdy * pdy;
          if (d2 <= bestDist2) {
            bestDist2 = d2;
            bestPin = p;
          }
        }
        if (bestPin) return { type: "country", id: bestPin.id };
      }

      const lonLat = globeProjection.invert([sx, sy]);
      if (!lonLat || !Number.isFinite(lonLat[0]) || !Number.isFinite(lonLat[1])) return null;
      const mapped = projection(lonLat);
      if (!mapped) return null;
      return hitTestMapPoint(mapped[0], mapped[1]);
    }

    const [mx, my] = clientToMap(clientX, clientY);

    if (pinsVisible) {
      const { hitR } = getPinRadii(camK);
      const hitR2 = hitR * hitR;
      let bestPin = null;
      let bestDist2 = hitR2;
      for (let i = 0; i < pinItems.length; i++) {
        const p = pinItems[i];
        if (!p.inScope) continue;
        const dx = mx - p.x;
        const dy = my - p.y;
        const d2 = dx * dx + dy * dy;
        if (d2 <= bestDist2) {
          bestDist2 = d2;
          bestPin = p;
        }
      }
      if (bestPin) return { type: "country", id: bestPin.id };
    }

    return hitTestMapPoint(mx, my);
  }

  // passo da câmera: zoom suave, fly-to, inércia
  function stepCamera(nowMs, dt) {
    let animating = false;

    if (projectionMode === "globe") {
      if (flyAnim && flyAnim.mode === "globe") {
        const elapsed = nowMs - flyAnim.startMs;
        const t = clamp(elapsed / flyAnim.duration, 0, 1);
        const ease = 1 - Math.pow(1 - t, 3);
        globeK = Math.exp(flyAnim.startLogK + (flyAnim.endLogK - flyAnim.startLogK) * ease);
        globeRot[0] = wrapLon(flyAnim.startRot0 + flyAnim.deltaRot0 * ease);
        globeRot[1] = flyAnim.startRot1 + (flyAnim.endRot1 - flyAnim.startRot1) * ease;
        syncGlobeProjection();

        if (t >= 1) {
          globeK = flyAnim.endK;
          globeRot[0] = flyAnim.endRot0;
          globeRot[1] = flyAnim.endRot1;
          syncGlobeProjection();
          flyAnim = null;
        } else {
          animating = true;
        }
      } else if (zoomAnimActive) {
        const alpha = 1 - Math.exp(-ZOOM_SMOOTH_RATE * dt);
        const logCur = Math.log(globeK);
        const logTgt = Math.log(globeTargetK);

        if (Math.abs(logTgt - logCur) < 0.0008) {
          globeK = globeTargetK;
          zoomAnimActive = false;
        } else {
          globeK = Math.exp(logCur + (logTgt - logCur) * alpha);
          animating = true;
        }

        syncGlobeProjection();
        if (globeZoomAnchorLonLat) {
          const after = globeProjection.invert([globeZoomAnchorSX, globeZoomAnchorSY]);
          if (after && Number.isFinite(after[0]) && Number.isFinite(after[1])) {
            globeRot[0] = wrapLon(globeRot[0] + (after[0] - globeZoomAnchorLonLat[0]));
            globeRot[1] = clamp(globeRot[1] + (after[1] - globeZoomAnchorLonLat[1]), -85, 85);
            syncGlobeProjection();
          }
        }
      }

      if (!isDragging && (Math.abs(globeVelLon) > 0.3 || Math.abs(globeVelLat) > 0.3)) {
        const decay = Math.exp(-INERTIA_FRICTION * dt);
        globeRot[0] = wrapLon(globeRot[0] + globeVelLon * dt);
        const nextPhi = clamp(globeRot[1] + globeVelLat * dt, -85, 85);
        if (Math.abs(nextPhi - (globeRot[1] + globeVelLat * dt)) > 0.01) globeVelLat = 0;
        globeRot[1] = nextPhi;
        globeVelLon *= decay;
        globeVelLat *= decay;
        syncGlobeProjection();
        if (Math.abs(globeVelLon) <= 0.3 && Math.abs(globeVelLat) <= 0.3) {
          globeVelLon = 0;
          globeVelLat = 0;
        } else {
          animating = true;
        }
      }

      return animating;
    }

    if (flyAnim && flyAnim.mode !== "globe") {
      const elapsed = nowMs - flyAnim.startMs;
      const t = clamp(elapsed / flyAnim.duration, 0, 1);
      const ease = 1 - Math.pow(1 - t, 3);
      camK = Math.exp(flyAnim.startLogK + (flyAnim.endLogK - flyAnim.startLogK) * ease);
      const cx = flyAnim.startCenterX + (flyAnim.endCenterX - flyAnim.startCenterX) * ease;
      const cy = flyAnim.startCenterY + (flyAnim.endCenterY - flyAnim.startCenterY) * ease;
      camX = cssWidth / 2 - (baseOffsetX + cx * baseScale) * camK;
      camY = cssHeight / 2 - (baseOffsetY + cy * baseScale) * camK;

      if (t >= 1) {
        camK = flyAnim.endK;
        camX = flyAnim.endX;
        camY = flyAnim.endY;
        flyAnim = null;
      } else {
        animating = true;
      }
    } else if (zoomAnimActive) {
      const alpha = 1 - Math.exp(-ZOOM_SMOOTH_RATE * dt);
      const logCur = Math.log(camK);
      const logTgt = Math.log(targetK);

      if (Math.abs(logTgt - logCur) < 0.0008) {
        camK = targetK;
        zoomAnimActive = false;
      } else {
        camK = Math.exp(logCur + (logTgt - logCur) * alpha);
        animating = true;
      }

      // ponto sob o cursor fica parado
      const rawX = zoomAnchorSX - (baseOffsetX + zoomAnchorMX * baseScale) * camK;
      const rawY = zoomAnchorSY - (baseOffsetY + zoomAnchorMY * baseScale) * camK;
      [camX, camY] = clampCamera(rawX, rawY, camK);
    }

    if (!isDragging && (Math.abs(velX) > 4 || Math.abs(velY) > 4)) {
      const decay = Math.exp(-INERTIA_FRICTION * dt);
      const [nextX, nextY] = clampCamera(camX + velX * dt, camY + velY * dt, camK);
      if (Math.abs(nextX - (camX + velX * dt)) > 0.5) velX = 0;
      if (Math.abs(nextY - (camY + velY * dt)) > 0.5) velY = 0;
      camX = nextX;
      camY = nextY;
      velX *= decay;
      velY *= decay;
      if (Math.abs(velX) <= 4 && Math.abs(velY) <= 4) {
        velX = 0;
        velY = 0;
      } else {
        animating = true;
      }
    }

    return animating;
  }

  // cache em bitmap da camada estática
  const CACHE_MARGIN = 0.25; // sobra em volta da tela, por lado
  const CACHE_MAX_PIXELS = 14e6;
  // redesenha se o zoom fugir disso em relação ao cache
  const CACHE_MIN_RATIO = 0.8;
  const CACHE_MAX_RATIO = 1.25;

  const staticCache = {
    canvas: document.createElement("canvas"),
    ctx: null,
    valid: false,
    mode: "flat",
    version: -1,
    k: 1,
    rot0: 0,
    rot1: 0,
    offsetX: 0,
    offsetY: 0,
    marginX: 0,
    marginY: 0,
    cssW: 0,
    cssH: 0,
    dpr: 1,
    levelIdx: 0,
  };
  staticCache.ctx = staticCache.canvas.getContext("2d", { alpha: false });

  function invalidateStaticCache() {
    staticCache.valid = false;
  }

  function renderStaticCache(k, offsetX, offsetY) {
    let margin = CACHE_MARGIN;
    while (
      margin > 0 &&
      cssWidth * (1 + 2 * margin) * dpr * cssHeight * (1 + 2 * margin) * dpr > CACHE_MAX_PIXELS
    ) {
      margin -= 0.05;
    }
    margin = Math.max(0, margin);

    const marginX = Math.round(cssWidth * margin);
    const marginY = Math.round(cssHeight * margin);
    const cW = cssWidth + 2 * marginX;
    const cH = cssHeight + 2 * marginY;
    const pxW = Math.round(cW * dpr);
    const pxH = Math.round(cH * dpr);
    const c = staticCache.canvas;
    if (c.width !== pxW || c.height !== pxH) {
      c.width = pxW;
      c.height = pxH;
    }
    const g = staticCache.ctx;
    const totalScale = baseScale * k;
    const invTotal = 1 / totalScale;

    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = palette.backdrop;
    g.fillRect(0, 0, pxW, pxH);

    g.setTransform(
      totalScale * dpr,
      0,
      0,
      totalScale * dpr,
      (offsetX + marginX) * dpr,
      (offsetY + marginY) * dpr
    );
    g.lineJoin = "miter";
    g.miterLimit = 2;
    g.lineCap = "round";

    const levelIdx = pickLodLevel(totalScale * dpr);
    const level = ensureBatches(buildLodLevel(levelIdx), levelIdx);

    // globo + grade de 10 em 10 graus
    g.fillStyle = palette.ocean;
    g.fill(spherePath);
    g.strokeStyle = palette.graticule;
    g.lineWidth = 1 * invTotal;
    g.stroke(graticulePath);

    g.fillStyle = palette.nonQuiz;
    g.fill(level.nonPlayableBatch);

    if (level.hasOutOfScope) {
      g.globalAlpha = 0.68;
      g.fillStyle = palette.nonQuiz;
      g.fill(level.outOfScopeBatch);
      g.globalAlpha = 1;
    }

    for (let ci = 0; ci < 5; ci++) {
      g.fillStyle = palette.lands[ci];
      g.fill(level.landBatches[ci]);
    }
    if (level.hasCorrect) {
      g.fillStyle = palette.correctFill;
      g.fill(level.correctBatch);
    }
    if (level.hasMissed) {
      g.fillStyle = palette.missedFill;
      g.fill(level.missedBatch);
    }

    // mesh: cada fronteira desenhada uma vez só
    g.strokeStyle = palette.border;
    g.lineWidth = 0.82 * invTotal;
    g.stroke(level.mesh);

    if (level.hasCorrect) {
      g.strokeStyle = palette.correctBorder;
      g.lineWidth = 1.0 * invTotal;
      g.stroke(level.correctBatch);
    }
    if (level.hasMissed) {
      g.strokeStyle = palette.missedBorder;
      g.lineWidth = 1.0 * invTotal;
      g.stroke(level.missedBatch);
    }

    g.strokeStyle = palette.sphereEdge;
    g.lineWidth = 1.2 * invTotal;
    g.stroke(spherePath);

    Object.assign(staticCache, {
      valid: true,
      mode: "flat",
      version: stateVersion,
      k,
      offsetX,
      offsetY,
      marginX,
      marginY,
      cssW: cW,
      cssH: cH,
      dpr,
    });
  }

  function ensureStaticCache(k, offsetX, offsetY, settling) {
    const sc = staticCache;
    let ok = sc.valid && sc.mode === "flat" && sc.version === stateVersion && sc.dpr === dpr;
    let r = ok ? k / sc.k : 1;

    if (ok && (r < CACHE_MIN_RATIO || r > CACHE_MAX_RATIO)) ok = false;
    // câmera parou com o bitmap escalado: redesenha nítido
    if (ok && settling && r !== 1) ok = false;

    if (ok) {
      // a tela inteira tem que caber no cache
      const left = (0 - offsetX) / r + sc.offsetX + sc.marginX;
      const top = (0 - offsetY) / r + sc.offsetY + sc.marginY;
      const right = (cssWidth - offsetX) / r + sc.offsetX + sc.marginX;
      const bottom = (cssHeight - offsetY) / r + sc.offsetY + sc.marginY;
      if (left < 0 || top < 0 || right > sc.cssW || bottom > sc.cssH) ok = false;
    }

    if (!ok) {
      renderStaticCache(k, offsetX, offsetY);
      r = 1;
    }

    // screenDevice = r * cachePx + dpr * (offset - (cacheOffset + margin) * r)
    let tx = dpr * (offsetX - (sc.offsetX + sc.marginX) * r);
    let ty = dpr * (offsetY - (sc.offsetY + sc.marginY) * r);
    if (r === 1) {
      // só pan: arredonda pro pixel pra não borrar
      tx = Math.round(tx);
      ty = Math.round(ty);
    }
    return { r, tx, ty };
  }

  // buffers reutilizáveis para culling por frame no globo (zero alocação)
  const visNonPlayable = [];
  const visOutOfScope = [];
  const visLands = [[], [], [], [], []];
  const visCorrect = [];
  const visMissed = [];

  function drawGlobeGroup(g, list, levelIdx, fillStyle, strokeStyle, lineWidth) {
    if (!list.length) return;
    g.beginPath();
    for (let i = 0; i < list.length; i++) {
      const geom = list[i].geoLod[levelIdx];
      if (geom) globePathGen(geom);
    }
    g.fillStyle = fillStyle;
    g.fill();
    if (strokeStyle) {
      g.strokeStyle = strokeStyle;
      g.lineWidth = lineWidth;
      g.stroke();
    }
  }

  function renderGlobeStatic(g, pxW, pxH, renderDpr, settling) {
    globeProjection.precision(settling ? 0.5 : 0);
    syncGlobeProjection();
    const R = globeBaseRadius * globeK;

    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = palette.backdrop;
    g.fillRect(0, 0, pxW, pxH);

    g.setTransform(renderDpr, 0, 0, renderDpr, 0, 0);
    g.lineJoin = "miter";
    g.miterLimit = 2;
    g.lineCap = "round";

    // halo atmosférico sutil quando a borda do globo aparece
    if (R < Math.max(cssWidth, cssHeight) * 2.4) {
      const halo = g.createRadialGradient(globeCX, globeCY, R * 0.96, globeCX, globeCY, R * 1.11);
      halo.addColorStop(0, "rgba(120, 185, 240, 0.14)");
      halo.addColorStop(1, "rgba(120, 185, 240, 0)");
      g.beginPath();
      g.arc(globeCX, globeCY, R * 1.11, 0, Math.PI * 2);
      g.fillStyle = halo;
      g.fill();
    }

    // oceano com sombreamento esférico
    const oceanGrad = g.createRadialGradient(
      globeCX - R * 0.28,
      globeCY - R * 0.28,
      R * 0.08,
      globeCX,
      globeCY,
      R
    );
    oceanGrad.addColorStop(0, "#17344c");
    oceanGrad.addColorStop(0.68, palette.ocean);
    oceanGrad.addColorStop(1, "#081622");
    g.beginPath();
    g.arc(globeCX, globeCY, R, 0, Math.PI * 2);
    g.fillStyle = oceanGrad;
    g.fill();

    const globePxPerUnit = (((R * Math.PI) / 180) / unitsPerDegree) * renderDpr;
    const levelIdx = pickLodLevel(
      globePxPerUnit,
      settling ? GLOBE_IDLE_LOD_PX : GLOBE_MOTION_LOD_PX
    );
    buildLodLevel(levelIdx);

    // culling 3D: descarta países atrás do horizonte e fora da tela
    const camLam = -globeRot[0] * DEG2RAD;
    const camPhi = -globeRot[1] * DEG2RAD;
    const cosCamPhi = Math.cos(camPhi);
    const vx = cosCamPhi * Math.cos(camLam);
    const vy = cosCamPhi * Math.sin(camLam);
    const vz = Math.sin(camPhi);
    const viewHalfDiag = Math.hypot(cssWidth * 0.5, cssHeight * 0.5);
    const viewMaxAngle = R > viewHalfDiag ? Math.asin(viewHalfDiag / R) : HALF_PI;

    visNonPlayable.length = 0;
    visOutOfScope.length = 0;
    visLands[0].length = 0;
    visLands[1].length = 0;
    visLands[2].length = 0;
    visLands[3].length = 0;
    visLands[4].length = 0;
    visCorrect.length = 0;
    visMissed.length = 0;

    for (let i = 0; i < nonPlayableItems.length; i++) {
      const item = nonPlayableItems[i];
      const maxAng = viewMaxAngle + item.angR;
      if (maxAng < Math.PI) {
        const dot = item.cx * vx + item.cy * vy + item.cz * vz;
        if (dot < Math.cos(maxAng)) continue;
      }
      visNonPlayable.push(item);
    }

    for (let i = 0; i < playableItems.length; i++) {
      const item = playableItems[i];
      const maxAng = viewMaxAngle + item.angR;
      if (maxAng < Math.PI) {
        const dot = item.cx * vx + item.cy * vy + item.cz * vz;
        if (dot < Math.cos(maxAng)) continue;
      }
      if (!item.inScope) {
        visOutOfScope.push(item);
      } else if (correctSet.has(item.id)) {
        visCorrect.push(item);
      } else if (missedSet.has(item.id)) {
        visMissed.push(item);
      } else {
        visLands[item.colorIdx].push(item);
      }
    }

    globePathGen.context(g);

    g.beginPath();
    globePathGen(graticuleGeo);
    g.strokeStyle = palette.graticule;
    g.lineWidth = 1;
    g.stroke();

    drawGlobeGroup(g, visNonPlayable, levelIdx, palette.nonQuiz, palette.borderNonQuiz, 0.7);

    if (visOutOfScope.length) {
      g.globalAlpha = 0.68;
      drawGlobeGroup(g, visOutOfScope, levelIdx, palette.nonQuiz, palette.borderNonQuiz, 0.7);
      g.globalAlpha = 1;
    }

    for (let ci = 0; ci < 5; ci++) {
      drawGlobeGroup(g, visLands[ci], levelIdx, palette.lands[ci], palette.border, 0.82);
    }

    drawGlobeGroup(g, visCorrect, levelIdx, palette.correctFill, palette.correctBorder, 1.0);
    drawGlobeGroup(g, visMissed, levelIdx, palette.missedFill, palette.missedBorder, 1.0);

    globePathGen.context(null);

    // borda da esfera
    g.beginPath();
    g.arc(globeCX, globeCY, R, 0, Math.PI * 2);
    g.strokeStyle = palette.sphereEdge;
    g.lineWidth = 1.25;
    g.stroke();

    return levelIdx;
  }

  function renderGlobeFrame(nowMs, settling) {
    let needsNextFrame = false;
    const pxW = canvasEl.width;
    const pxH = canvasEl.height;
    let levelIdx;

    if (settling) {
      const sc = staticCache;
      const ok =
        sc.valid &&
        sc.mode === "globe" &&
        sc.version === stateVersion &&
        sc.dpr === dpr &&
        sc.k === globeK &&
        sc.rot0 === globeRot[0] &&
        sc.rot1 === globeRot[1] &&
        sc.cssW === cssWidth &&
        sc.cssH === cssHeight;

      if (!ok) {
        const c = staticCache.canvas;
        if (c.width !== pxW || c.height !== pxH) {
          c.width = pxW;
          c.height = pxH;
        }
        levelIdx = renderGlobeStatic(staticCache.ctx, pxW, pxH, dpr, true);
        Object.assign(staticCache, {
          valid: true,
          mode: "globe",
          version: stateVersion,
          k: globeK,
          rot0: globeRot[0],
          rot1: globeRot[1],
          cssW: cssWidth,
          cssH: cssHeight,
          dpr,
          levelIdx,
        });
      } else {
        levelIdx = sc.levelIdx;
        syncGlobeProjection();
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(staticCache.canvas, 0, 0);
    } else {
      staticCache.valid = false;
      levelIdx = renderGlobeStatic(ctx, pxW, pxH, dpr, false);
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineJoin = "miter";
    ctx.miterLimit = 2;
    ctx.lineCap = "round";
    globePathGen.context(ctx);

    // overlays: hover, seleção, erro, alvo
    if (
      hoveredId &&
      hoveredId !== selectedId &&
      !wrongUntilById.has(hoveredId) &&
      (!targetEntry || targetEntry.id !== hoveredId)
    ) {
      const list = itemsById.get(hoveredId);
      if (list && list[0].inScope) {
        const isC = correctSet.has(hoveredId);
        const isM = missedSet.has(hoveredId);
        ctx.fillStyle = isC ? palette.correctFill : isM ? palette.missedFill : palette.hoverFill;
        ctx.strokeStyle = palette.hoverBorder;
        ctx.lineWidth = isC || isM ? 1.45 : 1.65;
        for (let i = 0; i < list.length; i++) {
          const geom = list[i].geoLod[levelIdx];
          if (!geom) continue;
          ctx.beginPath();
          globePathGen(geom);
          ctx.fill();
          ctx.stroke();
        }
      }
    }

    if (selectedId && (!targetEntry || targetEntry.id !== selectedId)) {
      const list = itemsById.get(selectedId);
      if (list && list[0].inScope) {
        ctx.fillStyle = palette.selectedFill;
        ctx.strokeStyle = palette.selectedBorder;
        ctx.lineWidth = 1.75;
        for (let i = 0; i < list.length; i++) {
          const geom = list[i].geoLod[levelIdx];
          if (!geom) continue;
          ctx.beginPath();
          globePathGen(geom);
          ctx.fill();
          ctx.stroke();
        }
      }
    }

    for (const id of wrongUntilById.keys()) {
      const list = itemsById.get(id);
      if (!list) continue;
      ctx.fillStyle = palette.wrongFill;
      ctx.strokeStyle = palette.wrongBorder;
      ctx.lineWidth = 1.55;
      for (let i = 0; i < list.length; i++) {
        const geom = list[i].geoLod[levelIdx];
        if (!geom) continue;
        ctx.beginPath();
        globePathGen(geom);
        ctx.fill();
        ctx.stroke();
      }
    }

    if (targetEntry) {
      const list = itemsById.get(targetEntry.id);
      if (list) {
        const pulse = 0.5 + 0.5 * Math.sin(((nowMs - targetStartMs) / 1100) * Math.PI * 2);
        ctx.strokeStyle = palette.targetBorder;
        ctx.lineWidth = 1.9;
        for (let i = 0; i < list.length; i++) {
          const geom = list[i].geoLod[levelIdx];
          if (!geom) continue;
          ctx.beginPath();
          globePathGen(geom);
          ctx.fillStyle = palette.targetFill;
          ctx.fill();
          ctx.globalAlpha = pulse;
          ctx.fillStyle = "#fcd34d";
          ctx.fill();
          ctx.globalAlpha = 1;
          ctx.stroke();
        }
      }

      const pt = isOnFrontHemisphere(targetEntry.coords)
        ? globeProjection(targetEntry.coords)
        : null;
      if (pt) {
        const cycle = ((nowMs - targetStartMs) % 1250) / 1250;
        const baseR = Math.min(36, 10 * Math.pow(globeK, 0.25));
        const radius = baseR * (0.75 + cycle * 1.65);
        const alpha = Math.max(0, 0.95 * (1 - cycle));

        ctx.save();
        ctx.beginPath();
        ctx.arc(pt[0], pt[1], radius, 0, Math.PI * 2);
        ctx.strokeStyle = palette.targetFill;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.restore();
      }
      needsNextFrame = true;
    }

    globePathGen.context(null);

    // pins dos microestados/ilhas visíveis no hemisfério da frente
    if (pinsVisible) {
      const camLam = -globeRot[0] * DEG2RAD;
      const camPhi = -globeRot[1] * DEG2RAD;
      const cosCamPhi = Math.cos(camPhi);
      const vx = cosCamPhi * Math.cos(camLam);
      const vy = cosCamPhi * Math.sin(camLam);
      const vz = Math.sin(camPhi);
      const { dotR } = getGlobePinRadii(globeK);
      const pad = dotR * 2 + 4;

      for (let i = 0; i < pinItems.length; i++) {
        const p = pinItems[i];
        if (!p.inScope) continue;
        if (p.ux * vx + p.uy * vy + p.uz * vz <= 0.01) continue;
        const pt = globeProjection(p.entry.coords);
        if (!pt) continue;
        const px = pt[0];
        const py = pt[1];
        if (px < -pad || px > cssWidth + pad || py < -pad || py > cssHeight + pad) continue;

        const id = p.id;
        const isWrong = wrongUntilById.has(id);
        const isTarget = targetEntry && targetEntry.id === id;
        const isSelected = selectedId === id;
        const isCorrect = correctSet.has(id);
        const isMissed = missedSet.has(id);
        const isHovered = hoveredId === id;

        ctx.beginPath();
        ctx.arc(px, py, isHovered || isTarget || isSelected ? dotR * 1.25 : dotR, 0, Math.PI * 2);

        if (isWrong) {
          ctx.fillStyle = palette.wrongFill;
          ctx.strokeStyle = palette.wrongBorder;
          ctx.lineWidth = 1.5;
        } else if (isTarget) {
          ctx.fillStyle = palette.targetFill;
          ctx.strokeStyle = palette.targetBorder;
          ctx.lineWidth = 2.0;
        } else if (isSelected) {
          ctx.fillStyle = palette.selectedFill;
          ctx.strokeStyle = palette.selectedBorder;
          ctx.lineWidth = 1.9;
        } else if (isCorrect) {
          ctx.fillStyle = palette.correctFill;
          ctx.strokeStyle = isHovered ? palette.hoverBorder : palette.correctBorder;
          ctx.lineWidth = isHovered ? 1.8 : 1.1;
        } else if (isMissed) {
          ctx.fillStyle = palette.missedFill;
          ctx.strokeStyle = isHovered ? palette.hoverBorder : palette.missedBorder;
          ctx.lineWidth = isHovered ? 1.8 : 1.1;
        } else if (isHovered) {
          ctx.fillStyle = palette.hoverFill;
          ctx.strokeStyle = palette.hoverBorder;
          ctx.lineWidth = 1.8;
        } else {
          ctx.fillStyle = palette.lands[p.colorIdx];
          ctx.strokeStyle = palette.border;
          ctx.lineWidth = 1.05;
        }

        ctx.fill();
        ctx.stroke();
      }
    }

    return needsNextFrame;
  }

  // render
  function renderFrame(nowMs) {
    rafId = null;
    const dt = lastFrameMs ? clamp((nowMs - lastFrameMs) / 1000, 0.001, 0.05) : 1 / 60;
    lastFrameMs = nowMs;

    const prevK = camK;
    const prevX = camX;
    const prevY = camY;
    const prevGK = globeK;
    const prevGRot0 = globeRot[0];
    const prevGRot1 = globeRot[1];
    const cameraAnimating = stepCamera(nowMs, dt);
    let needsNextFrame = cameraAnimating;
    if (
      camK !== prevK ||
      camX !== prevX ||
      camY !== prevY ||
      globeK !== prevGK ||
      globeRot[0] !== prevGRot0 ||
      globeRot[1] !== prevGRot1
    ) {
      cameraMovedSinceHover = true;
    }

    // hover (nunca durante o arrasto)
    if (!isDragging && activePointers.size === 0) {
      if (pendingHoverEvent) {
        const ev = pendingHoverEvent;
        pendingHoverEvent = null;
        cameraMovedSinceHover = false;
        evaluateHover(ev);
      } else if (cameraMovedSinceHover && lastMouse) {
        cameraMovedSinceHover = false;
        evaluateHover(lastMouse);
      }
    }

    for (const [id, expiresAt] of wrongUntilById.entries()) {
      if (nowMs >= expiresAt) {
        wrongUntilById.delete(id);
      } else {
        needsNextFrame = true;
      }
    }

    const settling = !cameraAnimating && activePointers.size === 0;
    if (projectionMode === "globe") {
      if (renderGlobeFrame(nowMs, settling)) needsNextFrame = true;
      if (needsNextFrame) {
        scheduleRender();
      } else {
        lastFrameMs = 0;
      }
      return;
    }

    const k = camK;
    const totalScale = baseScale * k;
    const offsetX = camX + baseOffsetX * k;
    const offsetY = camY + baseOffsetY * k;

    // camada estática vem do cache; pan e hover só copiam o bitmap
    const blit = ensureStaticCache(k, offsetX, offsetY, settling);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = blit.r !== 1;
    ctx.setTransform(blit.r, 0, 0, blit.r, blit.tx, blit.ty);
    ctx.drawImage(staticCache.canvas, 0, 0);

    ctx.setTransform(totalScale * dpr, 0, 0, totalScale * dpr, offsetX * dpr, offsetY * dpr);
    ctx.lineJoin = "miter";
    ctx.miterLimit = 2;
    ctx.lineCap = "round";

    const invTotal = 1 / totalScale;
    const levelIdx = pickLodLevel(totalScale * dpr);
    buildLodLevel(levelIdx);

    // overlays: hover, seleção, erro, alvo
    if (
      hoveredId &&
      hoveredId !== selectedId &&
      !wrongUntilById.has(hoveredId) &&
      (!targetEntry || targetEntry.id !== hoveredId)
    ) {
      const list = itemsById.get(hoveredId);
      if (list && list[0].inScope) {
        const isC = correctSet.has(hoveredId);
        const isM = missedSet.has(hoveredId);
        ctx.fillStyle = isC ? palette.correctFill : isM ? palette.missedFill : palette.hoverFill;
        ctx.strokeStyle = palette.hoverBorder;
        ctx.lineWidth = (isC || isM ? 1.45 : 1.65) * invTotal;
        for (let i = 0; i < list.length; i++) {
          ctx.fill(list[i].lod[levelIdx]);
          ctx.stroke(list[i].lod[levelIdx]);
        }
      }
    }

    if (selectedId && (!targetEntry || targetEntry.id !== selectedId)) {
      const list = itemsById.get(selectedId);
      if (list && list[0].inScope) {
        ctx.fillStyle = palette.selectedFill;
        ctx.strokeStyle = palette.selectedBorder;
        ctx.lineWidth = 1.75 * invTotal;
        for (let i = 0; i < list.length; i++) {
          ctx.fill(list[i].lod[levelIdx]);
          ctx.stroke(list[i].lod[levelIdx]);
        }
      }
    }

    for (const id of wrongUntilById.keys()) {
      const list = itemsById.get(id);
      if (!list) continue;
      ctx.fillStyle = palette.wrongFill;
      ctx.strokeStyle = palette.wrongBorder;
      ctx.lineWidth = 1.55 * invTotal;
      for (let i = 0; i < list.length; i++) {
        ctx.fill(list[i].lod[levelIdx]);
        ctx.stroke(list[i].lod[levelIdx]);
      }
    }

    if (targetEntry) {
      const list = itemsById.get(targetEntry.id);
      if (list) {
        const pulse = 0.5 + 0.5 * Math.sin(((nowMs - targetStartMs) / 1100) * Math.PI * 2);
        ctx.strokeStyle = palette.targetBorder;
        ctx.lineWidth = 1.9 * invTotal;
        for (let i = 0; i < list.length; i++) {
          const p = list[i].lod[levelIdx];
          ctx.fillStyle = palette.targetFill;
          ctx.fill(p);
          ctx.globalAlpha = pulse;
          ctx.fillStyle = "#fcd34d";
          ctx.fill(p);
          ctx.globalAlpha = 1;
          ctx.stroke(p);
        }
      }

      const cycle = ((nowMs - targetStartMs) % 1250) / 1250;
      const baseR = Math.min(36, 10 * Math.pow(k, 0.25)) / k;
      const radius = baseR * (0.75 + cycle * 1.65);
      const alpha = Math.max(0, 0.95 * (1 - cycle));

      ctx.save();
      ctx.beginPath();
      ctx.arc(targetX, targetY, radius, 0, Math.PI * 2);
      ctx.strokeStyle = palette.targetFill;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 2.4 * invTotal;
      ctx.stroke();
      ctx.restore();
      needsNextFrame = true;
    }

    // pins dos microestados/ilhas visíveis
    if (pinsVisible) {
      const viewMinX = -offsetX / totalScale - 10;
      const viewMinY = -offsetY / totalScale - 10;
      const viewMaxX = (cssWidth - offsetX) / totalScale + 10;
      const viewMaxY = (cssHeight - offsetY) / totalScale + 10;
      const { dotR } = getPinRadii(k);

      for (let i = 0; i < pinItems.length; i++) {
        const p = pinItems[i];
        if (!p.inScope) continue;
        if (p.x < viewMinX || p.x > viewMaxX || p.y < viewMinY || p.y > viewMaxY) continue;

        const id = p.id;
        const isWrong = wrongUntilById.has(id);
        const isTarget = targetEntry && targetEntry.id === id;
        const isSelected = selectedId === id;
        const isCorrect = correctSet.has(id);
        const isMissed = missedSet.has(id);
        const isHovered = hoveredId === id;

        ctx.beginPath();
        ctx.arc(p.x, p.y, isHovered || isTarget || isSelected ? dotR * 1.25 : dotR, 0, Math.PI * 2);

        if (isWrong) {
          ctx.fillStyle = palette.wrongFill;
          ctx.strokeStyle = palette.wrongBorder;
          ctx.lineWidth = 1.5 * invTotal;
        } else if (isTarget) {
          ctx.fillStyle = palette.targetFill;
          ctx.strokeStyle = palette.targetBorder;
          ctx.lineWidth = 2.0 * invTotal;
        } else if (isSelected) {
          ctx.fillStyle = palette.selectedFill;
          ctx.strokeStyle = palette.selectedBorder;
          ctx.lineWidth = 1.9 * invTotal;
        } else if (isCorrect) {
          ctx.fillStyle = palette.correctFill;
          ctx.strokeStyle = isHovered ? palette.hoverBorder : palette.correctBorder;
          ctx.lineWidth = (isHovered ? 1.8 : 1.1) * invTotal;
        } else if (isMissed) {
          ctx.fillStyle = palette.missedFill;
          ctx.strokeStyle = isHovered ? palette.hoverBorder : palette.missedBorder;
          ctx.lineWidth = (isHovered ? 1.8 : 1.1) * invTotal;
        } else if (isHovered) {
          ctx.fillStyle = palette.hoverFill;
          ctx.strokeStyle = palette.hoverBorder;
          ctx.lineWidth = 1.8 * invTotal;
        } else {
          ctx.fillStyle = palette.lands[p.colorIdx];
          ctx.strokeStyle = palette.border;
          ctx.lineWidth = 1.05 * invTotal;
        }

        ctx.fill();
        ctx.stroke();
      }
    }

    if (needsNextFrame) {
      scheduleRender();
    } else {
      lastFrameMs = 0;
    }
  }

  // input
  function startSmoothZoomAt(sx, sy, factor) {
    flyAnim = null;
    velX = 0;
    velY = 0;
    globeVelLon = 0;
    globeVelLat = 0;

    if (projectionMode === "globe") {
      syncGlobeProjection();
      const refK = zoomAnimActive ? globeTargetK : globeK;
      const R = globeBaseRadius * globeK;
      const dx = sx - globeCX;
      const dy = sy - globeCY;
      if (dx * dx + dy * dy <= R * R) {
        const inv = globeProjection.invert([sx, sy]);
        globeZoomAnchorLonLat =
          inv && Number.isFinite(inv[0]) && Number.isFinite(inv[1]) ? inv : null;
      } else {
        globeZoomAnchorLonLat = null;
      }
      globeZoomAnchorSX = sx;
      globeZoomAnchorSY = sy;
      globeTargetK = clamp(refK * factor, MIN_ZOOM, MAX_ZOOM);
      zoomAnimActive = true;
      scheduleRender();
      return;
    }

    const refK = zoomAnimActive ? targetK : camK;
    const totalScale = baseScale * camK;
    const offsetX = camX + baseOffsetX * camK;
    const offsetY = camY + baseOffsetY * camK;

    zoomAnchorSX = sx;
    zoomAnchorSY = sy;
    zoomAnchorMX = (sx - offsetX) / totalScale;
    zoomAnchorMY = (sy - offsetY) / totalScale;

    targetK = clamp(refK * factor, MIN_ZOOM, MAX_ZOOM);
    zoomAnimActive = true;
    scheduleRender();
  }

  canvasEl.addEventListener(
    "wheel",
    (event) => {
      event.preventDefault();
      const sx = event.clientX - canvasLeft;
      const sy = event.clientY - canvasTop;

      // normaliza roda do mouse x trackpad
      let delta = -event.deltaY;
      if (event.deltaMode === 1) delta *= 24;
      else if (event.deltaMode === 2) delta *= 120;

      // pinça do trackpad vem como ctrl+wheel com delta pequeno
      const gain = event.ctrlKey ? 0.011 : 0.0032;
      delta = clamp(delta, -180, 180);
      startSmoothZoomAt(sx, sy, Math.exp(delta * gain));
    },
    { passive: false }
  );

  canvasEl.addEventListener("dblclick", (event) => {
    const hit = hitTestAt(event.clientX, event.clientY);
    if (hit && hit.type === "country") return;
    startSmoothZoomAt(event.clientX - canvasLeft, event.clientY - canvasTop, 2.0);
  });

  function evaluateHover(event) {
    const hit = hitTestAt(event.clientX, event.clientY);

    if (hit && hit.type === "country") {
      if (hoveredNonPlayable !== null) {
        callbacks.onNonPlayableHover(event, hoveredNonPlayable, false);
        hoveredNonPlayable = null;
      }
      if (hoveredId !== hit.id) {
        if (hoveredId !== null) callbacks.onCountryHover(event, hoveredId, false);
        hoveredId = hit.id;
        callbacks.onCountryHover(event, hoveredId, true);
        scheduleRender();
      } else {
        callbacks.onPointerMove(event);
      }
      const list = itemsById.get(hit.id);
      setCursor(list && list[0].inScope ? "pointer" : "");
    } else if (hit && hit.type === "non-playable") {
      if (hoveredId !== null) {
        callbacks.onCountryHover(event, hoveredId, false);
        hoveredId = null;
        scheduleRender();
      }
      if (hoveredNonPlayable !== hit.rawName) {
        hoveredNonPlayable = hit.rawName;
        callbacks.onNonPlayableHover(event, hit.rawName, true);
      } else {
        callbacks.onPointerMove(event);
      }
      setCursor("");
    } else {
      clearHover(event);
    }
  }

  let currentCursor = "";
  function setCursor(value) {
    if (currentCursor === value) return;
    currentCursor = value;
    stageEl.style.cursor = value;
  }

  function clearHover(event) {
    if (hoveredId !== null) {
      callbacks.onCountryHover(event, hoveredId, false);
      hoveredId = null;
      scheduleRender();
    }
    if (hoveredNonPlayable !== null) {
      callbacks.onNonPlayableHover(event, hoveredNonPlayable, false);
      hoveredNonPlayable = null;
    }
    setCursor("");
  }

  function beginSinglePointerDrag(pointerId, x, y, timeStamp, alreadyDragged) {
    isDragging = true;
    dragPointerId = pointerId;
    dragStartX = lastDragX = x;
    dragStartY = lastDragY = y;
    lastDragMs = timeStamp;
    wasDragged = alreadyDragged;
    velX = 0;
    velY = 0;
    globeVelLon = 0;
    globeVelLat = 0;
  }

  function beginPinch() {
    isDragging = false;
    dragPointerId = null;
    wasDragged = true;
    velX = 0;
    velY = 0;
    globeVelLon = 0;
    globeVelLat = 0;
    const pts = Array.from(activePointers.values());
    pinchLastDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
    pinchLastMidX = (pts[0].x + pts[1].x) / 2;
    pinchLastMidY = (pts[0].y + pts[1].y) / 2;
  }

  canvasEl.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    try {
      canvasEl.setPointerCapture(event.pointerId);
    } catch {
    }
    activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

    flyAnim = null;
    zoomAnimActive = false;
    velX = 0;
    velY = 0;
    globeVelLon = 0;
    globeVelLat = 0;

    if (activePointers.size === 1) {
      beginSinglePointerDrag(event.pointerId, event.clientX, event.clientY, event.timeStamp, false);
      stageEl.classList.add("dragging");
    } else if (activePointers.size === 2) {
      beginPinch();
      clearHover(event);
    }
  });

  canvasEl.addEventListener("pointermove", (event) => {
    if (event.pointerType === "mouse") {
      lastMouse = { clientX: event.clientX, clientY: event.clientY };
    }
    if (activePointers.has(event.pointerId)) {
      activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    }

    // pinça: zoom e pan/rotação pelo ponto médio
    if (activePointers.size === 2) {
      const pts = Array.from(activePointers.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      if (pinchLastDist > 0 && dist > 0) {
        const factor = dist / pinchLastDist;
        if (projectionMode === "globe") {
          const degPerPx = 180 / (Math.PI * globeBaseRadius * globeK);
          globeRot[0] = wrapLon(globeRot[0] + (midX - pinchLastMidX) * degPerPx);
          globeRot[1] = clamp(globeRot[1] - (midY - pinchLastMidY) * degPerPx, -85, 85);
          globeK = clamp(globeK * factor, MIN_ZOOM, MAX_ZOOM);
          syncGlobeProjection();
        } else {
          const totalScale = baseScale * camK;
          const mx = (pinchLastMidX - canvasLeft - (camX + baseOffsetX * camK)) / totalScale;
          const my = (pinchLastMidY - canvasTop - (camY + baseOffsetY * camK)) / totalScale;
          camK = clamp(camK * factor, MIN_ZOOM, MAX_ZOOM);
          const rawX = midX - canvasLeft - (baseOffsetX + mx * baseScale) * camK;
          const rawY = midY - canvasTop - (baseOffsetY + my * baseScale) * camK;
          [camX, camY] = clampCamera(rawX, rawY, camK);
        }
        scheduleRender();
      }
      pinchLastDist = dist;
      pinchLastMidX = midX;
      pinchLastMidY = midY;
      return;
    }

    if (isDragging && event.pointerId === dragPointerId) {
      if (!wasDragged) {
        const totalDx = event.clientX - dragStartX;
        const totalDy = event.clientY - dragStartY;
        if (totalDx * totalDx + totalDy * totalDy <= DRAG_THRESHOLD_SQ) return;
        wasDragged = true;
        clearHover(event);
      }

      // inclui o que andou antes do threshold, senão o mapa fica atrás do cursor
      const dx = event.clientX - lastDragX;
      const dy = event.clientY - lastDragY;
      const segDt = Math.max(0.004, (event.timeStamp - lastDragMs) / 1000);
      lastDragMs = event.timeStamp;
      lastDragX = event.clientX;
      lastDragY = event.clientY;

      if (projectionMode === "globe") {
        const degPerPx = 180 / (Math.PI * globeBaseRadius * globeK);
        const dLon = dx * degPerPx;
        const dLat = -dy * degPerPx;
        globeVelLon = globeVelLon * 0.4 + (dLon / segDt) * 0.6;
        globeVelLat = globeVelLat * 0.4 + (dLat / segDt) * 0.6;
        globeRot[0] = wrapLon(globeRot[0] + dLon);
        globeRot[1] = clamp(globeRot[1] + dLat, -85, 85);
        syncGlobeProjection();
      } else {
        velX = velX * 0.4 + (dx / segDt) * 0.6;
        velY = velY * 0.4 + (dy / segDt) * 0.6;
        [camX, camY] = clampCamera(camX + dx, camY + dy, camK);
      }
      scheduleRender();
      return;
    }

    if (activePointers.size > 0) return;

    pendingHoverEvent = event;
    scheduleRender();
  });

  function endPointer(event) {
    activePointers.delete(event.pointerId);

    if (activePointers.size === 1 && pinchLastDist > 0) {
      // saiu um dedo da pinça: continua arrastando com o outro
      pinchLastDist = 0;
      const [[id, pt]] = activePointers.entries();
      beginSinglePointerDrag(id, pt.x, pt.y, event.timeStamp, true);
      return;
    }
    if (activePointers.size < 2) pinchLastDist = 0;

    if (event.pointerId === dragPointerId) {
      // parou antes de soltar = sem inércia
      if (event.timeStamp - lastDragMs > 60 || !wasDragged) {
        velX = 0;
        velY = 0;
        globeVelLon = 0;
        globeVelLat = 0;
      }
      const speed = Math.hypot(velX, velY);
      if (speed > MAX_FLING_SPEED) {
        velX *= MAX_FLING_SPEED / speed;
        velY *= MAX_FLING_SPEED / speed;
      }
      const globeSpeed = Math.hypot(globeVelLon, globeVelLat);
      if (globeSpeed > 360) {
        globeVelLon *= 360 / globeSpeed;
        globeVelLat *= 360 / globeSpeed;
      }
      isDragging = false;
      dragPointerId = null;
      cameraMovedSinceHover = true;
    }
    if (activePointers.size === 0) stageEl.classList.remove("dragging");
    scheduleRender();
  }

  canvasEl.addEventListener("pointerup", endPointer);
  canvasEl.addEventListener("pointercancel", endPointer);

  canvasEl.addEventListener("pointerleave", (event) => {
    if (event.pointerType === "mouse") lastMouse = null;
    pendingHoverEvent = null;
    clearHover(event);
  });

  canvasEl.addEventListener("click", (event) => {
    if (wasDragged) {
      wasDragged = false;
      return;
    }
    const hit = hitTestAt(event.clientX, event.clientY);
    if (hit && hit.type === "country") {
      callbacks.onCountryClick(hit.id);
    }
  });

  const resizeObserver = new ResizeObserver(resizeCanvas);
  resizeObserver.observe(stageEl);
  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();
  prebuildLevelsWhenIdle();

  // api
  function setCountryHover(id, active) {
    hoveredId = active ? id : hoveredId === id ? null : hoveredId;
    scheduleRender();
  }

  function setSelectedId(id) {
    const next = id || null;
    if (selectedId === next) return;
    selectedId = next;
    scheduleRender();
  }

  function setCountryResult(id, kind) {
    if (kind === "correct") {
      correctSet.add(id);
      missedSet.delete(id);
    } else if (kind === "missed") {
      missedSet.add(id);
      correctSet.delete(id);
    }
    stateVersion++;
    scheduleRender();
  }

  function flashWrong(id) {
    wrongUntilById.set(id, performance.now() + 520);
    scheduleRender();
  }

  function clearAllFlashes() {
    if (wrongUntilById.size === 0) return;
    wrongUntilById.clear();
    scheduleRender();
  }

  function clearBeacon() {
    if (!targetEntry) return;
    targetEntry = null;
    scheduleRender();
  }

  function showBeaconOn(entry) {
    targetEntry = entry;
    [targetX, targetY] = projection(entry.coords);
    targetStartMs = performance.now();
    scheduleRender();
  }

  function applyAllStates({ isInScopeFn, correctSet: nextCorrect, missedSet: nextMissed, pinsVisible: showPins }) {
    correctSet = new Set(nextCorrect);
    missedSet = new Set(nextMissed);
    pinsVisible = Boolean(showPins);

    for (let i = 0; i < playableItems.length; i++) {
      const item = playableItems[i];
      item.inScope = Boolean(isInScopeFn(entryById.get(item.id)));
    }
    for (let i = 0; i < pinItems.length; i++) {
      const p = pinItems[i];
      p.inScope = Boolean(isInScopeFn(p.entry));
    }
    stateVersion++;
    scheduleRender();
  }

  function setPinsVisible(visible) {
    pinsVisible = Boolean(visible);
    scheduleRender();
  }

  function startGlobeFlyTo(lon, lat, endK, duration) {
    zoomAnimActive = false;
    globeVelLon = 0;
    globeVelLat = 0;

    const clampedK = clamp(endK, MIN_ZOOM, MAX_ZOOM);
    const endRot0 = wrapLon(-lon);
    const endRot1 = clamp(-lat, -85, 85);
    const deltaRot0 = wrapLon(endRot0 - globeRot[0]);

    flyAnim = {
      mode: "globe",
      startMs: performance.now(),
      duration,
      startLogK: Math.log(globeK),
      endLogK: Math.log(clampedK),
      startRot0: globeRot[0],
      startRot1: globeRot[1],
      deltaRot0,
      endRot0,
      endRot1,
      endK: clampedK,
    };
    scheduleRender();
  }

  function startFlyTo(endCenterX, endCenterY, endK, duration) {
    zoomAnimActive = false;
    velX = 0;
    velY = 0;

    const totalScale = baseScale * camK;
    const startCenterX = (cssWidth / 2 - (camX + baseOffsetX * camK)) / totalScale;
    const startCenterY = (cssHeight / 2 - (camY + baseOffsetY * camK)) / totalScale;
    const clampedK = clamp(endK, MIN_ZOOM, MAX_ZOOM);
    const rawEndX = cssWidth / 2 - (baseOffsetX + endCenterX * baseScale) * clampedK;
    const rawEndY = cssHeight / 2 - (baseOffsetY + endCenterY * baseScale) * clampedK;
    const [endX, endY] = clampCamera(rawEndX, rawEndY, clampedK);

    flyAnim = {
      mode: "flat",
      startMs: performance.now(),
      duration,
      startLogK: Math.log(camK),
      endLogK: Math.log(clampedK),
      startCenterX,
      startCenterY,
      endCenterX,
      endCenterY,
      endK: clampedK,
      endX,
      endY,
    };
    scheduleRender();
  }

  function flyToCoords(lon, lat, scale = 4, duration = 560) {
    if (projectionMode === "globe") {
      startGlobeFlyTo(lon, lat, scale, duration);
      return;
    }
    const [mx, my] = projection([lon, lat]);
    startFlyTo(mx, my, scale, duration);
  }

  function flyToRegion(regionKey) {
    const view = REGION_VIEWS[regionKey] || REGION_VIEWS.world;
    regionPillsEl.querySelectorAll(".pill").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.region === regionKey);
    });
    if (projectionMode === "globe") {
      if (regionKey === "world") {
        startGlobeFlyTo(view[0], view[1], 1, 560);
        return;
      }
      startGlobeFlyTo(view[0], view[1], Math.max(1, view[2] * 0.72), 580);
      return;
    }
    if (regionKey === "world") {
      startFlyTo(BASE_WIDTH / 2, BASE_HEIGHT / 2, 1, 500);
      return;
    }
    flyToCoords(view[0], view[1], view[2], 540);
  }

  function setProjectionMode(mode) {
    const next = mode === "globe" ? "globe" : "flat";
    if (projectionMode === next) return;

    flyAnim = null;
    zoomAnimActive = false;
    velX = 0;
    velY = 0;
    globeVelLon = 0;
    globeVelLat = 0;

    if (next === "globe") {
      const totalScale = baseScale * camK;
      const centerMX = (cssWidth / 2 - (camX + baseOffsetX * camK)) / totalScale;
      const centerMY = (cssHeight / 2 - (camY + baseOffsetY * camK)) / totalScale;
      const inv = projection.invert([centerMX, centerMY]);
      if (inv && Number.isFinite(inv[0]) && Number.isFinite(inv[1])) {
        globeRot = [wrapLon(-inv[0]), clamp(-inv[1], -85, 85)];
      } else {
        globeRot = [-REGION_VIEWS.world[0], -REGION_VIEWS.world[1]];
      }
      globeK = clamp(camK * 0.72, MIN_ZOOM, MAX_ZOOM);
      syncGlobeProjection();
    } else {
      const lon = wrapLon(-globeRot[0]);
      const lat = clamp(-globeRot[1], -85, 85);
      const [mx, my] = projection([lon, lat]);
      camK = clamp(globeK / 0.72, MIN_ZOOM, MAX_ZOOM);
      const rawX = cssWidth / 2 - (baseOffsetX + mx * baseScale) * camK;
      const rawY = cssHeight / 2 - (baseOffsetY + my * baseScale) * camK;
      [camX, camY] = clampCamera(rawX, rawY, camK);
    }

    projectionMode = next;
    cameraMovedSinceHover = true;
    invalidateStaticCache();
    scheduleRender();
  }

  function zoomBy(factor) {
    startSmoothZoomAt(cssWidth / 2, cssHeight / 2, factor);
  }

  return {
    setCountryHover,
    setSelectedId,
    setCountryResult,
    flashWrong,
    clearAllFlashes,
    clearBeacon,
    showBeaconOn,
    applyAllStates,
    setPinsVisible,
    setProjectionMode,
    getProjectionMode: () => projectionMode,
    flyToCoords,
    flyToRegion,
    zoomBy,
    getZoomK: () => (projectionMode === "globe" ? globeK : camK),
  };
}
