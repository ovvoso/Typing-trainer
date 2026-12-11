/**
 * Textes légaux de frappe : conditions d'utilisation, conditions de vente,
 * confidentialité. Écrits pour être lus (phrases courtes, tutoiement),
 * comme ceux des grands services grand public.
 */

/** Informations sur l'éditeur, reprises dans les trois textes. */
export const PUBLISHER = {
  name: "Thierno Maadjou Sow",
  service: "frappe",
  country: "Sénégal",
  /** Adresse de contact ; `null` : pas encore ouverte. */
  email: null as string | null,
} as const;

/** Date de la dernière mise à jour des textes. */
export const LEGAL_UPDATED = "11 décembre 2026";

export type LegalId = "terms" | "sales" | "privacy";

export interface LegalSection {
  title: string;
  paragraphs: readonly string[];
  list?: readonly string[];
}

export interface LegalDoc {
  id: LegalId;
  title: string;
  /** Résumé en une phrase, en tête de page. */
  summary: string;
  sections: readonly LegalSection[];
}

const CONTACT =
  PUBLISHER.email === null
    ? "Pour toute question, écris-nous depuis la page Profil de l'app ; une adresse de contact dédiée sera indiquée ici."
    : `Pour toute question, écris-nous à ${PUBLISHER.email}.`;

export const LEGAL_DOCS: Readonly<Record<LegalId, LegalDoc>> = {
  terms: {
    id: "terms",
    title: "Conditions d'utilisation",
    summary:
      "Les règles pour utiliser frappe : ce que nous t'offrons, ce que nous attendons de toi.",
    sections: [
      {
        title: "1. Qui sommes-nous ?",
        paragraphs: [
          `frappe est une application pour apprendre à taper au clavier, éditée par ${PUBLISHER.name} (${PUBLISHER.country}).`,
          CONTACT,
        ],
      },
      {
        title: "2. Accepter ces conditions",
        paragraphs: [
          "En utilisant frappe, et en particulier en créant un profil, tu acceptes ces conditions et la politique de confidentialité. Si tu n'es pas d'accord, n'utilise pas le service.",
          "Si tu as moins de 15 ans, demande à un parent ou à un responsable de les lire avec toi et de donner son accord.",
        ],
      },
      {
        title: "3. Ce que frappe t'offre",
        paragraphs: [
          "Les leçons, l'entraînement, le test certifié et son résultat, les ligues, les badges, les quêtes et les statistiques sont gratuits et le restent. frappe ne contient pas de publicité.",
          "frappe Pro ajoute des fonctions payantes (voir les conditions de vente). Nous pouvons faire évoluer le service : ajouter, modifier ou retirer des fonctions, en particulier pour l'améliorer ou le sécuriser.",
        ],
      },
      {
        title: "4. Ton profil",
        paragraphs: [
          "Tu peux utiliser frappe sans compte : tes progrès restent alors sur ton appareil. Avec un profil, ils sont sauvegardés et synchronisés sur tous tes appareils.",
          "Donne une adresse e-mail valide et garde ton mot de passe secret : tu es responsable de ce qui est fait avec ton profil. Préviens-nous si tu penses qu'il a été utilisé par quelqu'un d'autre.",
          "Tu peux supprimer ton profil à tout moment depuis la page Profil : tes données en ligne sont alors effacées.",
        ],
      },
      {
        title: "5. Bonne conduite",
        paragraphs: ["En utilisant frappe, tu t'engages à ne pas :"],
        list: [
          "choisir un nom ou une photo injurieux, choquants ou qui se font passer pour quelqu'un d'autre ;",
          "tricher (robot, script, copier-coller) pour gagner de l'XP, monter dans les ligues ou obtenir un certificat ;",
          "chercher à contourner la sécurité, à accéder aux données d'autres personnes ou à perturber le service ;",
          "revendre ou partager un accès payant ou un code promo personnel.",
        ],
      },
      {
        title: "6. Suspension",
        paragraphs: [
          "En cas de manquement à ces règles, nous pouvons retirer un nom ou une photo, annuler des résultats obtenus en trichant, ou suspendre le profil. Sauf urgence, nous te prévenons d'abord.",
        ],
      },
      {
        title: "7. Certificats",
        paragraphs: [
          "Le certificat atteste le résultat obtenu au test de vitesse de frappe dans l'app, à la date indiquée. Il ne remplace pas un diplôme ni une certification professionnelle officielle.",
        ],
      },
      {
        title: "8. Propriété",
        paragraphs: [
          "L'app, ses textes, ses leçons, son design et la mascotte Clac appartiennent à l'éditeur. Tu peux partager tes certificats et tes résultats ; le reste ne peut pas être copié ou réutilisé sans accord.",
        ],
      },
      {
        title: "9. Disponibilité et responsabilité",
        paragraphs: [
          "Nous faisons de notre mieux pour que frappe fonctionne bien, mais le service peut être interrompu (maintenance, panne d'un hébergeur, réseau). Il est fourni tel quel, dans la mesure permise par la loi.",
        ],
      },
      {
        title: "10. Changements de ces conditions",
        paragraphs: [
          "Nous pouvons modifier ces conditions. En cas de changement important, nous te prévenons dans l'app avant qu'il s'applique. La date de mise à jour est indiquée en bas de cette page.",
        ],
      },
      {
        title: "11. Droit applicable",
        paragraphs: [
          `Ces conditions sont soumises au droit du ${PUBLISHER.country}. En cas de désaccord, nous cherchons d'abord une solution amiable ; à défaut, les tribunaux compétents sont ceux de Dakar, sans te priver des protections de la loi de ton pays de résidence.`,
        ],
      },
    ],
  },
  sales: {
    id: "sales",
    title: "Conditions de vente",
    summary:
      "Ce que tu achètes avec frappe Pro, comment tu paies, et tes droits.",
    sections: [
      {
        title: "1. Ce qui est vendu",
        paragraphs: ["frappe propose trois achats :"],
        list: [
          "Pro mensuel : l'accès à frappe Pro pendant un mois ;",
          "Pro annuel : l'accès à frappe Pro pendant un an ;",
          "Un certificat : le déblocage d'un certificat (téléchargement, partage, impression), définitif.",
        ],
      },
      {
        title: "2. Prix",
        paragraphs: [
          "Les prix sont affichés dans la devise de ton pays (franc CFA, franc guinéen, euro…), toutes taxes comprises, avant le paiement. Le prix appliqué est celui affiché au moment de l'achat ; c'est notre serveur qui le fixe.",
          "Les frais éventuels de ton opérateur de mobile money ou de ta banque restent à ta charge.",
        ],
      },
      {
        title: "3. Paiement",
        paragraphs: [
          "Le paiement se fait par mobile money (Wave, Orange Money, MTN, Moov…) ou par carte bancaire, par l'intermédiaire d'un prestataire de paiement agréé. frappe ne voit ni ne garde jamais ton code secret ni ton numéro de carte.",
          "L'accès est donné dès que le prestataire nous confirme le paiement. Un paiement échoué ou annulé ne donne rien et n'est pas prélevé.",
          "Pendant la phase de test, certains comptes peuvent simuler un paiement : aucun argent n'est alors prélevé.",
        ],
      },
      {
        title: "4. Durée, pas de renouvellement automatique",
        paragraphs: [
          "Un abonnement n'est jamais renouvelé automatiquement : à la fin de la période, frappe redevient gratuit, sans aucun prélèvement. Tu peux renouveler toi-même dans les 7 jours qui précèdent la fin ; le temps restant n'est pas perdu.",
          "Passer du mensuel à l'annuel est possible à tout moment : l'année s'ajoute au temps restant.",
        ],
      },
      {
        title: "5. Rétractation et remboursement",
        paragraphs: [
          "frappe Pro et les certificats sont des contenus numériques fournis immédiatement après le paiement. En payant, tu demandes cet accès immédiat et tu reconnais perdre ton droit de rétractation dès que l'accès commence, comme le prévoit la loi pour ces contenus (notamment dans l'Union européenne).",
          "Si tu as payé sans recevoir ton accès, ou si tu as été prélevé deux fois, contacte-nous : nous rétablissons l'accès ou nous te remboursons.",
        ],
      },
      {
        title: "6. Codes promo",
        paragraphs: [
          "Un code promo est personnel : il s'utilise une seule fois par profil, dans la limite indiquée. Il n'a pas de valeur en argent et ne peut être ni échangé ni remboursé.",
        ],
      },
      {
        title: "7. Fin de l'accès",
        paragraphs: [
          "Si tu supprimes ton profil, l'accès Pro restant et les certificats débloqués sont perdus, sans remboursement. En cas de suspension pour fraude ou triche (voir les conditions d'utilisation), aucun remboursement n'est dû.",
        ],
      },
      {
        title: "8. Réclamations",
        paragraphs: [
          CONTACT,
          `Ces conditions sont soumises au droit du ${PUBLISHER.country}, sans te priver des protections de la loi de ton pays de résidence.`,
        ],
      },
    ],
  },
  privacy: {
    id: "privacy",
    title: "Politique de confidentialité",
    summary:
      "Quelles données frappe utilise, pourquoi, et comment tu gardes le contrôle.",
    sections: [
      {
        title: "1. En bref",
        paragraphs: [
          "frappe collecte le minimum pour te faire progresser. Pas de publicité, pas de revente de données, pas de traceur publicitaire.",
          `Le responsable du traitement est ${PUBLISHER.name}, éditeur de frappe (${PUBLISHER.country}).`,
        ],
      },
      {
        title: "2. Sans profil",
        paragraphs: [
          "Sans profil, tes progrès, tes réglages et tes statistiques restent dans ton navigateur (stockage local). Ils ne nous sont pas envoyés. Effacer les données du site dans ton navigateur les supprime.",
        ],
      },
      {
        title: "3. Avec un profil",
        paragraphs: ["Nous enregistrons :"],
        list: [
          "ton adresse e-mail et ton mot de passe (chiffré : nous ne pouvons pas le lire), pour te connecter ;",
          "ton nom ou pseudo et ta photo, si tu en mets une : ils sont visibles des autres joueurs dans les ligues ;",
          "tes progrès : leçons, étoiles, résultats, statistiques par touche, XP, série, badges, pour les synchroniser entre tes appareils ;",
          "ta place dans les ligues de la semaine ;",
          "tes certificats débloqués, ton accès Pro et l'historique de tes paiements (offre, montant, devise, pays, date, état), pour te donner ce que tu as acheté.",
        ],
      },
      {
        title: "4. Ce que nous ne collectons pas",
        paragraphs: [
          "Nous n'avons jamais accès à ton code de mobile money ni à ton numéro de carte : ils sont saisis chez le prestataire de paiement. Nous n'enregistrons pas ce que tu tapes en dehors des exercices, ni ta position précise. Le pays proposé pour les prix est deviné à partir de la langue et du fuseau horaire de ton appareil, sans géolocalisation.",
        ],
      },
      {
        title: "5. Pourquoi",
        paragraphs: [
          "Ces données servent à fournir le service que tu demandes (ton profil, la synchronisation, les ligues, frappe Pro), à le sécuriser (limiter les abus, empêcher la triche) et à respecter nos obligations légales (comptabilité des paiements). Nous n'utilisons pas tes données pour de la publicité.",
        ],
      },
      {
        title: "6. Qui les traite",
        paragraphs: [
          "Nous faisons appel à des prestataires, qui n'utilisent tes données que pour nous :",
        ],
        list: [
          "Supabase : comptes, base de données et photos, hébergés dans l'Union européenne (Irlande) ;",
          "Cloudflare : hébergement de l'app ;",
          "un prestataire de paiement africain agréé (mobile money et carte), lors d'un achat.",
        ],
      },
      {
        title: "7. Durée de conservation",
        paragraphs: [
          "Tes données sont gardées tant que ton profil existe. Quand tu le supprimes, elles sont effacées, sauf les traces de paiement que la loi oblige à conserver (en général 10 ans), réduites au strict nécessaire.",
        ],
      },
      {
        title: "8. Tes droits",
        paragraphs: [
          "Tu peux accéder à tes données, les corriger (nom et photo depuis la page Profil ; pour l'e-mail, contacte-nous), les supprimer (bouton « Supprimer mon compte » de la page Profil) et t'opposer à leur utilisation. Ces droits te sont garantis notamment par la loi sénégalaise sur les données personnelles (loi n° 2008-12), la loi guinéenne (L/2016/037) et, si tu vis dans l'Union européenne, le RGPD.",
          CONTACT,
          "Tu peux aussi saisir l'autorité de protection des données de ton pays, par exemple la CDP au Sénégal.",
        ],
      },
      {
        title: "9. Sécurité",
        paragraphs: [
          "Les échanges sont chiffrés (HTTPS). Chaque profil ne peut lire que ses propres données, et seuls nos serveurs peuvent donner un accès payant. Aucune mesure n'est parfaite : en cas de fuite qui te concerne, nous te prévenons.",
        ],
      },
      {
        title: "10. Stockage local",
        paragraphs: [
          "frappe utilise le stockage local de ton navigateur pour fonctionner (session de connexion, progrès, réglages, fonctionnement hors ligne). Ce ne sont pas des traceurs publicitaires : aucun bandeau de consentement n'est donc nécessaire.",
        ],
      },
      {
        title: "11. Enfants",
        paragraphs: [
          "frappe convient aux enfants. Avant 15 ans, la création d'un profil doit se faire avec l'accord d'un parent ou d'un responsable.",
        ],
      },
      {
        title: "12. Changements",
        paragraphs: [
          "Si cette politique change de façon importante, nous te prévenons dans l'app. La date de mise à jour est indiquée en bas de cette page.",
        ],
      },
    ],
  },
};
