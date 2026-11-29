# frappe — Typing Trainer

Entraîneur de frappe au clavier (AZERTY, FR/EN) construit avec React, Vite, TypeScript et Tailwind CSS.

## Prérequis

- Node.js 22 (voir `.nvmrc`)

## Démarrer

```bash
npm ci
npm run dev
```

## Scripts

| Commande               | Rôle                                         |
| ---------------------- | -------------------------------------------- |
| `npm run dev`          | Serveur de développement Vite                |
| `npm run build`        | Vérification des types puis build production |
| `npm run preview`      | Sert le build de production en local         |
| `npm run lint`         | ESLint (aucun avertissement toléré)          |
| `npm run typecheck`    | Vérification TypeScript                      |
| `npm run format`       | Formate le code avec Prettier                |
| `npm run format:check` | Vérifie le formatage (utilisé par la CI)     |
| `npm test`             | Vitest en mode watch                         |
| `npm run test:run`     | Vitest en une passe (utilisé par la CI)      |

La CI GitHub Actions lance formatage, lint, types, tests et build sur chaque pull request.

## Architecture

```
src/
  main.tsx              point d'entrée
  app/App.tsx           assemblage des onglets (état partagé, moteur de frappe)
  app/Header.tsx        en-tête : logo, onglets, objectif du jour
  app/routes.ts         onglets liés à l'adresse (#/entrainement, #/lecons, …)
  features/
    typing/             moteur pur (engine.ts), hook React, génération de texte, zone de frappe, résultats
    lessons/            catalogue des leçons, progression, liste
    stats/              historique des parties, page de statistiques
    keyboard/           clavier virtuel et heatmap des erreurs
    goals/              objectif du jour et série de jours
    settings/           page Réglages : thèmes, son, objectif, données
  shared/storage.ts     seul accès à localStorage (données versionnées et migrées)
  shared/usePopover.ts  menus déroulants (fermeture au clic extérieur / Échap)
  shared/ui/            composants d'interface communs (titre de page, carte, interrupteur…)
```

Règles :

- Le moteur de frappe (`features/typing/engine.ts`) ne dépend ni de React ni du DOM.
- Aucun accès direct à `localStorage` en dehors de `shared/storage.ts`.
- Chaque module pur a ses tests à côté de lui (`*.test.ts`).
