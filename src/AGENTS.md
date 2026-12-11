# AGENTS.md — Code source navigateur (`src/`)

Règles applicables à tous les fichiers sous `src/`.

## Contraintes techniques

- **Aucune étape de build** : les fichiers de `src/` sont servis tels quels par `http-server` en local et publiés directement sur GitHub Pages par `.github/workflows/ci-cd.yml` (`path: "src"`).
- **ES Modules natifs uniquement** : utiliser des imports relatifs avec extension explicite (ex. `import { parseTelemetryFrame } from "./telemetry.js";`). Ne jamais importer de package depuis `node_modules` dans `src/`.
- **Séparation logique / DOM** :
  - `src/telemetry.js` doit rester pur (aucune dépendance au DOM, `window` ou `document`) afin d'être testable directement avec `node --test`.
  - `src/app.js` gère le DOM via `initApp(doc = document)` et ne doit pas contenir de règles métier dupliquées.

## Contrats UI et accessibilité (tests Playwright)

- Conserver les rôles ARIA et identifiants utilisés par les spécifications d'acceptation (`#elevation-input`, `#pass-status`, `#telemetry-form`, `#telemetry-input`, `#feedback`, `#telemetry-rows`, `role="status"`).
- Lors d'un ajout d'UI dans `src/index.html`, associer systématiquement les champs de formulaire à un `<label for="...">` et utiliser des éléments sémantiques (`button`, `table`, `role="status"`) pour permettre des sélecteurs Playwright robustes.
- Préserver la langue française des libellés et messages utilisateur affichés dans l'interface.
