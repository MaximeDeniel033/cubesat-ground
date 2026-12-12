import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeBaseUrl,
  buildSmokeChecks,
  validateResponse,
  runSmokeSuite,
} from "../../.github/scripts/smoke-test.mjs";

test("normalizeBaseUrl ajoute un slash final et rejette une URL vide", () => {
  assert.equal(
    normalizeBaseUrl("https://maximedeniel033.github.io/cubesat-ground"),
    "https://maximedeniel033.github.io/cubesat-ground/"
  );
  assert.throws(() => normalizeBaseUrl(""), /SMOKE_BASE_URL/);
});

test("validateResponse vérifie statut, content-type et contenu attendu", () => {
  const [homeCheck] = buildSmokeChecks("https://example.test/");
  assert.equal(
    validateResponse(
      homeCheck,
      200,
      "text/html; charset=utf-8",
      "<h1>Station Sol CubeSat 3U</h1><link href='./styles.css'><script src='./app.js'></script>"
    ),
    null
  );
  assert.match(
    validateResponse(homeCheck, 404, "text/html", ""),
    /HTTP 404/
  );
  assert.match(
    validateResponse(homeCheck, 200, "text/plain", "Station Sol CubeSat 3U"),
    /Content-Type inattendu/
  );
});

test("runSmokeSuite réessaie en cas d'indisponibilité temporaire puis réussit", async () => {
  let calls = 0;
  const mockBodies = new Map([
    ["https://example.test/", ["text/html", "Station Sol CubeSat 3U ./styles.css ./app.js"]],
    ["https://example.test/styles.css", ["text/css", ".container { }"]],
    ["https://example.test/app.js", ["application/javascript", "initApp parseTelemetryFrame"]],
    ["https://example.test/telemetry.js", ["application/javascript", "parseTelemetryFrame evaluatePassWindow"]],
    ["https://example.test/badges/coverage.svg", ["image/svg+xml", "<svg>coverage 95%</svg>"]],
    ["https://example.test/coverage/", ["text/html", "Rapport de couverture des tests"]],
  ]);

  const fakeFetch = async (url) => {
    calls += 1;
    if (calls === 1) {
      return { status: 404, headers: new Headers({ "content-type": "text/html" }), text: async () => "Not Found" };
    }
    const [ct, body] = mockBodies.get(url);
    return { status: 200, headers: new Headers({ "content-type": ct }), text: async () => body };
  };

  const res = await runSmokeSuite("https://example.test", {
    fetchFn: fakeFetch,
    maxAttempts: 2,
    retryDelayMs: 0,
  });
  assert.equal(res.ok, true);
  assert.equal(res.attempts, 2);
  assert.equal(res.checkedCount, 6);
});
