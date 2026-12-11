---
name: playwright-e2e-verification
description: >-
  Runbook for writing, executing, and debugging Playwright acceptance tests in
  tests/e2e/ against the local http-server instance. Use when creating or fixing
  E2E specs, investigating UI regressions, or troubleshooting Playwright failures.
---

# Tests d'acceptation Playwright (`tests/e2e/`)

## Configuration active (`playwright.config.js`)

- Répertoire des specs : `./tests/e2e` (`*.spec.js`).
- `baseURL` : `http://127.0.0.1:4173`.
- `webServer` : Playwright démarre automatiquement `npx http-server src -p 4173 -c-1` (`reuseExistingServer: !process.env.CI`).
- Navigateur : Chromium headless (`timeout: 30_000`).

## Écrire un test d'acceptation robuste

1. Naviguer vers `"/"` avec `await page.goto("/")`.
2. Préférer les localisateurs accessibles (`page.getByRole(...)`, `page.getByLabel(...)`) ou les contrats DOM stables de `src/index.html` :
   - `#elevation-input` et `#pass-status` (`role="status"`)
   - `#telemetry-form`, `#telemetry-input`, `button[type="submit"]`
   - `#feedback` (`role="status"`, classes `feedback ok|alert|error`)
   - `#telemetry-rows` (`<tbody>` du journal de télémétrie)
3. Vérifier les effets visibles côté utilisateur (texte affiché, nombre de lignes dans `#telemetry-rows`, réinitialisation du champ `#telemetry-input`).
4. Éviter les `waitForTimeout` fixes ; s'appuyer sur les assertions auto-retry d'`expect(locator)`.

## Exécution et diagnostic

- Lancer toute la suite E2E :
  ```bash
  npm run test:e2e
  ```
- Lancer un fichier ou un scénario ciblé :
  ```bash
  npx playwright test tests/e2e/station.spec.js
  ```
- Si Chromium manque en environnement neuf ou CI :
  ```bash
  npx playwright install --with-deps --only-shell chromium
  ```
- En cas d'échec, inspecter la sortie console et le rapport généré dans `playwright-report/` (publié aussi comme artifact par la CI en cas d'échec).
