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
  defilerEnBas();
  return message;   // on renvoie la bulle : le streaming la remplira petit à petit
}

// Fait défiler jusqu'en bas pour voir le dernier message
function defilerEnBas() {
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
  defilerEnBas();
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

const MESSAGE_INJOIGNABLE =
  "Désolé, je n'arrive pas à joindre le serveur pour le moment. Réessayez dans un instant.";

// Demande une réponse à /api/chat et l'affiche AU FUR ET À MESURE (streaming).
// Renvoie le texte complet si tout s'est bien passé, sinon null.
async function recevoirReponse(question, attente) {

  // 1. On envoie la question ET les 6 derniers messages de la conversation
  let reponse;
  try {
    reponse = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: question, historique: historique.slice(-6) })
    });
  } catch {
    // Serveur injoignable ou Internet coupé
    attente.remove();
    ajouterMessage(MESSAGE_INJOIGNABLE, "erreur");
    return null;
  }

  // 2. Le serveur a refusé (erreur 400, 503…) : il explique pourquoi en JSON
  if (!reponse.ok) {
    let texteErreur = MESSAGE_INJOIGNABLE;
    try {
      const donnees = await reponse.json();
      texteErreur = donnees.erreur || texteErreur;
    } catch {
      // Ce n'était pas du JSON (par exemple une page « 404 » en HTML) : on garde le message gentil
    }
    attente.remove();
    ajouterMessage(texteErreur, "erreur");
    return null;
  }

  // Une réponse « OK » qui n'est pas notre flux de texte (une page HTML par exemple) : on se méfie
  if (!reponse.headers.get("Content-Type")?.startsWith("text/plain")) {
    attente.remove();
    ajouterMessage(MESSAGE_INJOIGNABLE, "erreur");
    return null;
  }

  // 3. On lit le flux, morceau par morceau
  const lecteur = reponse.body.getReader();   // le « lecteur » qui reçoit les morceaux
  const decodeur = new TextDecoder();          // transforme les octets reçus en texte
  let texte = "";
  let bulle = null;

  try {
    while (true) {
      const { value, done } = await lecteur.read();   // attend le morceau suivant
      if (done) {
        texte += decodeur.decode();                   // vide les derniers octets en attente
        if (bulle !== null) {
          bulle.textContent = texte;
        }
        break;                                        // le serveur a tout envoyé
      }
      texte += decodeur.decode(value, { stream: true });

      // Au premier morceau, la bulle remplace les petits points
      if (bulle === null) {
        attente.remove();
        bulle = ajouterMessage("", "assistant");
      }
      bulle.textContent = texte;   // toujours textContent : protégé contre le XSS
      defilerEnBas();
    }
  } catch {
    // Coupure au milieu de la réponse
    if (bulle === null) {
      attente.remove();
      ajouterMessage(MESSAGE_INJOIGNABLE, "erreur");
    } else {
      bulle.textContent = texte.trimEnd() + " (réponse interrompue)";
    }
    return null;
  }

  // Le flux est terminé sans aucun texte : c'est anormal
  if (bulle === null) {
    attente.remove();
    ajouterMessage(MESSAGE_INJOIGNABLE, "erreur");
    return null;
  }
  return texte;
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

  // 2. On bloque la saisie et on montre les petits points.
  // aria-busy = « je suis occupé » : les lecteurs d'écran attendent la fin
  // au lieu d'annoncer chaque mot (sinon ils bégaieraient pendant le streaming)
  activerSaisie(false);
  zoneMessages.setAttribute("aria-busy", "true");
  const attente = afficherAttente();

  // 3. On reçoit la réponse, qui s'affiche au fur et à mesure
  const reponseComplete = await recevoirReponse(question, attente);

  // 4. Terminé : les lecteurs d'écran peuvent lire la réponse en entier
  zoneMessages.setAttribute("aria-busy", "false");

  // 5. Si tout s'est bien passé, on garde l'échange en mémoire
  if (reponseComplete !== null) {
    historique.push({ role: "user", contenu: question });
    historique.push({ role: "assistant", contenu: reponseComplete });
  }
  activerSaisie(true);
  champQuestion.focus();
});
