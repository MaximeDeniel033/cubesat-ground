---
name: ci-cd-pages-check
description: >-
  Verifies that local changes satisfy the GitHub Actions CI/CD workflow
  (.github/workflows/ci-cd.yml) and GitHub Pages static deployment constraints.
  Use before committing, pushing to main, or opening a pull request.
---

# Vérification CI/CD et GitHub Pages

## Contraintes du workflow `.github/workflows/ci-cd.yml`

1. **Installation reproductible** : toute nouvelle dépendance de dev doit être reflétée dans `package.json` et `package-lock.json` (`npm ci` exécuté en CI sur Node `24`).
2. **Job `test-and-verify`** :
   - Exécute `npm run test:unit` puis `npm run test:e2e` (Chromium headless).
   - Un seul échec bloque `deploy-pages`.
3. **Job `deploy-pages`** :
   - Déploie uniquement le répertoire `src/` (`actions/upload-pages-artifact@v5` avec `path: "src"`).
   - S'exécute uniquement sur `push` vers `main`.

## Checklist de validation avant push

1. Vérifier qu'aucun fichier dans `src/` ne référence un chemin extérieur à `src/` (pas d'import depuis `../` ou `node_modules`).
2. Vérifier que les chemins HTML/CSS/JS dans `src/index.html` et `src/app.js` sont relatifs (`./styles.css`, `./app.js`, `./telemetry.js`) afin de fonctionner sous un sous-chemin GitHub Pages (`/<repo>/`).
3. Exécuter la suite complète en local :
   ```bash
   npm test
   ```
4. Contrôler les fichiers modifiés (`git status`) pour éviter d'inclure des rapports générés (`playwright-report/`, `test-results/`) ou fichiers temporaires.
