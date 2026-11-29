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
