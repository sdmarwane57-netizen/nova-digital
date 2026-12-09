// ==========================================
// MODE SIMULATION : gratuit, sans IA
// On repère des mots-clés dans la question et on renvoie une réponse préparée,
// construite à partir de la fiche de l'agence.
// ==========================================

import { AGENCE } from "./agence.js";

// Met la question en minuscules et enlève les accents : « Délai » → « delai »
// (comme ça, « délai », « Délai » et « delai » sont reconnus de la même façon)
function simplifier(texte) {
  return texte
    .toLowerCase()
    .normalize("NFD")                    // sépare la lettre de son accent : é → e + ´
    .replace(/[̀-ͯ]/g, "");    // supprime les accents
}

// Vérifie si la question contient au moins un des mots-clés (mot entier).
// « s? » accepte aussi le pluriel : « boutique » reconnaît « boutiques ».
function contientUnMot(question, motsCles) {
  return motsCles.some(mot => new RegExp("\\b" + mot + "s?\\b").test(question));
}

// Met la première lettre en minuscule, sans toucher au reste (« Design UI/UX » → « design UI/UX »)
function minusculeAuDebut(texte) {
  return texte[0].toLowerCase() + texte.slice(1);
}

// Les règles, dans l'ordre : la PREMIÈRE qui correspond gagne.
// (« combien de temps » doit être reconnu comme un délai AVANT « combien » = prix)
const REGLES = [
  {
    motsCles: ["es-tu une ia", "es tu une ia", "robot", "humain", "ia", "intelligence artificielle"],
    reponse: () =>
      "Je suis l'assistant virtuel de " + AGENCE.nom + ". Sur ce site de démonstration, " +
      "mes réponses sont préparées à l'avance (mode simulation) : aucune vraie IA n'est appelée. " +
      "Pour parler à un humain, utilisez le formulaire de contact."
  },
  {
    motsCles: ["combien de temps", "delai", "delais", "duree", "semaines", "rapidement", "quand"],
    reponse: () =>
      "Nos délais habituels : " +
      AGENCE.delais.map(d => minusculeAuDebut(d.offre) + " en " + d.duree).join(", ") +
      ". Le planning exact est fixé ensemble lors du devis."
  },
  {
    motsCles: ["boutique", "e-commerce", "ecommerce", "vendre en ligne", "vente en ligne"],
    reponse: () =>
      "Oui, nous créons des boutiques en ligne, " + AGENCE.tarifs[1].prix +
      ", livrées en " + AGENCE.delais[1].duree + " environ. " +
      "Le devis est gratuit : décrivez-nous votre projet via le formulaire de contact."
  },
  {
    motsCles: ["prix", "tarif", "tarifs", "combien", "cout", "coute", "budget", "devis", "cher"],
    reponse: () =>
      "Voici nos tarifs indicatifs : " +
      AGENCE.tarifs.map(t => minusculeAuDebut(t.offre) + " " + t.prix).join(", ") +
      ". Le devis est gratuit et précise le prix exact de votre projet."
  },
  {
    motsCles: ["seo", "referencement", "google", "visibilite"],
    reponse: () =>
      "Oui, le référencement SEO fait partie de nos services : nous vous aidons à être bien placé " +
      "sur Google, notamment pour les recherches locales. Parlons-en via le formulaire de contact !"
  },
  {
    motsCles: ["application", "applications", "appli", "iphone", "android", "mobile"],
    reponse: () =>
      "Nous créons des applications mobiles pour iPhone et Android, " + AGENCE.tarifs[2].prix +
      ". Chaque application est sur mesure : le devis gratuit permet d'estimer votre projet."
  },
  {
    motsCles: ["design", "maquette", "ui", "ux", "logo", "graphisme"],
    reponse: () =>
      "Nous concevons des interfaces élégantes et faciles à utiliser (design UI/UX). " +
      "Chaque projet commence par une maquette que vous validez avant le développement."
  },
  {
    motsCles: ["marketing", "publicite", "pub", "reseaux sociaux", "instagram", "facebook", "campagne"],
    reponse: () =>
      "Nous accompagnons aussi votre marketing digital : campagnes publicitaires et réseaux sociaux, " +
      "pour attirer et fidéliser vos clients."
  },
  {
    motsCles: ["maintenance", "mise a jour", "mises a jour", "securite", "support", "sauvegarde", "panne"],
    reponse: () =>
      "Notre offre de maintenance (" + AGENCE.tarifs[3].prix + ") comprend les mises à jour, " +
      "la sécurité et les sauvegardes de votre site."
  },
  {
    motsCles: ["comment ca marche", "comment ca se passe", "deroule", "etapes", "methode", "processus"],
    reponse: () =>
      "Voici comment nous travaillons : " +
      AGENCE.methode.map((etape, i) => (i + 1) + ") " + minusculeAuDebut(etape)).join(", ") + "."
  },
  {
    motsCles: ["ou etes", "etes ou", "ou se trouve", "situe", "adresse", "zone", "metz", "moselle", "lorraine",
               "freyming", "deplacez", "region", "ville", "local"],
    reponse: () =>
      "Nous sommes basés à " + AGENCE.ville + " et nous intervenons " + AGENCE.zone + "."
  },
  {
    motsCles: ["contact", "contacter", "joindre", "telephone", "email", "mail", "rendez-vous", "appeler"],
    reponse: () =>
      "Le plus simple : le formulaire de contact en bas de cette page, ou un email à " +
      AGENCE.email + ". Nous répondons sous 24 heures."
  },
  {
    motsCles: ["services", "service", "proposez", "faites", "offre", "offres"],
    reponse: () =>
      "Nos services : " + AGENCE.services.map(s => minusculeAuDebut(s.split(" (")[0])).join(", ") +
      ". Lequel vous intéresse ?"
  },
  {
    motsCles: ["merci"],
    reponse: () => "Avec plaisir ! N'hésitez pas si vous avez d'autres questions."
  },
  {
    motsCles: ["bonjour", "salut", "hello", "coucou", "bonsoir"],
    reponse: () =>
      "Bonjour ! Je peux vous renseigner sur nos services, nos tarifs, nos délais " +
      "ou notre zone d'intervention. Que souhaitez-vous savoir ?"
  }
];

// Choisit la réponse préparée qui correspond à la question
export function trouverReponse(question) {
  const texte = simplifier(question);

  for (const regle of REGLES) {
    if (contientUnMot(texte, regle.motsCles)) {
      return regle.reponse();
    }
  }

  // Aucune règle ne correspond
  return "Je n'ai pas de réponse préparée pour cette question (mode démo). " +
    "Je peux vous parler de nos services, tarifs, délais ou de notre zone d'intervention. " +
    "Pour toute autre demande, utilisez le formulaire de contact.";
}

// Petite pause : attend « ms » millisecondes
function pause(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// La fonction utilisée par api/chat.js.
// « async function* » = une fonction GÉNÉRATRICE : au lieu de tout renvoyer d'un coup,
// elle « donne » (yield) les morceaux un par un, comme un distributeur.
// Ici, on imite une vraie IA : la réponse sort mot après mot.
export async function* repondreEnSimulation(question) {
  const texte = trouverReponse(question);

  // On découpe en mots, en gardant l'espace qui suit chaque mot : « Nos délais » → « Nos », « délais »
  const mots = texte.match(/\S+\s*/g);

  for (const mot of mots) {
    await pause(30);
    yield mot;
  }
}
