---
name: telemetry-domain-tdd
description: >-
  Guides unit-level TDD for telemetry frame parsing (v1/v2), alert evaluation,
  and satellite pass window calculations in src/telemetry.js using Node.js native
  test runner (node --test). Use when modifying parsing rules, validation, or alerts.
---

# TDD du domaine télémétrie (`src/telemetry.js`)

## Contrat métier actuel

- `parseTelemetryFrame(rawLine)` :
  - Rejette les entrées non-chaînes, vides, sans identifiant satellite, sans champs après l'identifiant, ou avec champ sans `:` (`{ valid: false, error: "..." }`).
  - Format `v1` : `SAT1|BAT:85|TEMP:21|MODE:NOMINAL` (`solarActive: null`).
  - Format `v2` : `V2|SAT1|BAT:64|TEMP:28|SOLAR:1|MODE:PAYLOAD` (`solarActive: fields.SOLAR === "1"`).
  - Alerte : `alert: true` si `Number.isNaN(battery) || battery < 20 || Number.isNaN(temp) || temp > 45`.
  - Note existante dans le dépôt : vérifier attentivement la gestion des trames tronquées (ex. absence de `TEMP`, mentionnée en commentaire dans `src/telemetry.js` et `tests/unit/telemetry.test.js`).
- `evaluatePassWindow(elevationDeg, minElevationDeg = 15)` :
  - Lève `Error("Élévation invalide")` si `elevationDeg` n'est pas un nombre ou vaut `NaN`.
  - Retourne `{ visible: elevationDeg >= minElevationDeg, elevationDeg, minElevationDeg }`.

## Boucle TDD (`node --test`)

1. Ouvrir `tests/unit/telemetry.test.js` et ajouter un test avec `test(...)` (`node:test`) et `assert.*` (`node:assert/strict`).
2. Exécuter :
   ```bash
   npm run test:unit
   ```
   Vérifier que le nouveau test échoue avant modification de `src/telemetry.js`.
3. Implémenter l'évolution dans `src/telemetry.js` en maintenant la fonction pure (aucun accès DOM).
4. Relancer `npm run test:unit` puis `npm test` pour confirmer l'absence de régression dans l'UI.
