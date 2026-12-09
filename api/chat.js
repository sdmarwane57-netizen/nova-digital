// ==========================================
// API DU CHAT : /api/chat
// Ce fichier s'exécute sur le SERVEUR (Vercel), jamais dans le navigateur.
// Sur Vercel, un fichier du dossier api/ = une adresse : api/chat.js → /api/chat
// ==========================================

import { repondreEnSimulation } from "../lib/simulation.js";
import { repondreAvecClaude } from "../lib/claude.js";
import { origineAutorisee, adresseIP, secondesAAttendre, TAILLE_MAX_ENVOI } from "../lib/limites.js";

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

  // 0. LES PROTECTIONS (chapitre 6), de la moins coûteuse à la plus coûteuse

  // 0a. La demande vient-elle bien de notre site ?
  if (!origineAutorisee(requete)) {
    return erreur("Cette demande ne vient pas du site Nova Digital.", 403);
  }

  // 0b. Ce visiteur pose-t-il trop de questions ?
  const attente = secondesAAttendre(adresseIP(requete));
  if (attente > 0) {
    const reponse = erreur(
      "Vous posez beaucoup de questions ! Patientez " + attente + " secondes avant de recommencer.",
      429
    );
    reponse.headers.set("Retry-After", String(attente));   // le délai, lisible par les programmes
    return reponse;
  }

  // 0c. L'envoi est-il trop gros ? (on regarde d'abord la taille annoncée, puis la taille réelle)
  if (Number(requete.headers.get("content-length")) > TAILLE_MAX_ENVOI) {
    return erreur("Le message envoyé est trop volumineux.", 413);
  }
  const texteRecu = await requete.text();
  if (texteRecu.length > TAILLE_MAX_ENVOI) {
    return erreur("Le message envoyé est trop volumineux.", 413);
  }

  // 1. On déballe le JSON reçu (et on gère le cas où ce n'est pas du JSON)
  let donnees;
  try {
    donnees = JSON.parse(texteRecu);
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
  const modeClaude = Boolean(process.env.ANTHROPIC_API_KEY);
  const morceaux = modeClaude
    ? repondreAvecClaude(nettoyerHistorique(donnees.historique), question.trim())  // 🤖 une clé existe
    : repondreEnSimulation(question.trim());                                       // 🧩 pas de clé : gratuit

  // 4. On attend le PREMIER morceau avant de répondre.
  // Si Claude refuse dès le départ (clé invalide, panne…), on peut encore
  // envoyer un vrai message d'erreur, avec son code.
  let premier;
  try {
    premier = await morceaux.next();
  } catch (probleme) {
    // Le détail va dans les journaux de Vercel (visibles par toi seul), jamais au visiteur
    console.error("Erreur de l'assistant :", probleme?.status, probleme?.message);
    return erreur("L'assistant est momentanément indisponible. Réessayez dans un instant.", 503);
  }

  // 5. On répond avec un FLUX : le navigateur reçoit les morceaux un par un
  return reponseEnFlux(premier, morceaux, modeClaude ? "claude" : "simulation");
}

// Transforme les morceaux de texte en un flux (ReadableStream) envoyé au navigateur
function reponseEnFlux(premier, morceaux, mode) {
  const encodeur = new TextEncoder();   // transforme le texte en octets, le format qui circule sur Internet
  let annule = false;                   // devient true si le visiteur ferme la page

  const flux = new ReadableStream({
    // Au démarrage : on envoie le premier morceau, déjà reçu
    start(controleur) {
      if (premier.done) {
        controleur.close();
      } else {
        controleur.enqueue(encodeur.encode(premier.value));
      }
    },
    // À chaque fois que le navigateur est prêt à recevoir la suite
    async pull(controleur) {
      try {
        const suivant = await morceaux.next();
        if (annule) {
          return;                                   // plus personne n'écoute : on s'arrête là
        }
        if (suivant.done) {
          controleur.close();                       // fin de la réponse
        } else {
          controleur.enqueue(encodeur.encode(suivant.value));
        }
      } catch (probleme) {
        if (annule) {
          return;
        }
        // Coupure au milieu : le navigateur verra que le flux s'est interrompu
        console.error("Réponse interrompue :", probleme?.status, probleme?.message);
        controleur.error(probleme);
      }
    },
    // Si le visiteur ferme la page : on arrête de produire (et de payer !) la suite
    cancel() {
      annule = true;
      morceaux.return();
    }
  });

  return new Response(flux, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "X-Assistant-Mode": mode
    }
  });
}
