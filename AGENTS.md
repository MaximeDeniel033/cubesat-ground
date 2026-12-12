# AGENTS.md — Station Sol CubeSat 3U (MVP)

Instructions de projet pour les agents travaillant sur ce dépôt.

## 1. Vue d'ensemble et pile technique

Application web statique (**Vanilla JS**, **ES Modules**, `"type": "module"`) simulant l'interface de réception, de décodage et d'archivage de télémétrie d'une station sol CubeSat 3U.

- **Runtime** : Node.js `>=22` en local (CI sur Node `24`). Aucun bundler, aucun transpileur, aucune dépendance runtime côté navigateur.
- **Serveur local** : `http-server src -p 4173 -c-1` (`npm start`), accessible sur `http://127.0.0.1:4173`.
- **Tests unitaires** : Runner natif Node.js (`node --test tests/unit/*.test.js` via `npm run test:unit`) avec `node:assert/strict`.
- **Tests d'acceptation / E2E** : Playwright (`@playwright/test`, `tests/e2e/*.spec.js` via `npm run test:e2e`), configuré dans `playwright.config.js`.
- **CI/CD** : GitHub Actions (`.github/workflows/ci-cd.yml`) :
  - `test-and-verify` : `npm ci` → `npm run test:unit` → `npx playwright install --with-deps --only-shell chromium` → `npm run test:e2e`.
  - `deploy-pages` : déploie uniquement le dossier `src/` sur GitHub Pages lors d'un `push` sur `main` si `test-and-verify` réussit.

## 2. Architecture du dépôt

- `src/index.html` : interface opérateur (en français).
- `src/styles.css` : feuille de styles statique.
- `src/app.js` : initialisation DOM (`initApp(doc = document)`), gestion des événements et rendu du journal.
- `src/telemetry.js` : logique métier pure (`parseTelemetryFrame`, `evaluatePassWindow`).
- `tests/unit/` : tests unitaires de la logique métier (`node --test`).
- `tests/e2e/` : tests d'acceptation de bout en bout (`@playwright/test`).

## 3. Règles domaine et invariants

- **Format `v1`** : `SAT1|BAT:85|TEMP:21|MODE:NOMINAL`
- **Format `v2`** : `V2|SAT1|BAT:64|TEMP:28|SOLAR:1|MODE:PAYLOAD`
- **Validation et alerte** : une trame sans `BAT` ou `TEMP` numérique valide est rejetée (`valid: false`). Si valide, `alert: true` si `BAT < 20` ou `TEMP > 45`.
- **Fenêtre de passage** : `evaluatePassWindow(elevationDeg, minElevationDeg = 15)` retourne `visible: elevationDeg >= minElevationDeg`.
- **Déploiement statique** : tout le code exécuté dans le navigateur doit résider dans `src/` et utiliser uniquement des chemins relatifs (`./styles.css`, `./app.js`, `./telemetry.js`) sans étape de build.

## 4. Workflow ATDD obligatoire

Tout ajout ou modification de fonctionnalité suit le cycle **ATDD (Acceptance Test-Driven Development)** :

1. **Spécifier** : formaliser les critères d'acceptation au format *Étant donné / Quand / Alors* (cas nominaux, bornes, erreurs).
2. **Test d'acceptation rouge (`tests/e2e/*.spec.js`)** : écrire d'abord le test Playwright correspondant à la valeur métier attendue, puis exécuter `npm run test:e2e` pour vérifier qu'il échoue pour la bonne raison.
3. **Boucle TDD interne (`tests/unit/*.test.js` + `src/`)** : pour toute logique métier ou de validation, écrire le test unitaire `node --test` qui échoue (`npm run test:unit`), implémenter le code minimal dans `src/telemetry.js`, puis refactorer. Brancher ensuite l'interface dans `src/app.js` / `src/index.html` / `src/styles.css`.
4. **Validation verte complète** : exécuter `npm test` (`test:unit` + `test:e2e`) après les dernières modifications et vérifier qu'aucun test n'est ignoré ni cassé.

## 5. Commandes de référence

- `npm start` : lance le serveur statique sur `http://127.0.0.1:4173`.
- `npm run test:unit` : exécute les tests unitaires Node.js.
- `npm run test:e2e` : exécute les tests fonctionnels Playwright.
- `npm test` : exécute la suite complète (unitaires puis E2E).

## 6. Compétences projet disponibles (`.agents/skills/`)

- `atdd-feature-cycle` : guide pas à pas d'implémentation d'une fonctionnalité en ATDD.
- `playwright-e2e-verification` : écriture et débogage des tests d'acceptation Playwright.
- `telemetry-domain-tdd` : évolution et tests unitaires du parseur de télémétrie et des fenêtres de passage.
- `ci-cd-pages-check` : vérification de conformité avec le pipeline GitHub Actions et GitHub Pages.
- `github-coverage-badge` : ajout d'un badge SVG de couverture et d'un rapport HTML sans service tiers via GitHub Actions et GitHub Pages.
