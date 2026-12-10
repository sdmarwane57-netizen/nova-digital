// ==========================================
// API DU FORMULAIRE DE CONTACT : /api/contact
// Reçoit le message du formulaire, le vérifie, puis l'envoie par email
// (ou, sur le site de démo sans clé, fait seulement semblant).
// ==========================================

import { origineAutorisee, adresseIP, attenteContact, TAILLE_MAX_ENVOI } from "../lib/limites.js";
import { envoiActive, envoyerEmail } from "../lib/email.js";

// Les longueurs autorisées pour chaque champ
const LIMITES = { nom: 100, email: 254, sujet: 150, message: 5000 };
const MESSAGE_MIN = 10;

// Les textes affichés au visiteur en cas de succès
const SUCCES_DEMO = "✅ Merci ! Votre message a bien été vérifié par notre serveur. " +
  "Ceci est une démo : il n'a pas été envoyé.";
const SUCCES_ENVOI = "✅ Merci ! Votre message a bien été envoyé. Nous vous répondons sous 24 heures.";

function erreur(message, code) {
  return Response.json({ erreur: message }, { status: code });
}

// Même règle que dans le navigateur (js/main.js) : quelque chose@quelque chose.extension
function emailValide(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// Nettoie un champ : du texte, sans espaces autour.
// « uneLigne » : on remplace les retours à la ligne par des espaces (pour le nom et le sujet,
// qui vont dans l'objet de l'email, où un retour à la ligne n'a rien à faire)
function nettoyer(valeur, uneLigne) {
  if (typeof valeur !== "string") {
    return "";
  }
  const texte = valeur.trim();
  return uneLigne ? texte.replace(/[\r\n]+/g, " ") : texte;
}

export async function POST(requete) {

  // 1. LES PROTECTIONS DU CHAPITRE 6 (réutilisées)
  if (!origineAutorisee(requete)) {
    return erreur("Cette demande ne vient pas du site Nova Digital.", 403);
  }

  const attente = attenteContact(adresseIP(requete));
  if (attente > 0) {
    const reponse = erreur(
      "Vous avez envoyé plusieurs messages en peu de temps. Merci de patienter " +
      Math.ceil(attente / 60) + " minute(s) avant de recommencer.",
      429
    );
    reponse.headers.set("Retry-After", String(attente));
    return reponse;
  }

  if (Number(requete.headers.get("content-length")) > TAILLE_MAX_ENVOI) {
    return erreur("Le message envoyé est trop volumineux.", 413);
  }
  const texteRecu = await requete.text();
  if (texteRecu.length > TAILLE_MAX_ENVOI) {
    return erreur("Le message envoyé est trop volumineux.", 413);
  }

  let donnees;
  try {
    donnees = JSON.parse(texteRecu);
  } catch {
    return erreur("Le formulaire doit être envoyé au format JSON.", 400);
  }

  // 2. LE POT DE MIEL 🍯 : ce champ est invisible pour les humains.
  // S'il est rempli, c'est un robot : on fait semblant d'accepter, et on jette le message.
  // (On ne lui dit pas qu'il a été repéré, sinon il apprendrait à contourner le piège.)
  if (nettoyer(donnees?.site_web, true) !== "") {
    return Response.json({ message: SUCCES_DEMO });
  }

  // 3. ON REVÉRIFIE TOUT : le navigateur a déjà vérifié, mais on ne lui fait pas confiance
  const contact = {
    nom: nettoyer(donnees?.nom, true),
    email: nettoyer(donnees?.email, true),
    sujet: nettoyer(donnees?.sujet, true),
    message: nettoyer(donnees?.message, false)
  };

  if (contact.nom === "") {
    return erreur("Merci d'indiquer votre nom.", 400);
  }
  if (!emailValide(contact.email)) {
    return erreur("Merci d'indiquer un email valide.", 400);
  }
  if (contact.message.length < MESSAGE_MIN) {
    return erreur("Votre message doit contenir au moins " + MESSAGE_MIN + " caractères.", 400);
  }
  for (const champ of Object.keys(LIMITES)) {
    if (contact[champ].length > LIMITES[champ]) {
      return erreur("Le champ « " + champ + " » est trop long (" + LIMITES[champ] + " caractères maximum).", 400);
    }
  }

  // 4. ON CHOISIT LE MODE
  if (!envoiActive()) {
    // 🧩 Pas de clé : mode démo. Tout a été vérifié, mais rien n'est envoyé ni enregistré.
    return Response.json({ message: SUCCES_DEMO });
  }

  // 📬 Une clé existe : on envoie vraiment
  try {
    await envoyerEmail(contact);
    return Response.json({ message: SUCCES_ENVOI });
  } catch (probleme) {
    // Le détail va dans les journaux de Vercel, sans le contenu du message (vie privée)
    console.error("Erreur d'envoi d'email :", probleme?.message);
    return erreur(
      "Désolé, le message n'a pas pu être envoyé. Réessayez plus tard, ou écrivez-nous directement par email.",
      503
    );
  }
}
