// Mots français fréquents (sans accents pour le MVP, faciles à taper).
// Les accents et la ponctuation seront ajoutés plus tard comme "skill" optionnel.
export const frWords: string[] = [
  "le", "de", "un", "etre", "et", "en", "avoir", "que", "pour", "dans",
  "ce", "il", "qui", "ne", "sur", "se", "pas", "plus", "pouvoir", "par",
  "je", "avec", "tout", "faire", "son", "mettre", "autre", "on", "mais", "nous",
  "comme", "ou", "si", "leur", "y", "dire", "elle", "devoir", "avant", "deux",
  "meme", "prendre", "aussi", "celui", "donner", "bien", "ou", "trouver", "falloir", "voir",
  "temps", "tres", "savoir", "an", "jour", "monde", "homme", "moi", "aller", "vouloir",
  "petit", "grand", "vie", "sans", "eau", "main", "chose", "aimer", "venir", "toujours",
  "quand", "penser", "sous", "chaque", "encore", "vers", "peu", "beau", "seul", "bon",
  "dont", "porte", "parole", "premier", "depuis", "coeur", "moment", "enfant", "arriver", "partie",
  "nom", "regarder", "connaitre", "cela", "quelque", "point", "mot", "esprit", "passer", "croire",
  "pied", "tenir", "parler", "besoin", "loin", "long", "fort", "vite", "tard", "haut",
  "livre", "table", "chaise", "fenetre", "route", "ville", "campagne", "ecole", "travail", "argent",
  "famille", "ami", "voisin", "musique", "couleur", "lumiere", "ciel", "terre", "mer", "montagne",
  "arbre", "fleur", "oiseau", "chien", "chat", "cheval", "poisson", "matin", "soir", "nuit",
  "semaine", "mois", "annee", "heure", "minute", "seconde", "printemps", "ete", "automne", "hiver",
  "manger", "boire", "dormir", "courir", "marcher", "ecrire", "lire", "chanter", "danser", "jouer",
  "ouvrir", "fermer", "commencer", "finir", "attendre", "chercher", "montrer", "compter", "changer", "garder",
  "rapide", "lent", "facile", "difficile", "chaud", "froid", "nouveau", "vieux", "jeune", "propre",
  "route", "pont", "gare", "avion", "train", "voiture", "velo", "bateau", "chemin", "place",
  "idee", "reve", "espoir", "force", "calme", "joie", "peur", "colere", "silence", "bruit",
];

// Mots français fréquents AVEC accents/cédilles, pour le mode "accents".
export const frWordsAccents: string[] = [
  "être", "été", "très", "après", "même", "déjà", "voilà", "français", "française", "année",
  "première", "dernière", "années", "problème", "système", "modèle", "idée", "société", "élément", "période",
  "qualité", "quantité", "vérité", "beauté", "liberté", "égalité", "réalité", "activité", "cité", "unité",
  "père", "mère", "frère", "rivière", "lumière", "manière", "carrière", "matière", "prière", "colère",
  "élève", "collège", "lycée", "café", "thé", "clé", "épée", "fée", "vélo", "métro",
  "où", "au-delà", "peut-être", "aujourd'hui", "quelqu'un", "c'est", "l'été", "j'espère", "n'être", "s'il",
  "réussir", "créer", "gérer", "espérer", "préférer", "considérer", "révéler", "célébrer", "générer", "libérer",
  "achète", "espère", "préfère", "répète", "complète", "règle", "siècle", "pièce", "nièce", "espèce",
  "garçon", "leçon", "reçu", "aperçu", "déçu", "conçu", "façon", "rançon", "soupçon", "français",
  "goût", "coût", "août", "brûler", "flûte", "théâtre", "fenêtre", "forêt", "hôpital", "hôtel",
  "île", "maître", "connaître", "paraître", "naître", "chaîne", "traîne", "boîte", "âme", "âge",
  "noël", "naïf", "maïs", "aiguë", "canoë", "haïr", "égoïste", "héroïne", "coïncidence", "mosaïque",
];

// Mots anglais fréquents, pour le mode "en".
export const enWords: string[] = [
  "the", "of", "and", "to", "in", "is", "you", "that", "it", "he",
  "was", "for", "on", "are", "as", "with", "his", "they", "at", "be",
  "this", "have", "from", "or", "one", "had", "by", "word", "but", "not",
  "what", "all", "were", "we", "when", "your", "can", "said", "there", "use",
  "an", "each", "which", "she", "do", "how", "their", "if", "will", "up",
  "other", "about", "out", "many", "then", "them", "these", "so", "some", "her",
  "would", "make", "like", "him", "into", "time", "has", "look", "two", "more",
  "write", "go", "see", "number", "no", "way", "could", "people", "my", "than",
  "first", "water", "been", "call", "who", "oil", "its", "now", "find", "long",
  "down", "day", "did", "get", "come", "made", "may", "part", "over", "new",
  "sound", "take", "only", "little", "work", "know", "place", "year", "live", "me",
  "back", "give", "most", "very", "after", "thing", "our", "just", "name", "good",
  "sentence", "man", "think", "say", "great", "where", "help", "through", "much", "before",
  "line", "right", "too", "mean", "old", "any", "same", "tell", "boy", "follow",
  "came", "want", "show", "also", "around", "form", "three", "small", "set", "put",
  "end", "does", "another", "well", "large", "must", "big", "even", "such", "because",
  "turn", "here", "why", "ask", "went", "men", "read", "need", "land", "different",
  "home", "us", "move", "try", "kind", "hand", "picture", "again", "change", "off",
  "play", "spell", "air", "away", "animal", "house", "point", "page", "letter", "mother",
  "answer", "found", "study", "still", "learn", "should", "world", "high", "every", "near",
];
