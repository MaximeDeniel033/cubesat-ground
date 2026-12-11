---
name: atdd-feature-cycle
description: >-
  Guides the full Acceptance Test-Driven Development (ATDD) workflow for this CubeSat
  ground station project using Playwright E2E acceptance specs and Node.js unit tests.
  Use when implementing a new feature, user story, or bug fix in ATDD.
---

# Cycle de développement ATDD (`cubesat-ground`)

Suivre ce cycle en quatre phases pour toute nouvelle fonctionnalité ou correction comportementale.

## 1. Spécifier les critères d'acceptation

Avant d'écrire du code, formuler les critères d'acceptation en *Étant donné / Quand / Alors* :
- **Nominal** : comportement attendu dans l'interface opérateur (`src/index.html` / `src/app.js`).
- **Bornes / seuils** : ex. batterie `< 20`, température `> 45`, élévation `>= 15°`.
- **Cas d'erreur** : trames vides, champs mal formés ou manquants.

## 2. Phase Rouge externe — Test d'acceptation Playwright

1. Ajouter ou compléter un scénario dans `tests/e2e/station.spec.js` (ou un nouveau `tests/e2e/*.spec.js`).
2. Exécuter uniquement les tests E2E :
   ```bash
   npm run test:e2e
   ```
3. Vérifier que le nouveau test **échoue pour la raison métier attendue** (comportement absent, et non erreur de syntaxe ou mauvais sélecteur).

## 3. Boucle TDD interne — Logique métier et UI

Si la fonctionnalité modifie le décodage de trames ou les calculs de fenêtre de passage :
1. Écrire d'abord les cas unitaires dans `tests/unit/telemetry.test.js` (`node:test` + `node:assert/strict`).
2. Lancer `npm run test:unit` et confirmer l'échec (Rouge).
3. Implémenter le code minimal dans `src/telemetry.js` sans dépendance DOM jusqu'à ce que `npm run test:unit` passe (Vert).
4. Refactorer si nécessaire en gardant `npm run test:unit` vert.

Côté interface :
1. Mettre à jour `src/index.html`, `src/styles.css` et `src/app.js` en utilisant exclusivement des ES Modules relatifs.
2. Conserver le rendu statique compatible GitHub Pages (aucune étape de build).

## 4. Phase Verte — Validation complète

1. Lancer la suite complète :
   ```bash
   npm test
   ```
2. Confirmer que tous les tests unitaires (`node --test`) et fonctionnels (Playwright) passent sans test ignoré ni régression.
