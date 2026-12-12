---
name: github-coverage-badge
description: >-
  Guides adding a self-hosted test coverage badge and clickable HTML coverage report
  to a GitHub repository using GitHub Actions and GitHub Pages (or a gh-pages branch)
  without third-party services or main-branch badge commits. Use when setting up CI
  coverage reporting, SVG badge generation, or README coverage badges.
---

# Badge de couverture GitHub sans service tiers

Procédure réutilisable pour mesurer la couverture de tests en CI, générer un badge SVG local et un rapport HTML cliquable, puis les publier via GitHub Pages sans service externe (ni Codecov/Coveralls/Shields.io) et sans polluer l'historique de `main`.

## Principes directeurs

1. **Aucun service tiers** : la mesure, la génération du badge SVG et l'hébergement restent intégralement dans GitHub Actions + GitHub Pages.
2. **Historique `main` propre** : ne jamais commiter le badge généré sur `main` (ignorer `coverage/` et `badges/` dans `.gitignore`).
3. **Badge cliquable** : le badge affiché dans `README.md` pointe vers le rapport HTML de couverture.

## Étapes d'implémentation

### 1. Mesurer la couverture en local / CI

Configurer un script de couverture qui produit un fichier standard (ex. `coverage/lcov.info` ou `coverage/coverage-summary.json`) :

- **Node.js `>= 22` natif (`node --test`)** :
  ```bash
  node -e "require('node:fs').mkdirSync('coverage',{recursive:true})" && \
    node --test --experimental-test-coverage \
    --test-coverage-include="src/**/*.js" \
    --test-reporter=spec --test-reporter-destination=stdout \
    --test-reporter=lcov --test-reporter-destination=coverage/lcov.info \
    tests/unit/*.test.js
  ```
- **Autres écosystèmes** : activer la sortie LCOV/JSON/CSV du runner (Jest/Vitest `json-summary`/`lcov`, Pytest `--cov-report=lcov`, JaCoCo CSV/HTML) sans envoyer les données hors du runner.

### 2. Générer le badge SVG et le rapport HTML localement

Pour un projet Node.js produisant `coverage/lcov.info`, copier ou exécuter [generate-coverage-assets.mjs](./scripts/generate-coverage-assets.mjs) (zéro dépendance externe) afin de produire :
- `badges/coverage.svg` (badge SVG autonome avec seuil de couleur)
- `coverage/index.html` (rapport HTML autonome par fichier : lignes, fonctions, branches)

Ajouter `coverage` et `badges` dans `.gitignore`.

### 3. Publier via GitHub Actions sans polluer `main`

Choisir le mode adapté aux permissions et à la visibilité du dépôt :

- **Option A — Dépôt public avec `actions/deploy-pages` (recommandé si Pages est déjà déployé par Actions)** :
  1. Dans le job de tests (`test-and-verify`), exécuter la couverture, générer `badges/coverage.svg` + `coverage/index.html`, puis uploader un artefact `coverage-assets` contenant `badges/` et `coverage/`.
  2. Dans le job `deploy-pages` (`permissions: pages: write`, `id-token: write`), assembler un dossier `_site/` contenant les fichiers du site (ex. `src/`) + `coverage-assets`, puis déployer `_site/` avec `actions/upload-pages-artifact` et `actions/deploy-pages`.
- **Option B — Dépôt privé ou publication dédiée sur branche `gh-pages`** :
  1. Publier le dossier contenant le rapport HTML et `badges/coverage.svg` vers la branche `gh-pages` (ex. action de déploiement `gh-pages`).
  2. Utiliser le lien GitHub raw avec `?raw=true` dans `README.md` pour éviter l'expiration des jetons temporaires sur dépôt privé :
     `https://github.com/<owner>/<repo>/raw/gh-pages/badges/coverage.svg?raw=true`

### 4. Ajouter le badge dans `README.md`

- **Dépôt public (GitHub Pages)** :
  ```markdown
  [![Couverture des tests](https://<owner>.github.io/<repo>/badges/coverage.svg)](https://<owner>.github.io/<repo>/coverage/)
  ```
- **Dépôt privé (`gh-pages` + `?raw=true`)** :
  ```markdown
  [![Couverture des tests](https://github.com/<owner>/<repo>/raw/gh-pages/badges/coverage.svg?raw=true)](https://<owner>.github.io/<repo>/coverage/)
  ```

## Validation

1. Exécuter localement la commande de couverture puis le générateur et vérifier la création de `badges/coverage.svg` et `coverage/index.html`.
2. Vérifier que `git status` n'inclut pas `coverage/` ni `badges/` dans les fichiers suivis.
3. Vérifier dans le workflow que :
   - un échec des tests bloque le job de déploiement (`needs: test-and-verify`) ;
   - les permissions restent minimales (`contents: read` par défaut, `pages: write` / `id-token: write` uniquement sur le job Pages) ;
   - après le premier run sur `main`, l'URL du badge SVG et l'URL du rapport HTML répondent en `200`.
