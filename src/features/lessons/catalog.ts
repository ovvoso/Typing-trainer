export interface Lesson {
  id: string;
  name: string;
  keys: string; // toutes les touches autorisées (cumulatif)
  newKeys: string; // nouvelles touches introduites par la leçon
  useWords?: boolean; // vrais mots plutôt que des drills de lettres
  punctuation?: boolean;
  numbers?: boolean;
}

// Précision minimale pour valider une leçon et débloquer la suivante.
export const PASS_ACCURACY = 90;

const HOME = "qsdfghjklm";
const ALL = "azertyuiopqsdfghjklmwxcvbn";

// Progression AZERTY : doigts au repos → rangées → mots → ponctuation → chiffres.
export const lessons: Lesson[] = [
  {
    id: "l1",
    name: "Position de repos",
    newKeys: "fghj",
    keys: "fghj",
  },
  {
    id: "l2",
    name: "Majeurs & annulaires",
    newKeys: "dslk",
    keys: "fghjdslk",
  },
  {
    id: "l3",
    name: "Auriculaires (rangée du milieu)",
    newKeys: "qm",
    keys: HOME,
  },
  {
    id: "l4",
    name: "Rangée du haut — gauche",
    newKeys: "azert",
    keys: HOME + "azert",
  },
  {
    id: "l5",
    name: "Rangée du haut — droite",
    newKeys: "yuiop",
    keys: HOME + "azertyuiop",
  },
  {
    id: "l6",
    name: "Rangée du bas",
    newKeys: "wxcvbn",
    keys: ALL,
  },
  {
    id: "l7",
    name: "Mots complets",
    newKeys: "",
    keys: ALL,
    useWords: true,
  },
  {
    id: "l8",
    name: "Majuscules & ponctuation",
    newKeys: "",
    keys: ALL,
    useWords: true,
    punctuation: true,
  },
  {
    id: "l9",
    name: "Chiffres",
    newKeys: "",
    keys: ALL,
    useWords: true,
    numbers: true,
  },
];
