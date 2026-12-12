import path from "node:path";
import { pathToFileURL } from "node:url";

export function normalizeBaseUrl(rawUrl) {
  if (typeof rawUrl !== "string" || rawUrl.trim() === "") {
    throw new Error("SMOKE_BASE_URL est manquante ou vide");
  }
  const trimmed = rawUrl.trim();
  return trimmed.endsWith("/") ? trimmed : `${trimmed}/`;
}

export function buildSmokeChecks(baseUrl) {
  const root = normalizeBaseUrl(baseUrl);
  return [
    {
      name: "Page d'accueil",
      url: root,
      expectedContentType: "text/html",
      expectedSnippets: ["Station Sol CubeSat 3U", "./styles.css", "./app.js"],
    },
    {
      name: "Feuille de styles",
      url: `${root}styles.css`,
      expectedContentType: "text/css",
      expectedSnippets: [".container"],
    },
    {
      name: "Module applicatif",
      url: `${root}app.js`,
      expectedContentType: "javascript",
      expectedSnippets: ["initApp", "parseTelemetryFrame"],
    },
    {
      name: "Module domaine télémétrie",
      url: `${root}telemetry.js`,
      expectedContentType: "javascript",
      expectedSnippets: ["parseTelemetryFrame", "evaluatePassWindow"],
    },
    {
      name: "Badge SVG de couverture",
      url: `${root}badges/coverage.svg`,
      expectedContentType: "image/svg+xml",
      expectedSnippets: ["<svg", "coverage", "%"],
    },
    {
      name: "Rapport HTML de couverture",
      url: `${root}coverage/`,
      expectedContentType: "text/html",
      expectedSnippets: ["Rapport de couverture des tests"],
    },
  ];
}

export function validateResponse(check, status, contentType, body) {
  if (status !== 200) {
    return `${check.name} (${check.url}) a répondu HTTP ${status} au lieu de 200`;
  }
  if (
    check.expectedContentType &&
    !String(contentType || "").toLowerCase().includes(check.expectedContentType)
  ) {
    return `${check.name} (${check.url}) a un Content-Type inattendu : "${contentType}"`;
  }
  for (const snippet of check.expectedSnippets) {
    if (!body.includes(snippet)) {
      return `${check.name} (${check.url}) ne contient pas "${snippet}"`;
    }
  }
  return null;
}

export async function runSmokeSuite(
  baseUrl,
  { fetchFn = fetch, maxAttempts = 6, retryDelayMs = 5000 } = {}
) {
  const checks = buildSmokeChecks(baseUrl);
  let lastErrors = [];

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    lastErrors = [];
    for (const check of checks) {
      try {
        const res = await fetchFn(check.url, {
          headers: { "Cache-Control": "no-cache" },
        });
        const body = await res.text();
        const err = validateResponse(
          check,
          res.status,
          res.headers.get("content-type"),
          body
        );
        if (err) lastErrors.push(err);
      } catch (err) {
        lastErrors.push(`${check.name} (${check.url}) inaccessible : ${err.message}`);
      }
    }

    if (lastErrors.length === 0) {
      return { ok: true, attempts: attempt, checkedCount: checks.length };
    }

    if (attempt < maxAttempts && retryDelayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
    }
  }

  throw new Error(
    `Échec du test de fumée après ${maxAttempts} tentative(s) :\n- ${lastErrors.join("\n- ")}`
  );
}

const isCliEntry =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isCliEntry) {
  const targetUrl = process.env.SMOKE_BASE_URL || process.argv[2];
  const result = await runSmokeSuite(targetUrl);
  console.log(
    `Smoke test réussi sur ${normalizeBaseUrl(targetUrl)} (${result.checkedCount} points de contrôle en ${result.attempts} tentative(s)).`
  );
}
