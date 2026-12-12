import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

/**
 * Parse un rapport LCOV et retourne les métriques par fichier.
 */
export function parseLcov(lcovText, cwd = process.cwd()) {
  if (typeof lcovText !== "string" || lcovText.trim() === "") {
    return [];
  }

  const files = [];
  let current = null;

  for (const rawLine of lcovText.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line.startsWith("SF:")) {
      const rawPath = line.slice(3).trim();
      const relPath = path.isAbsolute(rawPath)
        ? path.relative(cwd, rawPath)
        : rawPath;
      current = {
        file: relPath.replaceAll("\\", "/"),
        lf: null,
        lh: null,
        daTotal: 0,
        daHit: 0,
        fnf: null,
        fnh: null,
        brf: null,
        brh: null,
      };
      continue;
    }

    if (!current) continue;

    if (line === "end_of_record") {
      files.push(finalizeRecord(current));
      current = null;
    } else if (line.startsWith("DA:")) {
      const [, hitsStr] = line.slice(3).split(",");
      current.daTotal += 1;
      if (Number(hitsStr) > 0) current.daHit += 1;
    } else if (line.startsWith("LF:")) {
      current.lf = Number(line.slice(3));
    } else if (line.startsWith("LH:")) {
      current.lh = Number(line.slice(3));
    } else if (line.startsWith("FNF:")) {
      current.fnf = Number(line.slice(4));
    } else if (line.startsWith("FNH:")) {
      current.fnh = Number(line.slice(4));
    } else if (line.startsWith("BRF:")) {
      current.brf = Number(line.slice(4));
    } else if (line.startsWith("BRH:")) {
      current.brh = Number(line.slice(4));
    }
  }

  if (current) {
    files.push(finalizeRecord(current));
  }

  return files;
}

function finalizeRecord(rec) {
  const linesFound = rec.lf ?? rec.daTotal;
  const linesHit = rec.lh ?? rec.daHit;
  const functionsFound = rec.fnf ?? 0;
  const functionsHit = rec.fnh ?? 0;
  const branchesFound = rec.brf ?? 0;
  const branchesHit = rec.brh ?? 0;

  return {
    file: rec.file,
    linesFound,
    linesHit,
    linesPct: computePercent(linesHit, linesFound),
    functionsFound,
    functionsHit,
    functionsPct: computePercent(functionsHit, functionsFound),
    branchesFound,
    branchesHit,
    branchesPct: computePercent(branchesHit, branchesFound),
  };
}

function computePercent(hit, found) {
  if (!found || found <= 0) return null;
  return Math.round((hit / found) * 1000) / 10;
}

export function summarizeCoverage(records) {
  const totals = records.reduce(
    (acc, item) => {
      acc.linesFound += item.linesFound;
      acc.linesHit += item.linesHit;
      acc.functionsFound += item.functionsFound;
      acc.functionsHit += item.functionsHit;
      acc.branchesFound += item.branchesFound;
      acc.branchesHit += item.branchesHit;
      return acc;
    },
    {
      linesFound: 0,
      linesHit: 0,
      functionsFound: 0,
      functionsHit: 0,
      branchesFound: 0,
      branchesHit: 0,
    }
  );

  return {
    ...totals,
    linesPct: computePercent(totals.linesHit, totals.linesFound) ?? 0,
    functionsPct: computePercent(totals.functionsHit, totals.functionsFound),
    branchesPct: computePercent(totals.branchesHit, totals.branchesFound),
  };
}

export function formatPercent(pct) {
  if (pct === null || pct === undefined || Number.isNaN(pct)) return "N/A";
  return Number.isInteger(pct) ? `${pct}%` : `${pct.toFixed(1)}%`;
}

export function pickBadgeColor(pct) {
  if (pct >= 90) return "#4c1";
  if (pct >= 80) return "#97ca00";
  if (pct >= 70) return "#a4a61d";
  if (pct >= 60) return "#dfb317";
  if (pct >= 50) return "#fe7d37";
  return "#e05d44";
}

function escapeXml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function renderBadgeSvg(pct, label = "coverage") {
  const valueText = formatPercent(pct);
  const color = pickBadgeColor(pct);
  const labelWidth = Math.max(54, label.length * 7 + 14);
  const valueWidth = Math.max(44, valueText.length * 7.5 + 14);
  const totalWidth = labelWidth + valueWidth;
  const labelX = Math.round(labelWidth / 2);
  const valueX = Math.round(labelWidth + valueWidth / 2);
  const aria = escapeXml(`${label}: ${valueText}`);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalWidth}" height="20" role="img" aria-label="${aria}">
  <title>${aria}</title>
  <linearGradient id="s" x2="0" y2="100%">
    <stop offset="0" stop-color="#bbb" stop-opacity=".1"/>
    <stop offset="1" stop-opacity=".1"/>
  </linearGradient>
  <clipPath id="r">
    <rect width="${totalWidth}" height="20" rx="3" fill="#fff"/>
  </clipPath>
  <g clip-path="url(#r)">
    <rect width="${labelWidth}" height="20" fill="#555"/>
    <rect x="${labelWidth}" width="${valueWidth}" height="20" fill="${color}"/>
    <rect width="${totalWidth}" height="20" fill="url(#s)"/>
  </g>
  <g fill="#fff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" text-rendering="geometricPrecision" font-size="11">
    <text aria-hidden="true" x="${labelX}" y="15" fill="#010101" fill-opacity=".3">${escapeXml(label)}</text>
    <text x="${labelX}" y="14">${escapeXml(label)}</text>
    <text aria-hidden="true" x="${valueX}" y="15" fill="#010101" fill-opacity=".3">${escapeXml(valueText)}</text>
    <text x="${valueX}" y="14">${escapeXml(valueText)}</text>
  </g>
</svg>
`;
}

export function renderCoverageHtml(records, summary, generatedAt = new Date().toISOString()) {
  const rows = records
    .map(
      (r) => `        <tr>
          <td><code>${escapeXml(r.file)}</code></td>
          <td>${formatPercent(r.linesPct)} (${r.linesHit}/${r.linesFound})</td>
          <td>${formatPercent(r.functionsPct)} (${r.functionsHit}/${r.functionsFound})</td>
          <td>${formatPercent(r.branchesPct)} (${r.branchesHit}/${r.branchesFound})</td>
        </tr>`
    )
    .join("\n");

  return `<!doctype html>
<html lang="fr">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Rapport de couverture — Station Sol CubeSat 3U</title>
    <style>
      body { font-family: system-ui, -apple-system, sans-serif; margin: 2rem auto; max-width: 900px; padding: 0 1rem; color: #0f172a; background: #f8fafc; }
      h1 { margin-bottom: 0.25rem; }
      .meta { color: #475569; margin-bottom: 1.5rem; }
      .cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 1rem; margin-bottom: 1.5rem; }
      .card { background: #fff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 1rem; }
      .card strong { display: block; font-size: 1.5rem; margin-top: 0.25rem; }
      table { width: 100%; border-collapse: collapse; background: #fff; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; }
      th, td { text-align: left; padding: 0.75rem 1rem; border-bottom: 1px solid #e2e8f0; }
      th { background: #f1f5f9; }
      a { color: #0369a1; }
    </style>
  </head>
  <body>
    <h1>Rapport de couverture des tests</h1>
    <p class="meta">Station Sol CubeSat 3U — Généré le ${escapeXml(generatedAt)} · <a href="../">Retour à l'application</a></p>
    <section class="cards">
      <div class="card"><span>Lignes</span><strong>${formatPercent(summary.linesPct)}</strong><small>${summary.linesHit}/${summary.linesFound}</small></div>
      <div class="card"><span>Fonctions</span><strong>${formatPercent(summary.functionsPct)}</strong><small>${summary.functionsHit}/${summary.functionsFound}</small></div>
      <div class="card"><span>Branches</span><strong>${formatPercent(summary.branchesPct)}</strong><small>${summary.branchesHit}/${summary.branchesFound}</small></div>
    </section>
    <table>
      <thead>
        <tr>
          <th>Fichier</th>
          <th>Lignes</th>
          <th>Fonctions</th>
          <th>Branches</th>
        </tr>
      </thead>
      <tbody>
${rows || '        <tr><td colspan="4">Aucune donnée de couverture disponible.</td></tr>'}
      </tbody>
    </table>
  </body>
</html>
`;
}

export function generateCoverageAssets({
  lcovPath = "coverage/lcov.info",
  badgeOutPath = "badges/coverage.svg",
  htmlOutPath = "coverage/index.html",
} = {}) {
  const lcovText = fs.readFileSync(lcovPath, "utf8");
  const records = parseLcov(lcovText);
  const summary = summarizeCoverage(records);

  fs.mkdirSync(path.dirname(badgeOutPath), { recursive: true });
  fs.mkdirSync(path.dirname(htmlOutPath), { recursive: true });

  fs.writeFileSync(badgeOutPath, renderBadgeSvg(summary.linesPct), "utf8");
  fs.writeFileSync(htmlOutPath, renderCoverageHtml(records, summary), "utf8");

  return { records, summary };
}

const isCliEntry =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isCliEntry) {
  const { summary } = generateCoverageAssets();
  console.log(
    `Coverage badge & report generated: ${formatPercent(summary.linesPct)} lines (${summary.linesHit}/${summary.linesFound})`
  );
}
