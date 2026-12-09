// ==========================================
// API DU CHAT : /api/chat
// Ce fichier s'exécute sur le SERVEUR (Vercel), jamais dans le navigateur.
// Sur Vercel, un fichier du dossier api/ = une adresse : api/chat.js → /api/chat
// ==========================================

import { repondreEnSimulation } from "../lib/simulation.js";
import { repondreAvecClaude } from "../lib/claude.js";

// Longueur maximale d'une question (protège le serveur des messages géants)
const LONGUEUR_MAX = 500;
// Nombre maximum de messages précédents gardés comme « mémoire » (limite le coût)
const HISTORIQUE_MAX = 6;

// Petite fonction pour répondre une erreur en JSON avec le bon code
function erreur(message, code) {
  return Response.json({ erreur: message }, { status: code });
}

// Nettoie l'historique envoyé par le navigateur.
// Règle d'or : on ne fait JAMAIS confiance à ce qui arrive d'Internet.
// On ne garde que des messages bien formés, courts, et seulement les derniers.
function nettoyerHistorique(historique) {
  if (!Array.isArray(historique)) {
    return [];
  }
  const propres = historique
    .filter(m =>
      (m?.role === "user" || m?.role === "assistant") &&
      typeof m.contenu === "string" &&
      m.contenu.trim() !== ""
    )
    .map(m => ({ role: m.role, contenu: m.contenu.slice(0, 1000) }))
    .slice(-HISTORIQUE_MAX);

  // L'API de Claude exige que la conversation commence par un message de l'utilisateur
  while (propres.length > 0 && propres[0].role !== "user") {
    propres.shift();
  }
  return propres;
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

  // 3. On choisit le mode
  // process.env = les « variables d'environnement » : des réglages secrets rangés sur le serveur
  if (!process.env.ANTHROPIC_API_KEY) {
    // 🧩 Pas de clé : mode simulation (gratuit)
    return Response.json({ reponse: repondreEnSimulation(question.trim()), mode: "simulation" });
  }

  // 🤖 Une clé existe : on demande à Claude
  try {
    const historique = nettoyerHistorique(donnees.historique);
    const reponse = await repondreAvecClaude(historique, question.trim());
    return Response.json({ reponse: reponse, mode: "claude" });
  } catch (probleme) {
    // Le détail va dans les journaux de Vercel (visibles par toi seul), jamais au visiteur
    console.error("Erreur Claude :", probleme?.status, probleme?.message);
    return erreur("L'assistant est momentanément indisponible. Réessayez dans un instant.", 503);
  }
}
