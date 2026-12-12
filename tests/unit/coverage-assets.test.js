import test from "node:test";
import assert from "node:assert/strict";
import {
  parseLcov,
  summarizeCoverage,
  renderBadgeSvg,
  renderCoverageHtml,
} from "../../.github/scripts/generate-coverage-assets.mjs";

const SAMPLE_LCOV = `TN:
SF:src/telemetry.js
FNF:3
FNH:3
LF:40
LH:38
BRF:20
BRH:18
end_of_record
`;

test("parseLcov extrait les métriques par fichier", () => {
  const records = parseLcov(SAMPLE_LCOV);
  assert.equal(records.length, 1);
  assert.equal(records[0].file, "src/telemetry.js");
  assert.equal(records[0].linesHit, 38);
  assert.equal(records[0].linesFound, 40);
  assert.equal(records[0].linesPct, 95);
});

test("summarizeCoverage agrège les totaux et calcule les pourcentages", () => {
  const summary = summarizeCoverage(parseLcov(SAMPLE_LCOV));
  assert.equal(summary.linesPct, 95);
  assert.equal(summary.functionsPct, 100);
  assert.equal(summary.branchesPct, 90);
});

test("renderBadgeSvg génère un badge SVG autonome avec le pourcentage", () => {
  const svg = renderBadgeSvg(95);
  assert.match(svg, /^<svg /);
  assert.match(svg, /95%/);
  assert.match(svg, /#4c1/);
});

test("renderCoverageHtml génère un rapport HTML autonome", () => {
  const records = parseLcov(SAMPLE_LCOV);
  const html = renderCoverageHtml(records, summarizeCoverage(records), "2026-12-12T11:00:00Z");
  assert.match(html, /src\/telemetry\.js/);
  assert.match(html, /95%/);
});
