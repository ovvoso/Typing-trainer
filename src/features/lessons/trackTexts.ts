/**
 * Textes des parcours métiers (frappe Pro) : secrétariat, saisie de
 * données, programmation et études. Mêmes règles que les autres textes :
 * caractères tapables sur toutes les dispositions (pas de « œ », de
 * guillemets « », de majuscules accentuées ni de symbole degré).
 */

import type { LessonContent } from "./content";

/* Secrétariat et courriers ------------------------------------------ */

export const POLITENESS = [
  "Je vous prie d'agréer, Madame, Monsieur, l'expression de mes salutations distinguées.",
  "Dans l'attente de votre réponse, je vous prie de croire à l'assurance de ma considération.",
  "Je reste à votre disposition pour tout renseignement complémentaire.",
  "Je vous remercie par avance de l'attention que vous porterez à ma demande.",
  "Veuillez recevoir, Monsieur le Directeur, mes respectueuses salutations.",
  "Nous vous remercions de votre confiance et restons à votre écoute.",
  "Je me permets de vous relancer au sujet de ma demande du 4 mars dernier.",
];

export const LETTER_HEADERS = [
  "Dakar, le 12 mars 2026. Objet : demande de congé annuel.",
  "Thiès, le 3 février 2026. Objet : demande d'attestation de travail.",
  "Saint-Louis, le 21 avril 2026. Objet : candidature au poste d'assistant de direction.",
  "Objet : réclamation concernant la facture du mois de janvier. Pièce jointe : copie de la facture.",
  "Objet : convocation à la réunion du lundi 9 juin à 10 heures, salle 2.",
  "Madame la Directrice des ressources humaines, Direction générale, avenue Cheikh Anta Diop.",
];

export const EMAILS_PRO = [
  "Bonjour Madame Ndiaye, je vous transmets en pièce jointe le rapport demandé. Bonne journée.",
  "Bonjour à tous, la réunion de demain est reportée à jeudi, même heure. Merci de votre compréhension.",
  "Bonjour Monsieur Ba, pouvez-vous me confirmer votre présence à la formation du 15 mai ?",
  "Merci pour votre retour rapide. Je fais le nécessaire et vous tiens informé.",
  "Bonjour, suite à notre échange téléphonique, je vous adresse le devis mis à jour.",
  "Cordialement, Awa Diallo, assistante de direction, poste 214.",
];

export const MINUTES = [
  "Compte rendu de la réunion du 10 mars. Présents : la directrice, le comptable et deux chefs de service.",
  "Premier point : le budget du trimestre est validé à l'unanimité, sous réserve des devis à recevoir.",
  "Deuxième point : le planning des congés sera affiché le 1er avril. Chacun vérifie ses dates.",
  "Décision : un nouveau fournisseur sera consulté avant la fin du mois pour le matériel informatique.",
  "La séance est levée à 11 h 30. Prochaine réunion le 7 avril à 9 heures.",
  "Ordre du jour : bilan du mois, recrutement d'un stagiaire, questions diverses.",
];

export const ADMIN_LETTER = [
  "Madame, Monsieur, j'ai l'honneur de solliciter auprès de votre bienveillance un congé de quinze jours, du 2 au 16 août 2026, afin de régler des affaires familiales.",
  "Je vous informe que les dossiers en cours seront suivis par ma collègue pendant mon absence. Je reste joignable en cas d'urgence.",
  "Dans l'espoir d'une suite favorable, je vous prie d'agréer, Madame, Monsieur, l'expression de ma haute considération.",
  "Suite à votre courrier du 5 mai, nous avons le plaisir de vous confirmer votre inscription à la session de juin.",
  "Les pièces à fournir sont les suivantes : une copie de la carte d'identité, deux photos et un certificat de résidence.",
];

/* Saisie de données et chiffres -------------------------------------- */

export const AMOUNTS = [
  "12 500 FCFA",
  "1 250,75",
  "48 000",
  "3 750 FCFA",
  "250 000 FCFA",
  "99,90",
  "7 125,50",
  "1 000 000",
  "15 %",
  "18 %",
  "2 x 4 500",
  "36 400",
  "5 600,25",
  "120 x 3",
  "860 FCFA",
];

export const DATES_PHONES = [
  "Rendez-vous le 14/03/2026 à 09:30, au 33 821 45 67.",
  "Livraison prévue le 02/05/2026 entre 14:00 et 16:30.",
  "Contact : +221 77 123 45 67 ou +221 70 987 65 43.",
  "Né le 25/12/1998 à Kaolack. Téléphone : 76 555 12 34.",
  "Permanence du lundi au vendredi, de 08:00 à 17:00.",
  "Dernière mise à jour : 31/01/2026 à 23:59.",
];

export const CODES = [
  "FAC-2026-0457",
  "BL-00382",
  "REF/2026/114",
  "CMD-7781-A",
  "SN-DK-0042",
  "LOT-12B",
  "IBAN SN08 1234 5678",
  "DEV-2026-019",
  "CLI-00917",
  "ART-3305",
  "NINEA 0123456 2G3",
  "TVA-18",
  "RC-DKR-2026-B-117",
  "BC-55/2026",
];

export const RECORDS = [
  "Nom : Diallo ; Prénom : Mariama ; Ville : Thiès ; Tél. : 77 410 22 85.",
  "Client : Boutique Keur Yaay ; Code : CLI-00917 ; Solde : 48 750 FCFA.",
  "Article : riz brisé 25 kg ; Quantité : 12 ; Prix unitaire : 13 500 FCFA.",
  "Fournisseur : Sahel Bureautique ; Commande : CMD-7781-A ; Livrée le 08/04/2026.",
  "Employé : Fall Ibrahima ; Matricule : 2026-0081 ; Service : comptabilité.",
  "Apprenante : Sarr Fatou ; Classe : 3e B ; Moyenne : 14,25 ; Rang : 3 sur 42.",
];

export const INVOICE = [
  "Facture FAC-2026-0457 du 14/03/2026. Client : Boutique Keur Yaay, Dakar. Désignation : 12 cartons de papier A4 à 3 250 FCFA, soit 39 000 FCFA.",
  "Remise de 5 % : 1 950 FCFA. Total hors taxes : 37 050 FCFA. TVA 18 % : 6 669 FCFA. Total à payer : 43 719 FCFA.",
  "Règlement par Wave ou Orange Money au 77 123 45 67 avant le 31/03/2026. Merci de rappeler la référence FAC-2026-0457.",
  "Bon de livraison BL-00382 : 3 imprimantes, 6 cartouches et 2 onduleurs, livrés le 02/05/2026 à 15:20.",
  "Relevé du mois : 18 ventes pour un total de 1 245 600 FCFA, dont 312 000 FCFA encaissés par carte.",
];

/* Programmeur : symboles et code -------------------------------------- */

export const SYMBOLS = [
  "( )",
  "[ ]",
  "{ }",
  "< >",
  "a = b;",
  "x += 1;",
  "i++",
  "a != b",
  "x <= 10",
  "y >= 0",
  "a && b",
  "a || b",
  "!ok",
  "#id",
  "$prix",
  "@nom",
  "a % 2",
  "f(x)",
  "t[0]",
  "{ a: 1 }",
  "=>",
  "'texte'",
  '"mot"',
  "a / b",
  "n * 2",
  "x - 1",
  "_nom",
];

export const JS_CODE = [
  "const total = prix * quantite;",
  "let compteur = 0;",
  "if (age >= 18) { console.log('majeur'); }",
  "for (let i = 0; i < 10; i++) { somme += i; }",
  "function saluer(nom) { return 'Bonjour ' + nom; }",
  "const notes = [12, 15, 9, 17];",
  "const moyenne = notes.reduce((a, b) => a + b, 0) / notes.length;",
  "const eleve = { nom: 'Fatou', classe: '3e B' };",
];

export const WEB_CODE = [
  '<h1 class="titre">Bienvenue</h1>',
  '<a href="contact.html">Nous contacter</a>',
  '<img src="logo.png" alt="Logo">',
  '<input type="email" name="courriel" required>',
  ".bouton { color: white; background: #1a73e8; }",
  "body { margin: 0; font-family: sans-serif; }",
  "@media (max-width: 600px) { .menu { display: none; } }",
];

export const SQL_CODE = [
  "SELECT nom, ville FROM clients WHERE ville = 'Dakar';",
  "SELECT COUNT(*) FROM commandes WHERE total > 50000;",
  "INSERT INTO produits (nom, prix) VALUES ('stylo', 250);",
  "UPDATE stock SET quantite = quantite - 1 WHERE id = 42;",
  "DELETE FROM paniers WHERE cree_le < '2026-01-01';",
  "SELECT * FROM ventes ORDER BY date DESC LIMIT 10;",
];

export const CODE_TEST = [
  "function prixTTC(ht, taux = 0.18) { return Math.round(ht * (1 + taux)); }",
  "const clients = data.filter((c) => c.solde > 0).map((c) => c.nom);",
  "if (!email.includes('@')) { throw new Error('Adresse invalide'); }",
  "SELECT c.nom, SUM(v.total) FROM clients c JOIN ventes v ON v.client_id = c.id GROUP BY c.nom;",
  '<button type="submit" class="btn" disabled>Envoyer</button>',
];

/* Études et prise de notes ------------------------------------------- */

export const ABBREVIATIONS = [
  "cf.",
  "p. ex.",
  "etc.",
  "c.-à-d.",
  "env.",
  "max.",
  "min.",
  "nb",
  "pb",
  "qqch",
  "qqn",
  "tjs",
  "ds",
  "bcp",
  "pdt",
  "vs",
  "+ de",
  "- de",
  "=",
  "->",
  "chap. 3",
  "p. 42",
];

export const DEFINITIONS = [
  "La photosynthèse est le processus par lequel les plantes fabriquent leur matière à partir de la lumière, de l'eau et du gaz carbonique.",
  "Un écosystème est un ensemble formé par un milieu et les êtres vivants qui y habitent.",
  "La démocratie est un régime politique dans lequel le pouvoir appartient au peuple.",
  "Une fonction affine s'écrit f(x) = ax + b, où a est le coefficient directeur.",
  "L'inflation est la hausse générale et durable des prix.",
  "Une métaphore est une comparaison sans outil de comparaison.",
];

export const SUMMARIES = [
  "Le fleuve Sénégal prend sa source en Guinée et se jette dans l'océan Atlantique à Saint-Louis.",
  "En 1960, le Sénégal accède à l'indépendance. Léopold Sédar Senghor devient le premier président.",
  "La Terre tourne autour du Soleil en un an et sur elle-même en un jour environ.",
  "Le cours d'aujourd'hui : causes, déroulement et conséquences de la crise, à revoir pour jeudi.",
  "Idée principale : l'eau est une ressource rare ; il faut la protéger et la partager.",
  "Points clés du chapitre 4 : vitesse = distance / temps ; unité : km/h ou m/s.",
];

export const REFERENCES = [
  "Senghor, L. S. (1964). Liberté 1 : Négritude et humanisme. Paris : Seuil.",
  "Bâ, M. (1979). Une si longue lettre. Dakar : Nouvelles éditions africaines.",
  "Kane, C. H. (1961). L'aventure ambiguë. Paris : Julliard, p. 54.",
  "Diop, C. A. (1954). Nations nègres et culture. Paris : Présence africaine.",
  "Sembène, O. (1960). Les bouts de bois de Dieu. Paris : Le Livre contemporain.",
];

export const NOTES_TEST = [
  "Cours d'histoire, chap. 3 : la décolonisation. Après 1945, de nombreux peuples réclament leur indépendance ; p. ex. l'Inde en 1947, le Ghana en 1957.",
  "En Afrique de l'Ouest, la plupart des pays deviennent indépendants en 1960. Retenir : dates, acteurs et conséquences (cf. manuel p. 112).",
  "Méthode : lire la question, souligner les mots clés, faire un plan en trois parties, puis rédiger une introduction courte et claire.",
  "Rappel : exposé à rendre le 18/05, max. 5 pages, avec une bibliographie d'au moins 3 sources.",
  "Formules à connaître : aire du disque = pi x r x r ; périmètre = 2 x pi x r.",
];

/* Leçons ajoutées pour passer ces quatre parcours à 12 leçons ---------- */

/**
 * Contenus `track-<parcours>-<n>` des leçons 6 à 12 des quatre premiers
 * parcours (les leçons 1 à 5 gardent leurs anciens contenus).
 */
export const MORE_TRACK_TEXTS = {
  /* Secrétariat et courriers */
  "track-secretariat-6": {
    list: [
      "agenda",
      "dossier",
      "courrier",
      "classeur",
      "tampon",
      "signature",
      "parapheur",
      "archives",
      "photocopie",
      "imprimante",
      "standard",
      "rendez-vous",
      "accusé de réception",
      "pièce jointe",
    ],
  },
  "track-secretariat-7": {
    list: [
      "Madame,",
      "Monsieur,",
      "Madame, Monsieur,",
      "Monsieur le Directeur,",
      "Madame la Présidente,",
      "Chers collègues,",
      "Bonjour à tous,",
      "Suite à votre courrier,",
      "Comme convenu,",
      "Par la présente,",
      "Je vous informe que",
      "J'ai l'honneur de",
      "Nous avons bien reçu",
    ],
  },
  "track-secretariat-8": {
    texts: [
      "Note de service numéro 12 : à compter du lundi 6 avril, les bureaux ouvriront à 7 h 30 et fermeront à 16 h 30.",
      "Note à l'attention de tout le personnel : la cantine sera fermée vendredi pour travaux. Merci de prendre vos dispositions.",
      "Il est rappelé à chacun que les demandes de congé doivent être déposées au secrétariat au moins quinze jours à l'avance.",
      "La direction informe le personnel qu'une formation aux logiciels de bureau aura lieu du 12 au 14 mai, salle de conférence.",
      "Les badges d'accès seront renouvelés la semaine prochaine. Merci de passer au secrétariat avec une photo d'identité.",
    ],
  },
  "track-secretariat-9": {
    texts: [
      "Vous êtes convié à l'assemblée générale qui se tiendra le samedi 20 juin à 10 heures, à la Maison des jeunes de Rufisque.",
      "Ordre du jour : rapport moral, rapport financier, renouvellement du bureau et questions diverses.",
      "Le conseil d'administration se réunira le jeudi 4 mars à 15 heures. Votre présence est vivement souhaitée.",
      "Nous avons le plaisir de vous inviter à la cérémonie de remise des diplômes, le 30 juillet à 17 heures.",
      "Merci de confirmer votre participation avant le 15 mai auprès du secrétariat, au poste 214.",
    ],
  },
  "track-secretariat-10": {
    texts: [
      "Message pour M. Sarr : Mme Diop a appelé à 10 h 15. Elle rappellera cet après-midi au sujet du contrat.",
      "Appel de la banque : le rendez-vous de jeudi est avancé à mercredi, même heure. Rappeler au 33 889 10 20.",
      "M. Faye souhaite recevoir le devis avant vendredi. Son numéro : 77 640 18 32.",
      "Pendant votre absence, le transporteur est passé déposer deux colis. Ils sont rangés au secrétariat.",
      "Mme Kane demande un rendez-vous la semaine prochaine, de préférence le matin. Urgent.",
    ],
  },
  "track-secretariat-11": {
    texts: [
      "Rapport d'activité du premier trimestre. Le service a traité 1 240 courriers, organisé 18 réunions et accueilli 3 stagiaires.",
      "Les délais de réponse aux courriers sont passés de 10 à 6 jours en moyenne, grâce au nouveau logiciel de suivi.",
      "Difficultés rencontrées : pannes répétées de l'imprimante et manque de classeurs pour l'archivage.",
      "Propositions : acheter une imprimante réseau, numériser les archives de 2020 à 2024 et former deux agents.",
    ],
  },
  "track-secretariat-12": {
    texts: [
      "Madame, Monsieur, titulaire d'un BTS en secrétariat de direction, je me permets de vous proposer ma candidature au poste d'assistante.",
      "Au cours de mon stage de six mois, j'ai géré l'agenda du directeur, rédigé les courriers et organisé les réunions du service.",
      "Rigoureuse et discrète, je maîtrise les logiciels de bureau et je tape plus de 40 mots par minute sans regarder le clavier.",
      "Je serais heureuse de vous rencontrer pour vous présenter ma motivation lors d'un entretien.",
    ],
  },

  /* Saisie de données et chiffres */
  "track-saisie-6": {
    list: [
      "147",
      "258",
      "369",
      "1 024",
      "2 048",
      "4 096",
      "7 410",
      "8 520",
      "9 630",
      "10 000",
      "33 333",
      "45 678",
      "90 817",
      "123 456",
      "999 999",
    ],
  },
  "track-saisie-7": {
    list: [
      "Ndiaye",
      "Diop",
      "Fall",
      "Sow",
      "Ba",
      "Gueye",
      "Diallo",
      "Faye",
      "Mbaye",
      "Sarr",
      "Cissé",
      "Thiam",
      "Camara",
      "Touré",
    ],
  },
  "track-saisie-8": {
    texts: [
      "Adresse : villa 214, cité Keur Gorgui, Dakar. Boîte postale : BP 4521.",
      "Courriel : contact@sahel-bureautique.sn ; site : www.sahel-bureautique.sn.",
      "Siège : 45, avenue Lamine Gueye, 3e étage, porte 12, Dakar Plateau.",
      "Agence de Ziguinchor : quartier Boucotte, rue 7, à côté de la pharmacie.",
      "Livrer chez M. Mamadou Thiam, HLM Grand Yoff, villa 88, tél. 78 301 22 47.",
    ],
  },
  "track-saisie-9": {
    texts: [
      "Inventaire du 31/03 : 48 rames de papier, 12 classeurs, 6 cartouches noires et 3 cartouches couleur.",
      "Entrée en stock : 250 sacs de ciment, lot LOT-12B, reçus le 04/04/2026 à 10:45.",
      "Sortie de stock : 18 cartons d'eau minérale pour le séminaire du 07/04/2026.",
      "Stock minimal atteint pour l'article ART-3305 : il reste 5 unités sur 40.",
      "Un écart est constaté : 2 claviers manquants entre le stock théorique et le stock réel.",
    ],
  },
  "track-saisie-10": {
    texts: [
      "Bon de commande BC-55/2026 : 20 stylos à 150 FCFA, 10 cahiers à 500 FCFA et 5 agrafeuses à 2 750 FCFA.",
      "Fournisseur : Librairie Clairafrique ; livraison souhaitée le 15/05/2026 avant 12:00.",
      "Commande CMD-8102 : 3 ventilateurs à 27 500 FCFA pièce, soit 82 500 FCFA.",
      "Conditions de paiement : 50 % à la commande, le solde à la livraison.",
      "Annule et remplace la commande CMD-8099 du 02/05/2026.",
    ],
  },
  "track-saisie-11": {
    texts: [
      "Ventes de janvier : 1 245 600 FCFA ; février : 1 108 250 FCFA ; mars : 1 389 900 FCFA.",
      "Agence de Dakar : 412 ventes ; Thiès : 187 ; Saint-Louis : 96 ; Kaolack : 143.",
      "Produit le plus vendu : riz parfumé 5 kg, 1 320 unités, soit 13,4 % du chiffre d'affaires.",
      "Total du trimestre : 3 743 750 FCFA, en hausse de 8,5 % par rapport à l'an dernier.",
    ],
  },
  "track-saisie-12": {
    texts: [
      "Relevé du compte 0123 4567 8901 du 01/04 au 30/04/2026. Solde initial : 452 300 FCFA.",
      "05/04 : virement reçu, salaire d'avril, + 385 000 FCFA. 07/04 : retrait au guichet, - 50 000 FCFA.",
      "12/04 : paiement Wave, facture d'électricité, - 23 450 FCFA. 18/04 : frais de tenue de compte, - 1 500 FCFA.",
      "Solde final au 30/04/2026 : 762 350 FCFA. Aucun incident de paiement ce mois-ci.",
    ],
  },

  /* Programmeur */
  "track-code-6": {
    list: [
      "const",
      "let",
      "if",
      "else",
      "for",
      "while",
      "return",
      "function",
      "class",
      "import",
      "export",
      "async",
      "await",
      "true",
      "false",
      "null",
      "new",
      "this",
    ],
  },
  "track-code-7": {
    list: [
      "prixTotal",
      "nomClient",
      "listeEleves",
      "estConnecte",
      "date_creation",
      "nombre_max",
      "MAX_TAILLE",
      "API_URL",
      "getUser()",
      "setNom(nom)",
      "user.id",
      "items.length",
      "data[0].nom",
    ],
  },
  "track-code-8": {
    list: [
      "a === b",
      "a !== b",
      "x > 0",
      "x < 100",
      "n % 2 === 0",
      "a ?? b",
      "user?.nom",
      "i += 2",
      "total -= remise",
      "[...liste]",
      "{ ...objet }",
      "(a, b) => a + b",
      "!estVide",
    ],
  },
  "track-code-9": {
    texts: [
      "def saluer(nom): return 'Bonjour ' + nom",
      "moyenne = sum(notes) / len(notes)",
      "carres = [i * i for i in range(10)]",
      "if solde < 0: print('Compte à découvert')",
      "eleves = {'Fatou': 15, 'Moussa': 13}",
      "donnees = json.loads(texte)",
    ],
  },
  "track-code-10": {
    texts: [
      "cd projets/boutique && npm install",
      "git status",
      "git add . && git commit -m 'Ajoute la page panier'",
      "git checkout -b correction-paiement",
      "git push origin main",
      "mkdir images && ls -la",
      "npm run build",
    ],
  },
  "track-code-11": {
    texts: [
      '{ "id": 42, "nom": "Fatou Sarr", "ville": "Dakar", "actif": true }',
      '{ "produits": [{ "nom": "stylo", "prix": 250 }, { "nom": "cahier", "prix": 500 }] }',
      "const reponse = await fetch('/api/clients?ville=Dakar');",
      "const clients = await reponse.json();",
      "fetch('/api/commandes', { method: 'POST', body: JSON.stringify(commande) });",
    ],
  },
  "track-code-12": {
    texts: [
      "function estMajeur(age) { return age >= 18; }",
      "function total(panier) { return panier.reduce((s, p) => s + p.prix * p.qte, 0); }",
      "async function chargerProfil(id) { const res = await fetch('/api/profils/' + id); return res.json(); }",
      "class Compte { constructor(solde) { this.solde = solde; } }",
    ],
  },

  /* Études et prise de notes */
  "track-etudes-6": {
    list: [
      "=",
      "+",
      "-",
      "->",
      "<-",
      "=>",
      "x2",
      "1)",
      "2)",
      "a)",
      "b)",
      "NB :",
      "Ex. :",
      "Déf. :",
    ],
  },
  "track-etudes-7": {
    list: [
      "donc",
      "car",
      "mais",
      "ainsi",
      "cependant",
      "en effet",
      "de plus",
      "par contre",
      "en revanche",
      "par exemple",
      "en conclusion",
      "tout d'abord",
      "ensuite",
      "enfin",
    ],
  },
  "track-etudes-8": {
    list: [
      "atome",
      "molécule",
      "cellule",
      "énergie",
      "vitesse",
      "masse",
      "volume",
      "hypothèse",
      "expérience",
      "résultat",
      "équation",
      "fraction",
      "pourcentage",
      "théorème",
    ],
  },
  "track-etudes-9": {
    texts: [
      "La cellule est l'unité de base de tout être vivant. Elle contient un noyau, du cytoplasme et une membrane.",
      "Le climat du Sénégal est de type tropical, avec une saison sèche et une saison des pluies de juin à octobre.",
      "Une phrase complexe contient plusieurs verbes conjugués, donc plusieurs propositions.",
      "L'empire du Mali atteint son apogée au XIVe siècle sous le règne de Kankou Moussa.",
      "Le professeur insiste : une source doit toujours être citée, avec l'auteur, le titre et la date.",
    ],
  },
  "track-etudes-10": {
    texts: [
      "Vitesse moyenne : v = d / t. Exemple : 120 km en 2 h, donc v = 60 km/h.",
      "Théorème de Pythagore : dans un triangle rectangle, a x a + b x b = c x c.",
      "Masse volumique : rho = m / V, exprimée en kg/m3 ou en g/cm3.",
      "Pourcentage : 15 % de 2 000 = 2 000 x 15 / 100 = 300.",
      "Loi d'Ohm : U = R x I, avec U en volts, R en ohms et I en ampères.",
    ],
  },
  "track-etudes-11": {
    texts: [
      "Sujet : l'école doit-elle préparer au métier ? Introduction : amorce, problématique, annonce du plan.",
      "I. L'école donne des savoirs utiles au travail : lire, écrire, compter, raisonner.",
      "II. Mais elle forme aussi des citoyens et des esprits libres, pas seulement des travailleurs.",
      "III. Une école idéale relie les deux : savoirs de base, projets concrets et ouverture sur le monde.",
      "Conclusion : bilan de la réflexion et ouverture sur la formation tout au long de la vie.",
    ],
  },
  "track-etudes-12": {
    texts: [
      "Fiche de révision, SVT, chap. 2 : la digestion. Bouche -> estomac -> intestin grêle -> gros intestin.",
      "Retenir : les enzymes découpent les aliments en nutriments, absorbés dans l'intestin grêle.",
      "Dates clés à revoir : 1444, 1815, 1848, 1960. Pour chacune, noter un fait et une conséquence.",
      "Méthode : relire la fiche 3 fois, se faire interroger, puis refaire les exercices du manuel p. 87.",
    ],
  },
} as const satisfies Record<string, LessonContent>;
