// ==========================================
// API DU CHAT : /api/chat
// Ce fichier s'exécute sur le SERVEUR (Vercel), jamais dans le navigateur.
// Sur Vercel, un fichier du dossier api/ = une adresse : api/chat.js → /api/chat
// ==========================================

// Longueur maximale d'une question (protège le serveur des messages géants)
const LONGUEUR_MAX = 500;

// Petite fonction pour répondre une erreur en JSON avec le bon code
function erreur(message, code) {
  return Response.json({ erreur: message }, { status: code });
}

// La fonction s'appelle POST : elle répond aux requêtes POST (celles qui ENVOIENT des données)
// « export » la rend visible pour Vercel, qui l'appelle à chaque requête.
export async function POST(requete) {

  // 1. On déballe le JSON reçu (et on gère le cas où ce n'est pas du JSON)
  let donnees;
  try {
    donnees = await requete.json();
  } catch {
    return erreur("Le message doit être envoyé au format JSON.", 400);
  }

  // 2. On vérifie la question, comme pour le formulaire de contact
  // « ?. » : si donnees est vide (null), on obtient undefined au lieu d'un plantage
  const question = donnees?.question;

  // Deux vérifications séparées : chaque refus donne sa vraie raison
  if (typeof question !== "string") {
    return erreur("La question doit être du texte.", 400);
  }

  if (question.trim() === "") {
    return erreur("La question est vide.", 400);
  }

  if (question.length > LONGUEUR_MAX) {
    return erreur("La question est trop longue (" + LONGUEUR_MAX + " caractères maximum).", 400);
  }

  // 3. Pour l'instant, on répète simplement la question (l'IA viendra au chapitre 4)
  return Response.json({
    reponse: "Tu as dit : " + question.trim()
  });
}
