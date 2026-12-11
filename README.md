# frappe — Typing Trainer

Entraîneur de frappe au clavier (AZERTY, BÉPO ou QWERTY ; FR/EN) construit avec React, Vite, TypeScript et Tailwind CSS.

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
| `npm run e2e`          | Tests de bout en bout Playwright             |

La CI GitHub Actions lance formatage, lint, types, tests, build et tests de
bout en bout sur chaque pull request.

### Tests de bout en bout

Dans `e2e/`, avec [Playwright](https://playwright.dev) : les parcours
importants (accueil, leçon réussie, entraînement, réglages, rappels, hors
ligne, inscription et connexion) sur ordinateur et sur mobile. Ils tournent sur
un build de production (`npm run build:e2e`, comptes activés par `.env.e2e`) ;
le serveur Supabase est simulé, aucune requête ne sort.

`e2e/a11y.spec.ts` passe chaque écran (thèmes jour et nuit) au crible
d'[axe-core](https://github.com/dequelabs/axe-core) : WCAG 2.2 niveaux A et AA,
contrastes compris. Une leçon se fait aussi entièrement au clavier.

```bash
npx playwright install chromium   # une fois
npm run e2e
```

## Application installable (PWA)

frappe s'installe comme une application (Chrome, Edge, Android, iPhone) et
fonctionne sans connexion. Le service worker (`src/sw/sw.ts`) est compilé par
[vite-plugin-pwa](https://vite-pwa-org.netlify.app) (stratégie
`injectManifest`) au moment du build : il n'est pas actif avec `npm run dev`.

Pour l'essayer en local :

```bash
npm run build
npm run preview
```

Puis ouvrir l'adresse affichée et cliquer sur « Installer » dans la barre
d'adresse (ou Réglages → Application). Les mises à jour sont proposées dans
l'app, jamais imposées pendant une partie.

Les icônes de `public/` ont été générées depuis `public/icon.svg` avec
[@vite-pwa/assets-generator](https://vite-pwa-org.netlify.app/assets-generator/)
(préréglage `minimal-2023`, fond `#0f1114` pour les icônes masquables).

## Page de présentation et référencement

- `decouvrir/index.html` : page publique statique (HTML et CSS, sans
  JavaScript) qui présente frappe, avec une FAQ. Deuxième entrée du build Vite.
- `index.html` et la présentation ont titre, description, lien canonique,
  aperçu de partage (Open Graph, `public/og-image.png`, 1200 × 630) et données
  structurées schema.org.
- `robots.txt` et `sitemap.xml` sont produits au build (`vite.config.ts`).
  L'adresse du site vient de la variable `SITE_URL` (par défaut
  `https://typing-trainer-9pg.pages.dev`) : à définir dans Cloudflare Pages en
  cas de nom de domaine.
- `public/clac.svg` : rendu statique de `<Mascot mood="wave">`, utilisé par la
  présentation et l'image d'aperçu.

## Rappels d'entraînement

Réglages → Pratique → « Rappel quotidien » : une notification par jour, à
l'heure choisie, si l'objectif du jour n'est pas encore atteint (« Ta série
de 5 jours est en jeu »). Jamais pendant que l'app est sous les yeux.

- La page garde un instantané (réglages, série, temps du jour) dans
  IndexedDB, que le service worker relit (`src/features/reminders`).
- App ouverte dans un onglet caché : vérification toutes les 5 minutes.
- App fermée : [Periodic Background Sync](https://developer.mozilla.org/docs/Web/API/Web_Periodic_Background_Synchronization_API)
  réveille le service worker (Chrome, Edge, Android, app installée ; le
  navigateur choisit le rythme). Ailleurs, pas de rappel app fermée : il
  faudrait des notifications push envoyées par un serveur.

## Comptes (facultatif)

Les comptes utilisent [Supabase Auth](https://supabase.com/docs/guides/auth)
par e-mail et mot de passe (8 caractères au moins, lettres et chiffres) :
inscription avec confirmation de l'adresse, connexion, mot de passe oublié
(lien de réinitialisation), changement depuis le profil. Les liens des e-mails
utilisent le flux implicite : ils marchent aussi ouverts dans une autre fenêtre
ou un autre navigateur.

Dans le tableau de bord Supabase :

- Authentication → Sign In / Providers → Email : laisser « Confirm email »
  activé, et régler la longueur minimale du mot de passe à 8.
- Authentication → URL Configuration : Site URL de production, et les adresses
  de l'app (production, aperçus, `http://localhost:5173`) dans Redirect URLs.

Sans configuration, les comptes sont désactivés et l'app fonctionne sur
l'appareil seul.

Copier `.env.example` en `.env` et renseigner :

- `VITE_SUPABASE_URL` : adresse du projet (`https://xxxx.supabase.co`) ;
- `VITE_SUPABASE_PUBLISHABLE_KEY` : clé publique (« publishable »).

Ces deux valeurs sont publiques par conception (la sécurité repose sur les
règles d'accès de la base). En production, elles sont définies dans les
variables d'environnement de Cloudflare Pages.

La bibliothèque Supabase est chargée à la demande, seulement si l'utilisateur
se connecte : le premier écran n'est pas alourdi.

### Synchronisation

Une fois connecté, les progrès (historique, leçons, objectif du jour, carte
des erreurs) sont les mêmes sur tous les appareils, y compris hors ligne :

- tout est d'abord enregistré sur l'appareil ; l'app ne dépend jamais du
  réseau pour fonctionner ;
- à la connexion, après chaque partie, au retour du réseau et quand l'app
  revient au premier plan, elle lit les données du compte, les **fusionne**
  avec celles de l'appareil, puis envoie le résultat ;
- les fusions sont commutatives et idempotentes (parties identifiées,
  compteurs par appareil, effacements datés) : aucune partie n'est perdue ni
  comptée deux fois, quel que soit l'ordre des synchronisations ;
- l'écriture n'a lieu que si les données du compte n'ont pas changé depuis la
  lecture (numéro de révision) ; sinon l'app relit et recommence.

Les données sont dans la table `user_data` (une ligne par compte, protégée par
la sécurité au niveau des lignes : chaque compte n'accède qu'à la sienne). Pour
la créer, exécuter [`supabase/migrations/20261201000000_user_data.sql`](supabase/migrations/20261201000000_user_data.sql)
dans le SQL Editor du projet Supabase.

Le profil (nom affiché, photo) est gardé dans les métadonnées du compte ; les
photos, réduites à 256 px en WebP dans le navigateur, vont dans le dossier
public `avatars` de Supabase Storage. Le dossier, ses règles d'accès et la
suppression du compte par l'utilisateur sont créés par
[`supabase/migrations/20261201020000_profiles.sql`](supabase/migrations/20261201020000_profiles.sql)
(à exécuter aussi dans le SQL Editor).

L'XP et les quêtes du jour ajoutent la colonne `rewards` :
[`supabase/migrations/20261201030000_rewards.sql`](supabase/migrations/20261201030000_rewards.sql).
Tant qu'elle n'existe pas, la synchro continue sans elle (l'XP reste sur
l'appareil).

## XP et quêtes

- Chaque partie rapporte de l'XP : leçon validée 10, plus 5 par étoile, plus
  10 la première fois et pour un contrôle (3 si elle est ratée) ; entraînement
  1 XP pour 20 caractères justes (40 au plus).
- Trois quêtes par jour, dont une d'XP, tirées d'après la date : tous les
  appareils proposent les mêmes. Chaque quête terminée rapporte 10 à 20 XP.
- Niveaux : 50 XP pour le niveau 2, puis 25 de plus à chaque niveau.
- Compteurs par jour et par appareil, qui ne font qu'augmenter : la fusion
  prend le maximum de chacun, l'XP totale se recalcule.
- 67 badges en neuf catégories (un par chapitre, séries de 3 à 365 jours,
  quêtes et journées parfaites, XP, leçons, trois étoiles, vitesse, sans
  faute, temps de frappe), chacun avec sa rareté : bronze, argent, or,
  diamant ou légendaire, dessinée en médaille SVG (forme et métal). Ils se
  déduisent des progrès déjà synchronisés : rien de plus à stocker. Un badge
  gagné s'affiche en fin de partie ; la collection est dans Statistiques, les
  plus rares sur le profil.

## Révision intelligente

- Les touches fragiles sont repérées dans la carte des erreurs (tous les
  appareils) : le taux d'erreur de chaque touche est lissé vers la moyenne de
  l'utilisateur, et seules celles qui la dépassent nettement (4 % au moins)
  sont retenues, quatre au plus.
- Une carte « Révision intelligente » apparaît alors au-dessus du parcours
  (et un bouton « Réviser » dans Statistiques) ; elle ouvre `#/revision`.
- La séance commence par un échauffement (la touche entourée de lettres
  fréquentes), puis de vrais mots qui la contiennent, les touches les plus
  fragiles plus souvent.
- Le bilan compare, pour chaque touche, le taux d'erreur avant et pendant la
  séance. La partie compte pour l'XP, les quêtes et l'objectif du jour.
- **Révision ciblée (frappe Pro)** : chaque partie note les mots ratés
  (`features/review/missedWords.ts`, synchronisés dans la colonne `words`).
  La séance Pro reprend chaque mot raté deux fois, puis des mots avec les
  touches fragiles. Un mot réussi sort de la liste ; un mot raté reste. Sans
  Pro, un aperçu (nombre de mots ratés) mène vers `#/pro`.
- Base de données : exécuter
  `supabase/migrations/20261213000000_missed_words.sql` (colonne `words` de
  `user_data`). Sans elle, la synchro continue sans les mots ratés.

## Défis légendaires (frappe Pro)

- Chaque chapitre terminé finit par une couronne sur la carte : le défi
  légendaire (`#/lecons/legende-<chapitre>`, `features/lessons/legend.ts`).
- Le texte est celui de la dernière leçon du chapitre (40 mots au plus).
  Aucune faute permise, et le temps accordé est celui de la vitesse visée
  (2 étoiles). Une faute ou le temps écoulé arrête le défi tout de suite.
- Réussi, il couronne le chapitre (bandeau et carte) et donne un badge doré
  de la catégorie « Légendes ». La réussite est notée `legend: true` sur la
  dernière leçon du chapitre : elle se synchronise avec les leçons, sans
  nouvelle table.
- Sans Pro, l'écran du défi présente les règles et mène vers `#/pro`.

## Statistiques avancées et gel de série (frappe Pro)

- Page Statistiques : calendrier de la série sur cinq semaines (pour tous),
  puis, en Pro, les mois (temps, XP, parties, vitesse), la précision de
  chaque touche, les mots les plus ratés et l'export CSV de l'historique
  (`features/stats/advanced.ts`). Sans Pro, un aperçu mène vers `#/pro`.
- Gel de série (`features/goals/freeze.ts`) : au retour d'un abonné Pro, les
  jours manqués juste avant une série sont gelés (`frozen: true` dans les
  jours synchronisés), un seul par semaine (lundi à dimanche). Un jour gelé
  ne compte pas dans la série mais ne la casse pas. Aucun SQL à exécuter.

## Coach Clac

Un coach à base de règles, calculé dans le navigateur : aucune IA, aucun
serveur, aucun coût.

- Pendant chaque partie, le moteur note les habitudes de frappe en O(1) par
  touche (`features/typing/habits.ts`) : touches confondues, temps avant
  chaque frappe juste, familles de caractères (majuscules, accents, chiffres,
  ponctuation), pauses et retours arrière.
- Le journal (`features/coach/journal.ts`) cumule ces mesures par appareil
  et garde les 40 dernières parties (vitesse, précision, endurance, rythme).
  Il est synchronisé dans la colonne `coach` :
  [`supabase/migrations/20261214000000_coach.sql`](supabase/migrations/20261214000000_coach.sql).
  Tant qu'elle n'existe pas, la synchro continue sans elle.
- L'analyse (`features/coach/analysis.ts`) note 14 aspects (précision,
  vitesse, rythme, endurance, doigts, confusions, touches lentes,
  majuscules, accents, symboles, corrections, concentration, assiduité,
  progression) et explique chaque confusion (accent, majuscule, touche
  voisine, même doigt, main inversée).
- Après chaque partie, Clac en tenue de coach donne un conseil animé
  (gratuit). La page `#/coach` montre la forme du jour et un bilan express ;
  en Pro, le bilan complet, les confusions, les doigts et la séance du jour
  (`#/coach/seance`, quatre manches avec une étoile par défi).

## Ligues de la semaine

Onglet **Ligues** (`#/ligues`, compte connecté) : groupes de 30 joueurs au
plus, classés par l'XP gagnée depuis lundi 0 h (UTC). En fin de semaine, les
7 premiers montent d'une division (Bronze, Argent, Or, Saphir, Rubis,
Émeraude, Diamant) ; dans les groupes de plus de 10 joueurs, les 5 derniers
descendent, comme ceux qui n'ont pas joué.

- Serveur : `supabase/migrations/20261202000000_leagues.sql` (à lancer dans
  le SQL Editor). Les écritures passent uniquement par la fonction
  `league_sync()` (inscription, groupe, résultat de la semaine passée, XP
  qui ne peut que monter) ; les tables sont en lecture seule pour l'app.
- App : `features/leagues` ; l'XP de la semaine est envoyée quelques
  secondes après chaque partie (`useLeagueXp`), le classement est relu
  toutes les minutes quand la page est ouverte.

## Test de vitesse certifié

- Dans Statistiques : une minute sur un texte suivi (dictées, fables,
  citations), accents et ponctuation compris ; les corrections sont permises.
- À 90 % de précision au moins, un certificat : nom, vitesse, précision,
  niveau (Débutant, Intermédiaire dès 20 mpm, Confirmé 35, Avancé 50, Expert
  70), date et code (`FRP-XXXX-XXXX`, calculé à partir du contenu).
- Imprimable ou enregistrable en PDF : à l'impression, seul le certificat
  sort, en A4 paysage. Le meilleur certificat est gardé sur l'appareil.
- Partage en image : un PNG de 2400 px dessiné avec l'API Canvas
  (`certificateImage.ts`, chargé au premier clic), partagé par la feuille de
  partage du système (Web Share API, surtout sur mobile) ou téléchargé.
- Pas encore de vérification en ligne du code (il faudra un serveur).
- Passer le test et voir son résultat est gratuit ; télécharger, partager ou
  imprimer le certificat demande de le débloquer (voir frappe Pro). Avant,
  il s'affiche en aperçu, avec un filigrane, et ne s'imprime pas.

## frappe Pro

Page `#/pro` : offres (2 000 FCFA par mois, 15 000 FCFA par an, 1 500 FCFA
le certificat), ce que Pro ajoute et ce qui reste gratuit, code promo.

- Serveur : `supabase/migrations/20261210000000_pro.sql` (à lancer dans le
  SQL Editor). Tables `pro_access` (fin de l'abonnement) et `certificates`
  (certificats débloqués), en lecture seule pour l'app : seules des
  fonctions du serveur y écrivent. Le paiement passera par une Edge Function
  qui vérifie la signature du prestataire ; un simple retour de paiement ne
  donne jamais accès.
- Codes promo : `redeem_promo(code, certificat)` ; un code sert une fois par
  compte, dans la limite de `max_uses`. Cinq codes faux par heure au plus.
  Personne ne peut lire la liste des codes depuis l'app.
- Créer un code (SQL Editor) :

  ```sql
  -- 20 certificats offerts (un par compte) :
  insert into public.promo_codes (code, grants, max_uses, note)
  values ('AMIS2026', 'certificate', 20, 'Amis');
  -- 30 jours de Pro, 10 comptes, jusqu'au 31 janvier :
  insert into public.promo_codes (code, grants, pro_days, max_uses, expires_at)
  values ('PRO30', 'pro', 30, 10, '2027-01-31');
  -- Désactiver un code :
  update public.promo_codes set active = false where code = 'PRO30';
  ```

- Paiement : `supabase/migrations/20261211000000_payments.sql` (après le
  script Pro). Prix par devise dans `payment_prices` (FCFA de l'UEMOA et de
  la CEMAC, franc guinéen, euro) ; l'app choisit le pays (langue ou fuseau
  horaire, modifiable) mais n'envoie jamais de montant. `create_payment()`
  crée une demande en attente ; seul `complete_payment()` (interne) donne
  l'accès, une fois par paiement.
- Modes (`payment_settings.mode`) : `off` (par défaut, offres « bientôt »),
  `test` (paiements simulés, réservés aux comptes de `payment_testers`),
  `live` (prestataire réel, à venir : Edge Function qui vérifie la
  notification signée et appelle `complete_payment`).

  ```sql
  -- Passer en mode test et devenir testeur :
  update public.payment_settings set mode = 'test';
  insert into public.payment_testers (user_id)
    select id from auth.users where email = 'ton-adresse@exemple.com';
  -- Modifier un prix :
  update public.payment_prices set amount = 25000
    where currency = 'GNF' and offer = 'monthly';
  ```

- Offre en cours : `supabase/migrations/20261212000000_pro_plan.sql` ajoute
  `pro_access.plan` (mensuel ou annuel). Déjà Pro pour plus de 7 jours, on
  ne peut pas racheter la même offre (ni le mensuel pendant l'annuel) ;
  passer du mensuel à l'annuel reste possible. Couronne sur la photo des
  abonnés.
- Les prix affichés viennent de `features/pro/pricing.ts` (mêmes valeurs que
  `payment_prices`, à modifier ensemble) ; le serveur applique les siens.
- Limite connue : le résultat du test est envoyé par l'app ; le serveur
  enregistre le certificat débloqué tel quel (contrôles de forme seulement).

## Course contre le fantôme

- Option « Fantôme » de l'entraînement libre (mémorisée) : le record du même
  mode (même durée ou même nombre de mots) avance à vitesse constante sur une
  piste au-dessus du texte, avec l'écart en caractères.
- Le fantôme est animé avec `requestAnimationFrame` et une transformation
  CSS, sans réafficher la page. En fin de partie : fantôme battu ou non, de
  combien de mots par minute, et la réaction de la mascotte.

## Dispositions du clavier

Réglages → Clavier : AZERTY (par défaut), BÉPO ou QWERTY international.
La disposition est décrite en données dans `src/features/keyboard/layout.ts`
(touches, Maj, AltGr, touches mortes, doigt conseillé) et fournie à toute
l'application par `LayoutContext`.

- Le clavier virtuel, les consignes (« AltGr + i puis e », « ' puis e ») et
  la présentation des nouvelles touches suivent la disposition choisie.
- Les trois premiers chapitres (rangées du clavier) ont un plan par
  disposition (`PLANS` dans `lessons/catalog.ts`) ; les identifiants des
  leçons ne changent pas, la progression est donc conservée.
- En QWERTY international, les accents passent par les touches mortes
  (`'`, `` ` ``, `^`, `"`) ; les tests vérifient que tout le contenu des
  leçons est tapable dans chaque disposition.
- Le certificat indique la disposition utilisée.

## Pages d'erreur

Clac accompagne chaque impasse :

- **Page introuvable** : une adresse inconnue de l'app (`#/…`), une leçon
  qui n'existe pas ou un chemin autre que la racine affichent la page
  introuvable dans l'app. L'hébergeur sert `404.html` (même page, sans
  JavaScript) pour les adresses qui n'existent pas sur le site.
- **Plantage** : une erreur d'affichage remplace l'app par un écran qui
  propose de recharger ou de revenir aux leçons
  (`src/features/errors/`). Si un morceau de l'app ne peut pas être
  téléchargé (hors ligne, nouvelle version en ligne), le message le dit.
- **Maintenance** : `public/maintenance.html` est autonome (styles et
  mascotte dans le fichier). Pour l'afficher à la place du site pendant une
  intervention, ajouter un fichier `public/_redirects` contenant
  `/*  /maintenance.html  200`, puis le retirer à la fin. Une app déjà
  installée continue de s'ouvrir depuis son cache, hors ligne.

## Mascotte

- Clac, une touche de clavier jaune aux grands yeux, accueille l'utilisateur
  et réagit aux fins de leçon, de révision et d'entraînement : sauts et
  étincelles pour une réussite, encouragements après un échec, avec une
  phrase dans une bulle.
- Dessinée en SVG (aucune image à télécharger) et animée en CSS avec des
  transformations seulement ; les animations s'arrêtent si l'utilisateur
  les limite (`prefers-reduced-motion`).

Sur la carte des leçons, Clac attend à côté de la leçon en cours, et ses
amis (souris, écran, crayon, tasse, fusée, robot : `mascot/Cast.tsx`) se
tiennent dans les virages du chemin. Ceux des chapitres pas encore ouverts
sont en gris et immobiles ; les autres ne s'animent que lorsqu'ils sont à
l'écran (`IntersectionObserver`).

## Design

- **Polices** auto-hébergées ([Fontsource](https://fontsource.org)) : Nunito
  pour l'interface, JetBrains Mono pour le texte à taper.
- **Jetons** dans `src/index.css` (`@theme` de Tailwind) ; chaque thème
  redéfinit les couleurs (`features/settings/themes.ts`). Un test vérifie que
  tous les thèmes respectent les contrastes WCAG AA (4,5:1). Thème par
  défaut : « jour » (clair) ; un choix fait dans les réglages est gardé.
- **Icônes** : [Lucide](https://lucide.dev), importées une à une.
- **Cibles tactiles** d'au moins 44 px, focus visible au clavier, animations
  réduites si le système le demande.

## Architecture

```
src/
  main.tsx              point d'entrée
  app/App.tsx           mise en page et onglets (pages chargées à la demande)
  app/Navigation.tsx    barre latérale (8 pages), onglets du bas + menu « Plus » (mobile), logo
  app/routes.ts         onglets et leçon liés à l'adresse (#/entrainement, #/lecons/l4, …)
  features/
    typing/             moteur pur (engine.ts), hook React, génération de texte, zone de frappe, résultats
    lessons/            parcours (catalogue + contenu des dictées, thèmes…), carte, déroulé d'une leçon
    practice/           page Entraînement (partie libre)
    session/            enregistrement d'une partie terminée (carte des touches, objectif du jour)
    stats/              historique des parties, page de statistiques
    keyboard/           clavier virtuel et heatmap des erreurs
    account/            compte et profil : e-mail et mot de passe, photo, nom, suppression (Supabase, chargé à la demande)
    onboarding/         écran d'accueil de la première visite
    sync/               données de progression partagées et synchronisation avec le compte
    goals/              objectif du jour et série de jours
    rewards/            XP, quêtes du jour, niveaux et badges
    pwa/                installation de l'app, mises à jour du service worker
    settings/           page Réglages : thèmes, son, objectif, données
  shared/storage.ts     seul accès à localStorage (données versionnées et migrées)
  shared/id.ts          identifiants uniques et identifiant de l'appareil
  shared/usePopover.ts  menus déroulants (fermeture au clic extérieur / Échap)
  shared/ui/            design system : bouton en relief, carte, liste de réglages, choix segmenté, statistique…
```

Règles :

- Le moteur de frappe (`features/typing/engine.ts`) ne dépend ni de React ni du DOM.
- Aucun accès direct à `localStorage` en dehors de `shared/storage.ts`.
- Données prêtes pour la synchronisation entre appareils : chaque collection a
  une fonction de fusion commutative et idempotente (`mergeHistory`,
  `mergeProgress`, `mergeDaily`, `mergeHeatmaps`). Les parties ont un
  identifiant unique ; les compteurs (temps du jour, erreurs par touche) sont
  tenus par appareil, pour ne jamais compter deux fois la même frappe ; un
  effacement est daté pour ne pas être annulé par un autre appareil.
- Chaque module pur a ses tests à côté de lui (`*.test.ts`).
