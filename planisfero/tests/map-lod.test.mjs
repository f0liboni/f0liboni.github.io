import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cullTinyParts, decodeArcs, simplifyArc } from "../js/map.js";

const topo = JSON.parse(readFileSync(new URL("../data/countries-50m.json", import.meta.url)));

test("simplifyArc keeps endpoints and reduces vertices", () => {
  const arc = Array.from({ length: 200 }, (_, i) => [i * 0.01, Math.sin(i / 10) * 0.001]);
  const out = simplifyArc(arc, 0.01);
  assert.deepEqual(out[0], arc[0]);
  assert.deepEqual(out.at(-1), arc.at(-1));
  assert.ok(out.length < arc.length / 5, `expected big reduction, got ${out.length}`);
  assert.equal(simplifyArc(arc, 0), arc, "tolerance 0 returns the original arc");
});

test("simplifyArc never collapses a closed ring below 4 points", () => {
  const ring = Array.from({ length: 50 }, (_, i) => {
    const a = (i / 49) * Math.PI * 2;
    return [Math.cos(a) * 0.001, Math.sin(a) * 0.001];
  });
  ring[49] = ring[0].slice();
  const out = simplifyArc(ring, 10);
  assert.ok(out.length >= 4);
  assert.deepEqual(out[0], out.at(-1));
});

test("decodeArcs yields lon/lat within world bounds and keeps arc count", () => {
  const arcs = decodeArcs(topo);
  assert.equal(arcs.length, topo.arcs.length);
  for (const arc of arcs) {
    for (const [x, y] of arc) {
      assert.ok(x >= -180.0001 && x <= 180.0001 && y >= -90.0001 && y <= 90.0001);
    }
  }
});

test("cullTinyParts drops islets but never erases a feature", () => {
  const big = [[[0, 0], [10, 0], [10, 10], [0, 0]]];
  const tiny = [[[50, 50], [50.01, 50], [50.01, 50.01], [50, 50]]];
  const out = cullTinyParts({ type: "MultiPolygon", coordinates: [big, tiny] }, 1);
  assert.equal(out.coordinates.length, 1);
  const onlyTiny = cullTinyParts({ type: "MultiPolygon", coordinates: [tiny] }, 1);
  assert.equal(onlyTiny.coordinates.length, 1, "largest part survives");
  const poly = { type: "Polygon", coordinates: tiny };
  assert.equal(cullTinyParts(poly, 1), poly);
});
