# AGENTS.md — Suite de tests ATDD (`tests/`)

Règles applicables à tous les fichiers sous `tests/`.

## Pyramide de tests et rôle de chaque dossier

1. **`tests/e2e/*.spec.js` (Acceptation / ATDD — `@playwright/test`)** :
   - Valident le comportement visible par l'opérateur dans un navigateur réel (Chromium headless).
   - Doivent être rédigés **avant** l'implémentation d'une nouvelle fonctionnalité (phase Rouge de l'ATDD).
   - Privilégier les assertions comportementales et les sélecteurs accessibles (`getByRole`, `getByLabel`, texte visible, `role="status"`).
   - Ne pas dépendre de l'ordre d'exécution d'autres tests ni d'un état persistant entre scénarios (`page.goto("/")` repart d'un état vierge).
2. **`tests/unit/*.test.js` (TDD interne — `node:test` + `node:assert/strict`)** :
   - Testent les fonctions pures de `src/telemetry.js` (parsing `v1`/`v2`, cas limites, erreurs, fenêtres de passage).
   - Ne doivent jamais dépendre du réseau, du navigateur ni du système de fichiers.

## Discipline ATDD

- Ne pas modifier ou assouplir un test d'acceptation existant pour faire passer une régression : corriger le code applicatif ou clarifier explicitement le critère métier.
- Ne jamais laisser un test `test.skip` ou commenté par accident lors de la finalisation d'une story (sauf mention explicite dans le code d'atelier, à traiter si la story porte dessus).
- Exécuter `npm run test:unit` après les changements dans `src/telemetry.js` et `npm test` avant de conclure toute tâche.
