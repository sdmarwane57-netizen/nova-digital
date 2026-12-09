// ==========================================
// ASSISTANT IA : la bulle de discussion
// Ce fichier tourne dans le NAVIGATEUR. Il envoie les questions à /api/chat
// (notre fonction serveur) et affiche les réponses.
// ==========================================

// 1. On récupère les éléments de la bulle
//    (noms différents de ceux de main.js : les deux fichiers partagent les mêmes noms globaux)
const boutonAssistant = document.querySelector(".assistant-bouton");
const panneauAssistant = document.querySelector(".assistant-panneau");
const boutonFermerAssistant = document.querySelector(".assistant-fermer");
const zoneMessages = document.querySelector(".assistant-messages");
const formulaireAssistant = document.querySelector(".assistant-formulaire");
const champQuestion = document.querySelector("#assistant-question");
const boutonEnvoyer = document.querySelector(".assistant-envoyer");

// La « mémoire » de la conversation : la liste des échanges réussis.
// On l'envoie au serveur pour que l'assistant comprenne « et pour une boutique ? »
// Exemple : [{ role: "user", contenu: "Bonjour" }, { role: "assistant", contenu: "Bonjour !…" }]
const historique = [];


// ==========================================
// OUVRIR ET FERMER LE PANNEAU
// ==========================================

function ouvrirAssistant() {
  panneauAssistant.hidden = false;
  boutonAssistant.setAttribute("aria-expanded", "true");
  boutonAssistant.setAttribute("aria-label", "Fermer l'assistant");
  champQuestion.focus();   // le curseur se place directement dans le champ
}

function fermerAssistant() {
  panneauAssistant.hidden = true;
  boutonAssistant.setAttribute("aria-expanded", "false");
  boutonAssistant.setAttribute("aria-label", "Ouvrir l'assistant");
  boutonAssistant.focus(); // on rend le focus au bouton rond
}

// Clic sur le bouton rond : ouvre ou ferme
boutonAssistant.addEventListener("click", function () {
  if (panneauAssistant.hidden) {
    ouvrirAssistant();
  } else {
    fermerAssistant();
  }
});

// Clic sur la croix : ferme
boutonFermerAssistant.addEventListener("click", fermerAssistant);

// Touche Échap : ferme (seulement si le panneau est ouvert)
document.addEventListener("keydown", function (evenement) {
  if (evenement.key === "Escape" && !panneauAssistant.hidden) {
    fermerAssistant();
  }
});


// ==========================================
// AFFICHER LES MESSAGES
// ==========================================

// Ajoute une bulle de message. type : "utilisateur", "assistant" ou "erreur"
function ajouterMessage(texte, type) {
  const message = document.createElement("p");
  message.className = "message message-" + type;
  // SÉCURITÉ : textContent affiche le texte tel quel. Si quelqu'un tape du code
  // HTML (<script>…), il s'affiche comme du texte et n'est JAMAIS exécuté.
  // (innerHTML, lui, l'exécuterait : c'est la faille appelée « XSS ».)
  message.textContent = texte;
  zoneMessages.append(message);
  // On fait défiler jusqu'en bas pour voir le dernier message
  zoneMessages.scrollTop = zoneMessages.scrollHeight;
}

// Affiche les trois petits points « l'assistant écrit… » et renvoie l'élément
function afficherAttente() {
  const attente = document.createElement("p");
  attente.className = "message message-assistant message-attente";

  // Texte invisible à l'écran, mais lu par les lecteurs d'écran
  const texteCache = document.createElement("span");
  texteCache.className = "visuellement-cache";
  texteCache.textContent = "L'assistant écrit…";
  attente.append(texteCache);

  // Les trois points (décoratifs)
  for (let i = 0; i < 3; i++) {
    const point = document.createElement("span");
    point.setAttribute("aria-hidden", "true");
    attente.append(point);
  }

  zoneMessages.append(attente);
  zoneMessages.scrollTop = zoneMessages.scrollHeight;
  return attente;
}

// Bloque ou débloque la saisie pendant que l'assistant réfléchit
function activerSaisie(actif) {
  champQuestion.disabled = !actif;
  boutonEnvoyer.disabled = !actif;
}


// ==========================================
// ENVOYER UNE QUESTION AU SERVEUR
// ==========================================

// Demande une réponse à /api/chat. Renvoie toujours { texte, type }, même en cas de problème.
async function demanderReponse(question) {
  try {
    const reponse = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      // On envoie la question ET les 6 derniers messages de la conversation
      body: JSON.stringify({ question: question, historique: historique.slice(-6) })
    });
    const donnees = await reponse.json();

    if (reponse.ok) {
      return { texte: donnees.reponse, type: "assistant" };
    }
    // Le serveur a refusé (erreur 400…) : on affiche sa raison
    return { texte: donnees.erreur || "Désolé, une erreur est survenue.", type: "erreur" };

  } catch {
    // Serveur injoignable, Internet coupé, ou réponse qui n'est pas du JSON
    return {
      texte: "Désolé, je n'arrive pas à joindre le serveur pour le moment. Réessayez dans un instant.",
      type: "erreur"
    };
  }
}

// Quand on envoie le formulaire (bouton ➤ ou touche Entrée)
formulaireAssistant.addEventListener("submit", async function (evenement) {
  evenement.preventDefault();   // empêche le rechargement de la page

  const question = champQuestion.value.trim();
  if (question === "") {
    return;                     // rien à envoyer
  }

  // 1. On affiche la question et on vide le champ
  ajouterMessage(question, "utilisateur");
  champQuestion.value = "";

  // 2. On bloque la saisie et on montre les petits points
  activerSaisie(false);
  const attente = afficherAttente();

  // 3. On attend la réponse du serveur
  const resultat = await demanderReponse(question);

  // 4. On remplace les petits points par la réponse
  attente.remove();
  ajouterMessage(resultat.texte, resultat.type);

  // 5. Si tout s'est bien passé, on garde l'échange en mémoire
  if (resultat.type === "assistant") {
    historique.push({ role: "user", contenu: question });
    historique.push({ role: "assistant", contenu: resultat.texte });
  }
  activerSaisie(true);
  champQuestion.focus();
});
