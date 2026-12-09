// ==========================================
// LIMITES : les protections contre les abus
// Utilisées par api/chat.js AVANT de traiter la question.
// ==========================================

// Réglages, regroupés ici pour les retrouver facilement
export const QUESTIONS_PAR_MINUTE = 10;
export const TAILLE_MAX_ENVOI = 20000;   // en octets (20 Ko) : largement assez pour une question + l'historique
const UNE_MINUTE = 60 * 1000;            // en millisecondes


// ------------------------------------------
// 1. D'OÙ VIENT LA DEMANDE ? (en-tête Origin)
// ------------------------------------------
// Le navigateur indique toujours le site qui envoie la requête (« Origin »).
// On accepte seulement les demandes qui viennent du MÊME site que l'API.
// Avantage : ça marche tout seul sur la prévisualisation, le site final
// et même un futur nom de domaine, sans liste à tenir à jour.
// ⚠️ Un robot sans navigateur peut mentir sur cet en-tête : c'est une protection
// en plus du compteur, pas à sa place.
export function origineAutorisee(requete) {
  const origine = requete.headers.get("origin");
  const hote = requete.headers.get("host");
  if (!origine || !hote) {
    return false;
  }
  try {
    return new URL(origine).host === hote;
  } catch {
    return false;    // « origine » n'était même pas une adresse valide
  }
}


// ------------------------------------------
// 2. COMPTEUR DE QUESTIONS PAR VISITEUR (rate limiting)
// ------------------------------------------
// Pour chaque adresse IP, on retient : { debut: moment de la 1re question, nombre: combien depuis }
// Une « Map » est un carnet d'adresses : on range une valeur sous une clé (ici l'IP).
// ⚠️ Ce carnet vit dans la mémoire du serveur. Sur Vercel, il peut exister plusieurs
// copies du serveur (chacune avec son carnet), et il s'efface quand le serveur s'endort.
// C'est donc une protection DE BASE. Pour un vrai client : le pare-feu de Vercel
// ou une base de données partagée (Upstash).
const compteurs = new Map();

// Trouve l'adresse IP du visiteur. Vercel la fournit dans ces en-têtes.
export function adresseIP(requete) {
  return requete.headers.get("x-real-ip")
    || requete.headers.get("x-forwarded-for")?.split(",")[0].trim()
    || "inconnue";
}

// Renvoie 0 si la question est autorisée,
// sinon le nombre de secondes à attendre avant de pouvoir recommencer.
export function secondesAAttendre(ip, maintenant = Date.now()) {
  const compteur = compteurs.get(ip);

  // Première question, ou la minute précédente est terminée : on repart à zéro
  if (!compteur || maintenant - compteur.debut >= UNE_MINUTE) {
    compteurs.set(ip, { debut: maintenant, nombre: 1 });
    faireLeMenage(maintenant);
    return 0;
  }

  // Encore dans la même minute : on compte
  compteur.nombre++;
  if (compteur.nombre <= QUESTIONS_PAR_MINUTE) {
    return 0;
  }
  return Math.ceil((compteur.debut + UNE_MINUTE - maintenant) / 1000);
}

// Efface les compteurs périmés : le carnet ne grossit pas sans fin, et les adresses IP
// ne restent pas en mémoire plus longtemps que nécessaire (promis dans confidentialite.html)
function faireLeMenage(maintenant) {
  for (const [ip, compteur] of compteurs) {
    if (maintenant - compteur.debut >= UNE_MINUTE) {
      compteurs.delete(ip);
    }
  }
}
