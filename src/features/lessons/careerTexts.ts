/**
 * Textes des six parcours métiers ajoutés en décembre 2026 : service
 * client, comptabilité, juridique, secrétariat médical, rédaction web et
 * commerce. Chaque parcours suit trois étapes (vocabulaire, phrases, vrais
 * documents) puis un examen.
 *
 * Mêmes règles que les autres textes : caractères tapables sur toutes les
 * dispositions (pas de « œ », de guillemets « », de majuscules accentuées,
 * de symbole degré ni d'euro), ce que vérifient les tests du contenu.
 */

import type { LessonContent } from "./content";

/* Service client et messagerie --------------------------------------- */

const CLIENT = {
  "track-client-1": {
    list: [
      "client",
      "appel",
      "merci",
      "bonjour",
      "dossier",
      "demande",
      "réponse",
      "service",
      "commande",
      "livraison",
      "rappel",
      "message",
      "attente",
      "solution",
    ],
  },
  "track-client-2": {
    list: [
      "bonjour madame",
      "bonjour monsieur",
      "merci beaucoup",
      "bonne journée",
      "un instant",
      "je regarde",
      "je vérifie",
      "avec plaisir",
      "pas de souci",
      "à votre service",
      "bonne soirée",
      "je reviens vers vous",
    ],
  },
  "track-client-3": {
    list: [
      "réclamation",
      "remboursement",
      "échange",
      "garantie",
      "retard",
      "colis",
      "facture",
      "suivi",
      "annulation",
      "panne",
      "erreur",
      "geste commercial",
      "avoir",
      "délai",
    ],
  },
  "track-client-4": {
    list: [
      "CMD-2041",
      "SAV-118",
      "TICKET-5520",
      "77 210 33 44",
      "le 12/06",
      "à 14:30",
      "client@frappe.sn",
      "sous 48 h",
      "24h/24",
      "7j/7",
      "5 000 FCFA",
      "REF-0093",
    ],
  },
  "track-client-5": {
    texts: [
      "Bonjour, merci pour votre message. Je regarde votre dossier tout de suite.",
      "Pouvez-vous me donner votre numéro de commande, s'il vous plaît ?",
      "Je comprends votre situation et je suis désolé pour ce désagrément.",
      "Votre colis est parti ce matin. Vous le recevrez demain avant midi.",
      "Je reste à votre disposition si vous avez une autre question.",
    ],
  },
  "track-client-6": {
    texts: [
      "Bonjour Awa, votre commande CMD-2041 est prête. Vous pouvez la retirer en boutique.",
      "Merci de patienter quelques minutes, un conseiller va vous répondre.",
      "Votre ticket SAV-118 est ouvert. Un technicien vous appellera sous 48 h.",
      "Nous avons bien reçu votre paiement de 12 500 FCFA. Merci de votre confiance !",
      "Notre service est ouvert du lundi au samedi, de 8 h à 19 h.",
    ],
  },
  "track-client-7": {
    texts: [
      "Je suis vraiment désolé pour ce retard. Nous faisons le nécessaire pour vous livrer au plus vite.",
      "Votre demande de remboursement est validée. Le montant sera crédité sous 5 jours ouvrés.",
      "Pour vous excuser, nous vous offrons la livraison sur votre prochaine commande.",
      "Je transmets votre réclamation au responsable. Il vous recontacte avant ce soir.",
      "Merci de votre patience et de votre compréhension.",
    ],
  },
  "track-client-8": {
    texts: [
      "Avez-vous essayé de redémarrer l'appareil ? Si le problème continue, envoyez-nous une photo.",
      "Votre mot de passe a été réinitialisé. Vous recevrez un code par SMS.",
      "Pouvez-vous confirmer votre adresse de livraison : rue 10, Médina, Dakar ?",
      "La garantie couvre les pannes pendant 12 mois à partir de la date d'achat.",
      "Je vous envoie le lien de suivi par message. Bonne fin de journée !",
    ],
  },
  "track-client-9": {
    texts: [
      "Bonjour Monsieur Ndiaye, nous avons bien reçu votre réclamation du 12 juin concernant la commande CMD-2041.",
      "Après vérification, l'article livré ne correspond pas à votre commande. Nous vous prions de nous excuser pour cette erreur.",
      "Un livreur passera le récupérer jeudi entre 10 h et 12 h, et vous remettra le bon article.",
      "Cordialement, le service client.",
    ],
  },
  "track-client-10": {
    texts: [
      "Client : bonjour, ma box internet ne marche plus depuis hier soir.",
      "Conseiller : bonjour, je suis désolé. Le voyant rouge est-il allumé ?",
      "Client : oui, il clignote. Conseiller : merci. Je lance un test à distance, cela prend deux minutes.",
      "Conseiller : le test est terminé, votre ligne fonctionne de nouveau. Pouvez-vous vérifier de votre côté ?",
      "Client : ça marche, merci beaucoup ! Conseiller : avec plaisir, bonne soirée.",
    ],
  },
  "track-client-11": {
    texts: [
      "Compte rendu d'appel. Date : 14/06/2026, 10:42. Client : Fatou Sarr, 77 210 33 44.",
      "Motif : colis non reçu, commande CMD-2077. Suivi : colis bloqué au centre de tri de Thiès.",
      "Action : relance du transporteur et nouvelle date de livraison fixée au 16/06/2026.",
      "Geste commercial : bon de 2 000 FCFA sur la prochaine commande. Ticket SAV-131 clos.",
    ],
  },
  "track-client-exam": {
    texts: [
      "Bonjour Madame Diop, merci pour votre message et pour votre patience. Je suis désolée d'apprendre que votre commande n'est pas complète.",
      "Après vérification, il manque bien un article dans votre colis : le chargeur de 20 W. Il vous sera envoyé dès demain, sans frais de livraison.",
      "Vous recevrez un SMS avec le numéro de suivi. Si vous préférez, vous pouvez aussi le retirer en boutique à partir de jeudi.",
      "Pour nous excuser, nous ajoutons un bon de 3 000 FCFA à votre compte client, valable pendant trois mois.",
      "Je reste à votre écoute pour toute autre question. Très bonne journée à vous, Mariama, du service client.",
    ],
  },
} as const satisfies Record<string, LessonContent>;

/* Comptabilité et gestion --------------------------------------------- */

const COMPTA = {
  "track-compta-1": {
    list: [
      "débit",
      "crédit",
      "solde",
      "compte",
      "caisse",
      "banque",
      "achat",
      "vente",
      "charge",
      "produit",
      "facture",
      "reçu",
      "total",
      "stock",
    ],
  },
  "track-compta-2": {
    list: [
      "bilan",
      "actif",
      "passif",
      "capital",
      "dette",
      "créance",
      "amortissement",
      "trésorerie",
      "exercice",
      "journal",
      "grand livre",
      "balance",
      "budget",
      "résultat",
    ],
  },
  "track-compta-3": {
    list: [
      "12 500",
      "48 750,25",
      "1 200 000",
      "18 %",
      "3,5 %",
      "TVA",
      "HT",
      "TTC",
      "x 12",
      "+ 4 000",
      "- 2 500",
      "= 9 750",
      "31/12/2026",
      "01/01/2026",
    ],
  },
  "track-compta-4": {
    list: [
      "601 achats",
      "411 clients",
      "401 fournisseurs",
      "521 banque",
      "571 caisse",
      "701 ventes",
      "445 TVA",
      "641 salaires",
      "622 loyers",
      "626 frais postaux",
      "681 dotations",
      "101 capital",
    ],
  },
  "track-compta-5": {
    texts: [
      "Achat de fournitures de bureau payé en espèces : 15 000 FCFA.",
      "Vente de marchandises à crédit au client Diallo : 120 000 FCFA.",
      "Paiement du loyer de juin par virement : 250 000 FCFA.",
      "Règlement du fournisseur Sahel Bureautique par chèque : 87 500 FCFA.",
      "Encaissement d'une facture client par Wave : 46 200 FCFA.",
    ],
  },
  "track-compta-6": {
    texts: [
      "Le montant hors taxes est de 50 000 FCFA. La TVA à 18 % s'élève à 9 000 FCFA, soit 59 000 FCFA TTC.",
      "Une remise de 5 % sur 80 000 FCFA donne 4 000 FCFA, soit un net de 76 000 FCFA.",
      "Le chiffre d'affaires du mois progresse de 12 % : il passe de 2 500 000 à 2 800 000 FCFA.",
      "La marge est de 30 % : pour un coût de 7 000 FCFA, le prix de vente est de 10 000 FCFA.",
      "Les charges fixes représentent 45 % du budget mensuel.",
    ],
  },
  "track-compta-7": {
    texts: [
      "Le 05/06/2026, débit du compte 601 achats pour 150 000 FCFA, crédit du compte 401 fournisseurs.",
      "Le 10/06/2026, débit du compte 411 clients pour 236 000 FCFA, crédit des comptes 701 et 445.",
      "Le 15/06/2026, débit du compte 521 banque, crédit du compte 411 clients : 236 000 FCFA.",
      "Le 30/06/2026, débit du compte 641 salaires pour 1 350 000 FCFA, crédit du compte 521 banque.",
      "Chaque écriture doit être équilibrée : le total des débits est égal au total des crédits.",
    ],
  },
  "track-compta-8": {
    texts: [
      "Le rapprochement bancaire compare le relevé de la banque avec le compte 521 de l'entreprise.",
      "Un chèque émis le 28 juin n'apparaît pas encore sur le relevé : il faut le noter en écart.",
      "Les frais bancaires de 3 500 FCFA figurent sur le relevé mais pas dans la comptabilité.",
      "Après correction, le solde comptable et le solde bancaire sont égaux : 4 812 300 FCFA.",
      "Le rapprochement se fait chaque mois, avant la clôture.",
    ],
  },
  "track-compta-9": {
    texts: [
      "Note de frais numéro 2026-014. Employé : Ibrahima Fall, service commercial. Mission à Saint-Louis du 3 au 5 juin 2026.",
      "Transport aller-retour : 18 000 FCFA. Hébergement, 2 nuits à 25 000 FCFA : 50 000 FCFA. Repas : 21 500 FCFA.",
      "Total des frais : 89 500 FCFA. Avance reçue le 01/06 : 50 000 FCFA. Reste à rembourser : 39 500 FCFA.",
      "Pièces jointes : 6 reçus. Validé par le chef de service le 08/06/2026.",
    ],
  },
  "track-compta-10": {
    texts: [
      "Budget prévisionnel du 3e trimestre 2026. Recettes attendues : ventes 7 800 000 FCFA, prestations 1 200 000 FCFA.",
      "Dépenses prévues : salaires 4 050 000 FCFA, loyer 750 000 FCFA, électricité et eau 210 000 FCFA, internet 90 000 FCFA.",
      "Achats de marchandises : 2 600 000 FCFA. Publicité : 300 000 FCFA. Imprévus : 150 000 FCFA.",
      "Résultat prévisionnel : 9 000 000 - 8 150 000 = 850 000 FCFA, soit une marge de 9,4 %.",
    ],
  },
  "track-compta-11": {
    texts: [
      "Bilan simplifié au 31/12/2026. Actif : matériel 3 400 000 FCFA, stock 1 150 000 FCFA, créances clients 820 000 FCFA, banque 2 630 000 FCFA.",
      "Total de l'actif : 8 000 000 FCFA. Passif : capital 5 000 000 FCFA, résultat de l'exercice 1 240 000 FCFA.",
      "Dettes fournisseurs : 1 210 000 FCFA. Dettes fiscales et sociales : 550 000 FCFA. Total du passif : 8 000 000 FCFA.",
      "Le bilan est équilibré : le total de l'actif est égal au total du passif.",
    ],
  },
  "track-compta-exam": {
    texts: [
      "Rapport de clôture de juin 2026. Les ventes du mois s'élèvent à 3 245 000 FCFA hors taxes, soit 3 829 100 FCFA TTC avec une TVA de 18 %.",
      "Les achats de marchandises atteignent 1 870 000 FCFA. Les charges de personnel restent stables à 1 350 000 FCFA, et le loyer à 250 000 FCFA.",
      "Le rapprochement bancaire au 30/06 fait apparaître deux écarts : un chèque de 87 500 FCFA non encore débité et des frais de 3 500 FCFA à comptabiliser.",
      "Les créances clients baissent de 15 % grâce aux relances : 6 factures sur 8 ont été réglées par Wave ou par virement.",
      "Le résultat du mois est positif : 312 400 FCFA. Prochaine étape : préparer la déclaration de TVA avant le 15 juillet.",
    ],
  },
} as const satisfies Record<string, LessonContent>;

/* Juridique et administratif ------------------------------------------ */

const JURIDIQUE = {
  "track-juridique-1": {
    list: [
      "loi",
      "droit",
      "acte",
      "contrat",
      "article",
      "alinéa",
      "décret",
      "arrêté",
      "tribunal",
      "juge",
      "avocat",
      "partie",
      "clause",
      "signature",
    ],
  },
  "track-juridique-2": {
    list: [
      "procès-verbal",
      "mise en demeure",
      "attestation",
      "procuration",
      "requête",
      "convocation",
      "notification",
      "pièce jointe",
      "copie conforme",
      "certificat",
      "déclaration",
      "délibération",
    ],
  },
  "track-juridique-3": {
    list: [
      "le bailleur",
      "le preneur",
      "le vendeur",
      "l'acquéreur",
      "le soussigné",
      "la soussignée",
      "le demandeur",
      "le défendeur",
      "le mandant",
      "le mandataire",
      "les parties",
      "le président",
    ],
  },
  "track-juridique-4": {
    list: [
      "article 1er",
      "article 12",
      "alinéa 2",
      "loi 2026-14",
      "décret 2026-108",
      "arrêté 0457",
      "page 3/5",
      "15 jours",
      "30 jours",
      "délai de 2 mois",
      "dossier 2026/117",
      "art. 7-3",
    ],
  },
  "track-juridique-5": {
    texts: [
      "Le présent contrat est conclu pour une durée d'un an, renouvelable par tacite reconduction.",
      "Toute modification du présent acte doit faire l'objet d'un avenant signé par les deux parties.",
      "Le soussigné déclare avoir pris connaissance des conditions générales.",
      "En cas de litige, les parties s'engagent à rechercher d'abord une solution amiable.",
      "Fait en deux exemplaires originaux, un pour chaque partie.",
    ],
  },
  "track-juridique-6": {
    texts: [
      "Article 1er. Objet : le présent règlement fixe les horaires et les règles de vie de l'établissement.",
      "Article 2. Les bureaux sont ouverts du lundi au vendredi, de 8 h à 17 h.",
      "Article 3. Toute absence doit être justifiée dans un délai de 48 heures.",
      "Article 4. Les dispositions du présent règlement entrent en vigueur le 1er septembre 2026.",
      "Article 5. Le directeur est chargé de l'exécution du présent règlement.",
    ],
  },
  "track-juridique-7": {
    texts: [
      "Je soussignée, Aminata Ba, née le 12/04/1990 à Ziguinchor, donne procuration à Moussa Ba.",
      "Le mandataire pourra retirer en mon nom les documents administratifs me concernant.",
      "La présente procuration est valable du 1er au 31 juillet 2026.",
      "Pièces jointes : copie de ma carte d'identité et de celle du mandataire.",
      "Fait à Dakar, le 25 juin 2026, pour servir et valoir ce que de droit.",
    ],
  },
  "track-juridique-8": {
    texts: [
      "Par la présente, nous vous mettons en demeure de régler la somme de 450 000 FCFA.",
      "Cette somme correspond aux loyers impayés des mois d'avril, mai et juin 2026.",
      "A défaut de paiement dans un délai de 15 jours, nous engagerons une procédure judiciaire.",
      "Nous restons disposés à examiner avec vous un échéancier de paiement.",
      "Veuillez agréer, Monsieur, nos salutations distinguées.",
    ],
  },
  "track-juridique-9": {
    texts: [
      "Contrat de bail à usage d'habitation. Entre les soussignés : Monsieur Cheikh Diop, bailleur, et Madame Khady Sy, preneur.",
      "Article 1er. Le bailleur loue au preneur un appartement de trois pièces situé à Mermoz, Dakar.",
      "Article 2. Le loyer mensuel est fixé à 150 000 FCFA, payable avant le 5 de chaque mois.",
      "Article 3. Une caution de deux mois de loyer, soit 300 000 FCFA, est versée à la signature.",
    ],
  },
  "track-juridique-10": {
    texts: [
      "Procès-verbal de l'assemblée générale ordinaire du 20 juin 2026. La séance est ouverte à 10 h sous la présidence de Madame Ndiaye.",
      "Présents : 42 membres sur 60. Le quorum étant atteint, l'assemblée peut valablement délibérer.",
      "Première résolution : les comptes de l'exercice 2025 sont approuvés à l'unanimité.",
      "Deuxième résolution : le bureau est renouvelé pour deux ans. La séance est levée à 12 h 15.",
    ],
  },
  "track-juridique-11": {
    texts: [
      "Attestation de travail. Je soussigné, Alioune Mbaye, directeur des ressources humaines de la société Teranga Services, atteste que :",
      "Madame Rokhaya Sène, née le 03/09/1994 à Kaolack, est employée dans notre société depuis le 1er mars 2022.",
      "Elle occupe le poste d'assistante administrative, en contrat à durée indéterminée.",
      "La présente attestation est délivrée à l'intéressée pour servir et valoir ce que de droit.",
    ],
  },
  "track-juridique-exam": {
    texts: [
      "Contrat de prestation de services. Entre la société Teranga Services, représentée par son directeur, et Monsieur Ousmane Fall, consultant, il est convenu ce qui suit.",
      "Article 1er. Objet : le consultant s'engage à former le personnel à la saisie de documents administratifs, pendant 10 séances de 3 heures.",
      "Article 2. Durée : le présent contrat prend effet le 1er juillet 2026 et se termine le 30 septembre 2026.",
      "Article 3. Prix : la prestation est fixée à 600 000 FCFA, payable en deux fois, la moitié à la signature et le solde à la fin de la formation.",
      "Article 4. Litiges : en cas de désaccord, les parties rechercheront une solution amiable avant toute action devant le tribunal de Dakar. Fait en deux exemplaires.",
    ],
  },
} as const satisfies Record<string, LessonContent>;

/* Santé et secrétariat médical ---------------------------------------- */

const MEDICAL = {
  "track-medical-1": {
    list: [
      "patient",
      "médecin",
      "infirmier",
      "consultation",
      "rendez-vous",
      "dossier",
      "ordonnance",
      "analyse",
      "urgence",
      "soins",
      "service",
      "pharmacie",
      "traitement",
      "visite",
    ],
  },
  "track-medical-2": {
    list: [
      "cardiologie",
      "pédiatrie",
      "gynécologie",
      "radiologie",
      "dermatologie",
      "ophtalmologie",
      "laboratoire",
      "maternité",
      "chirurgie",
      "kinésithérapie",
      "dentiste",
      "médecine générale",
    ],
  },
  "track-medical-3": {
    list: [
      "fièvre",
      "toux",
      "douleur",
      "paludisme",
      "hypertension",
      "diabète",
      "allergie",
      "vaccin",
      "tension",
      "glycémie",
      "fracture",
      "anémie",
      "infection",
      "antibiotique",
    ],
  },
  "track-medical-4": {
    list: [
      "500 mg",
      "1 g",
      "2 fois par jour",
      "3 fois par jour",
      "pendant 7 jours",
      "le matin",
      "le soir",
      "à jeun",
      "38,5",
      "12/8",
      "1 comprimé",
      "5 ml",
    ],
  },
  "track-medical-5": {
    texts: [
      "Bonjour, je voudrais prendre rendez-vous avec le docteur Sall pour une consultation.",
      "Le docteur peut vous recevoir mardi à 10 h 30. Cela vous convient-il ?",
      "Merci de venir 15 minutes en avance avec votre carnet de santé.",
      "Votre rendez-vous est confirmé. Vous recevrez un rappel par SMS la veille.",
      "Pour annuler, merci de nous prévenir au moins 24 heures avant.",
    ],
  },
  "track-medical-6": {
    texts: [
      "Paracétamol 500 mg : 1 comprimé 3 fois par jour pendant 5 jours.",
      "Amoxicilline 1 g : 1 comprimé matin et soir pendant 7 jours, au milieu du repas.",
      "Sirop contre la toux : 5 ml le soir au coucher, pendant 6 jours.",
      "Contrôle de la tension dans 15 jours. Régime pauvre en sel.",
      "Ne pas dépasser la dose prescrite. En cas de doute, demandez à votre pharmacien.",
    ],
  },
  "track-medical-7": {
    texts: [
      "Patiente de 34 ans, reçue pour fièvre à 38,5 et maux de tête depuis deux jours.",
      "Le test rapide du paludisme est positif. Un traitement est prescrit pour 3 jours.",
      "Tension artérielle : 12/8. Poids : 64 kg. Pas d'allergie connue.",
      "Conseils : bien s'hydrater, se reposer et dormir sous moustiquaire.",
      "Revoir la patiente dans 72 heures si la fièvre persiste.",
    ],
  },
  "track-medical-8": {
    texts: [
      "Bilan sanguin demandé : numération formule sanguine, glycémie à jeun et créatinine.",
      "Les prélèvements se font au laboratoire du lundi au samedi, de 7 h à 11 h.",
      "Résultat de la glycémie à jeun : 1,05 g/l, dans les valeurs normales.",
      "Le taux d'hémoglobine est de 10,8 g/dl : une légère anémie est constatée.",
      "Les résultats seront transmis au médecin traitant dès demain.",
    ],
  },
  "track-medical-9": {
    texts: [
      "Compte rendu de consultation du 18/06/2026. Patient : Monsieur Abdoulaye Kane, 58 ans, suivi pour hypertension.",
      "Motif : contrôle trimestriel. Le patient se plaint de vertiges légers le matin.",
      "Examen : tension 15/9, pouls régulier à 76 par minute, poids stable à 81 kg.",
      "Conduite à tenir : adaptation du traitement, régime sans sel, marche de 30 minutes par jour. Prochain contrôle dans un mois.",
    ],
  },
  "track-medical-10": {
    texts: [
      "Docteur Sall, médecin généraliste. Cabinet médical Keur Sante, avenue Bourguiba, Dakar. Ordonnance du 18/06/2026.",
      "Patient : Monsieur Abdoulaye Kane. Amlodipine 5 mg : 1 comprimé le matin, pendant 3 mois.",
      "Hydrochlorothiazide 12,5 mg : 1 comprimé le matin, pendant 3 mois.",
      "Bilan sanguin à faire dans 4 semaines : ionogramme et créatinine. Signature et cachet du médecin.",
    ],
  },
  "track-medical-11": {
    texts: [
      "Lettre de liaison. Cher confrère, je vous adresse Madame Coumba Faye, 45 ans, pour avis cardiologique.",
      "Elle présente depuis un mois un essoufflement à l'effort et des palpitations.",
      "L'électrocardiogramme du 16/06 montre un rythme rapide. Le bilan sanguin est joint à ce courrier.",
      "Je vous remercie de bien vouloir la recevoir et vous prie de croire à mes sentiments confraternels.",
    ],
  },
  "track-medical-exam": {
    texts: [
      "Compte rendu d'hospitalisation. Service de médecine interne, hôpital régional de Thiès. Patient : Monsieur Ibrahima Diouf, 62 ans.",
      "Entré le 10/06/2026 pour fièvre à 39 et fatigue importante. Le bilan a montré un paludisme grave avec une anémie à 8,2 g/dl.",
      "Traitement : perfusion pendant 3 jours, puis relais par comprimés. Une transfusion a été réalisée le 11/06. L'évolution a été favorable.",
      "Sortie le 15/06/2026. Le patient est sans fièvre, la tension est de 13/8 et l'hémoglobine remonte à 10,1 g/dl.",
      "Suivi : contrôle chez le médecin traitant dans 7 jours, bilan sanguin dans 15 jours, et dormir sous moustiquaire imprégnée.",
    ],
  },
} as const satisfies Record<string, LessonContent>;

/* Journalisme et rédaction web ---------------------------------------- */

const REDACTION = {
  "track-redaction-1": {
    list: [
      "article",
      "titre",
      "chapeau",
      "source",
      "auteur",
      "rubrique",
      "brève",
      "interview",
      "reportage",
      "citation",
      "lecteur",
      "publication",
      "rédaction",
      "photo",
    ],
  },
  "track-redaction-2": {
    list: [
      "#Dakar",
      "#Sport",
      "#Culture",
      "@frappe",
      "https://",
      "www.",
      ".sn",
      ".com",
      "#Lions",
      "#Afrique",
      "@redaction",
      "#Info",
    ],
  },
  "track-redaction-3": {
    list: [
      "selon",
      "d'après",
      "a déclaré",
      "a confirmé",
      "a annoncé",
      "a précisé",
      "a rappelé",
      "en effet",
      "toutefois",
      "par ailleurs",
      "en revanche",
      "enfin",
    ],
  },
  "track-redaction-4": {
    list: [
      "Dakar",
      "Thiès",
      "Ziguinchor",
      "Abidjan",
      "Bamako",
      "Conakry",
      "Lomé",
      "Cotonou",
      "Niamey",
      "Ouagadougou",
      "Nouakchott",
      "Banjul",
    ],
  },
  "track-redaction-5": {
    texts: [
      "Dakar : la nouvelle ligne de bus rapide transporte 300 000 voyageurs par jour.",
      "Football : les Lions s'imposent 2 à 0 et se qualifient pour la finale.",
      "Culture : le festival de jazz de Saint-Louis revient du 5 au 9 juin.",
      "Météo : de fortes pluies sont attendues ce week-end sur le sud du pays.",
      "Economie : les exportations de mangues progressent de 15 % cette année.",
    ],
  },
  "track-redaction-6": {
    texts: [
      "Selon le ministère de l'Education, 85 % des candidats ont réussi le concours cette année.",
      "Le maire a annoncé l'ouverture de trois nouvelles bibliothèques avant la fin de l'année.",
      "D'après les organisateurs, plus de 20 000 personnes ont assisté au concert.",
      "Interrogée par notre rédaction, la directrice a confirmé le report de la rentrée.",
      "Toutefois, plusieurs associations demandent davantage de moyens pour les écoles.",
    ],
  },
  "track-redaction-7": {
    texts: [
      "Nouveau ! Notre guide pour apprendre à taper vite est en ligne. A lire ici : https://frappe.sn/guide",
      "Merci à nos 10 000 abonnés ! Pour fêter ça, on vous prépare une surprise. #Merci",
      "En direct de la foire de Dakar : venez nous voir au stand B12 jusqu'à dimanche. @frappe",
      "Sondage du jour : tapez-vous avec tous vos doigts ? Répondez en commentaire !",
      "Ce soir à 20 h, live avec notre coach pour répondre à toutes vos questions. #Live",
    ],
  },
  "track-redaction-8": {
    texts: [
      "Votre titre doit être court, clair et donner envie de lire la suite.",
      "Le chapeau résume l'essentiel en deux phrases : qui, quoi, où, quand et pourquoi.",
      "Citez toujours vos sources et vérifiez chaque chiffre avant de publier.",
      "Un bon article répond aux questions du lecteur dans l'ordre où il se les pose.",
      "Relisez-vous à voix haute : les fautes et les phrases trop longues se repèrent mieux.",
    ],
  },
  "track-redaction-9": {
    texts: [
      "Thiès inaugure son premier centre numérique pour les jeunes.",
      "Le centre, installé près de la gare, propose des ordinateurs, une connexion internet et des formations gratuites.",
      "Selon la mairie, 500 jeunes pourront y suivre chaque année des cours de bureautique, de saisie et de programmation.",
      "Les inscriptions sont ouvertes jusqu'au 30 juin. Les cours commenceront en septembre.",
    ],
  },
  "track-redaction-10": {
    texts: [
      "Interview. Aïssatou Diallo, 24 ans, a créé une application pour les commerçants du marché Sandaga.",
      "Question : comment vous est venue l'idée ? Réponse : ma mère vend des tissus et notait tout dans un cahier.",
      "Question : combien de commerçants l'utilisent aujourd'hui ? Réponse : un peu plus de 1 200, dans quatre marchés de Dakar.",
      "Question : quelle est la suite ? Réponse : nous voulons ajouter le paiement par mobile money avant la fin de l'année.",
    ],
  },
  "track-redaction-11": {
    texts: [
      "Comment bien préparer un entretien d'embauche ? Voici nos 5 conseils.",
      "1. Renseignez-vous sur l'entreprise : son activité, ses clients et ses valeurs.",
      "2. Préparez trois exemples concrets de ce que vous avez réussi. 3. Arrivez 10 minutes en avance.",
      "4. Posez au moins une question à la fin de l'entretien. 5. Envoyez un message de remerciement le jour même.",
    ],
  },
  "track-redaction-exam": {
    texts: [
      "Saint-Louis : la saison touristique démarre fort. Les hôtels de la ville affichent complet pour le festival de jazz, du 5 au 9 juin 2026.",
      "Selon l'office du tourisme, plus de 35 000 visiteurs sont attendus cette année, contre 28 000 l'an dernier, soit une hausse de 25 %.",
      "Les commerçants du marché Sor se réjouissent. Interrogé par notre rédaction, un vendeur d'artisanat a déclaré avoir doublé ses ventes en une semaine.",
      "Toutefois, la circulation sur le pont Faidherbe inquiète les habitants. La mairie a annoncé des navettes gratuites entre la gare et le centre-ville.",
      "Programme complet et billets sur le site du festival. Retrouvez aussi nos photos et nos vidéos sur nos réseaux avec #JazzSaintLouis.",
    ],
  },
} as const satisfies Record<string, LessonContent>;

/* Commerce et vente ------------------------------------------------------ */

const COMMERCE = {
  "track-commerce-1": {
    list: [
      "prix",
      "vente",
      "client",
      "produit",
      "stock",
      "remise",
      "promotion",
      "devis",
      "commande",
      "livraison",
      "caisse",
      "rayon",
      "marge",
      "fournisseur",
    ],
  },
  "track-commerce-2": {
    list: [
      "bon de commande",
      "bon de livraison",
      "facture pro forma",
      "fiche produit",
      "catalogue",
      "tarif",
      "quantité",
      "prix unitaire",
      "frais de port",
      "acompte",
      "garantie",
      "retour",
    ],
  },
  "track-commerce-3": {
    list: [
      "2 500 FCFA",
      "15 000 FCFA",
      "- 10 %",
      "- 20 %",
      "x 3",
      "x 12",
      "lot de 6",
      "carton de 24",
      "25 kg",
      "1,5 l",
      "taille M",
      "réf. 4471",
    ],
  },
  "track-commerce-4": {
    list: [
      "neuf",
      "solide",
      "léger",
      "pratique",
      "garanti",
      "économique",
      "élégant",
      "rapide",
      "naturel",
      "local",
      "confortable",
      "durable",
    ],
  },
  "track-commerce-5": {
    texts: [
      "Bonjour, que puis-je faire pour vous aujourd'hui ?",
      "Ce modèle existe en trois couleurs : noir, bleu et rouge.",
      "Le prix est de 15 000 FCFA, et il est garanti un an.",
      "Pour deux achetés, nous vous offrons le troisième.",
      "Vous pouvez payer en espèces, par carte ou par mobile money.",
    ],
  },
  "track-commerce-6": {
    texts: [
      "Sac en wax fait main, 100 % coton, doublure intérieure et poche zippée. Prix : 12 000 FCFA.",
      "Ventilateur sur pied, 3 vitesses, silencieux et économique. Garantie 12 mois. Prix : 25 000 FCFA.",
      "Riz parfumé local, sac de 25 kg, récolte 2026. Livraison gratuite dès 2 sacs.",
      "Chaussures en cuir, tailles 38 à 45, fabriquées à Ngaye Mékhé. Prix : 18 500 FCFA.",
      "Jus de bissap naturel, bouteille de 1,5 l, sans conservateur. 1 000 FCFA la bouteille.",
    ],
  },
  "track-commerce-7": {
    texts: [
      "Bonjour Madame Fall, suite à votre demande, voici notre devis pour 20 chaises et 5 tables.",
      "Nous vous rappelons que votre facture FAC-2026-0611 arrive à échéance le 30 juin.",
      "Votre commande est prête : vous pouvez passer la retirer à partir de demain 9 h.",
      "Profitez de nos soldes d'été : jusqu'à 30 % de remise sur tout le magasin jusqu'au 15 juillet.",
      "Merci pour votre achat ! Donnez-nous votre avis et recevez un bon de 1 000 FCFA.",
    ],
  },
  "track-commerce-8": {
    texts: [
      "Le client hésite entre deux modèles : présentez d'abord les avantages, puis le prix.",
      "Une bonne vente commence par une bonne écoute : posez des questions avant de proposer.",
      "Si le client trouve le produit trop cher, montrez ce qu'il gagne en qualité et en durée.",
      "Proposez toujours un produit complémentaire : une housse avec un téléphone, des piles avec une lampe.",
      "Notez chaque vente dans le cahier ou l'application, avec la date et le moyen de paiement.",
    ],
  },
  "track-commerce-9": {
    texts: [
      "Devis numéro DEV-2026-042 du 12/06/2026. Client : école Les Petits Génies, Pikine.",
      "20 chaises en bois à 9 500 FCFA, soit 190 000 FCFA. 5 tables à 32 000 FCFA, soit 160 000 FCFA.",
      "Total : 350 000 FCFA. Remise de 5 % : 17 500 FCFA. Net à payer : 332 500 FCFA. Livraison offerte.",
      "Devis valable 30 jours. Acompte de 30 % à la commande, solde à la livraison.",
    ],
  },
  "track-commerce-10": {
    texts: [
      "Bon de commande BC-2026-118. Fournisseur : Sahel Distribution, zone industrielle, Dakar.",
      "Article 1 : savon de Marseille, carton de 48, quantité 10, prix unitaire 14 400 FCFA.",
      "Article 2 : huile végétale, bidon de 20 l, quantité 6, prix unitaire 21 000 FCFA.",
      "Total de la commande : 270 000 FCFA. Livraison souhaitée le 20/06/2026 avant 12 h.",
    ],
  },
  "track-commerce-11": {
    texts: [
      "Rapport des ventes de la semaine du 15 au 21 juin 2026. Chiffre d'affaires : 1 845 000 FCFA, en hausse de 8 %.",
      "Meilleures ventes : ventilateurs (42 unités), sacs en wax (35 unités) et jus de bissap (210 bouteilles).",
      "Paiements : 55 % par mobile money, 35 % en espèces et 10 % par carte.",
      "Stock à commander en urgence : ventilateurs et piles. Prochaine promotion prévue pour la Tabaski.",
    ],
  },
  "track-commerce-exam": {
    texts: [
      "Offre spéciale rentrée 2026 ! Du 1er au 30 septembre, la boutique Keur Bureau vous propose ses kits scolaires à prix réduit.",
      "Kit primaire : 10 cahiers, 1 trousse complète, 1 ardoise et 1 cartable, pour 15 500 FCFA au lieu de 19 000 FCFA, soit 18 % de remise.",
      "Kit collège : 12 cahiers grand format, 1 calculatrice, 1 dictionnaire et 1 sac à dos renforcé, pour 32 000 FCFA. Garantie 6 mois sur le sac.",
      "Pour les écoles et les associations, un devis gratuit est envoyé sous 24 h. Livraison offerte à partir de 20 kits commandés.",
      "Paiement en espèces, par carte ou par mobile money. Commandez sur notre site, par WhatsApp au 77 450 12 12, ou directement en boutique.",
    ],
  },
} as const satisfies Record<string, LessonContent>;

/** Contenu des six nouveaux parcours, par identifiant de leçon. */
export const CAREER_CONTENT = {
  ...CLIENT,
  ...COMPTA,
  ...JURIDIQUE,
  ...MEDICAL,
  ...REDACTION,
  ...COMMERCE,
} as const satisfies Record<string, LessonContent>;
