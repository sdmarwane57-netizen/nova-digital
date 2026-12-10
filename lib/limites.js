// ==========================================
// LIMITES : les protections contre les abus
// Utilisées par api/chat.js AVANT de traiter la question.
// ==========================================

// Réglages, regroupés ici pour les retrouver facilement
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
// 2. COMPTEURS PAR VISITEUR (rate limiting)
// ------------------------------------------
// Pour chaque adresse IP, un compteur retient : { debut: moment de la 1re demande, nombre: combien depuis }
// Une « Map » est un carnet d'adresses : on range une valeur sous une clé (ici l'IP).
// ⚠️ Ce carnet vit dans la mémoire du serveur. Sur Vercel, il peut exister plusieurs
// copies du serveur (chacune avec son carnet), et il s'efface quand le serveur s'endort.
// C'est donc une protection DE BASE. Pour un vrai client : le pare-feu de Vercel
// ou une base de données partagée (Upstash).

// Trouve l'adresse IP du visiteur. Vercel la fournit dans ces en-têtes.
export function adresseIP(requete) {
  return requete.headers.get("x-real-ip")
    || requete.headers.get("x-forwarded-for")?.split(",")[0].trim()
    || "inconnue";
}

// Fabrique un compteur : « maximum » demandes autorisées par période de « duree » millisecondes.
// Elle renvoie une FONCTION, qui elle-même renvoie 0 si la demande est autorisée,
// sinon le nombre de secondes à attendre.
// (Une fonction qui fabrique des fonctions : chaque compteur a son propre carnet.)
function creerCompteur(maximum, duree) {
  const compteurs = new Map();

  return function secondesAAttendre(ip, maintenant = Date.now()) {
    const compteur = compteurs.get(ip);

    // Première demande, ou la période précédente est terminée : on repart à zéro
    if (!compteur || maintenant - compteur.debut >= duree) {
      compteurs.set(ip, { debut: maintenant, nombre: 1 });
      // Ménage : on efface les compteurs périmés. Le carnet ne grossit pas sans fin, et
      // les adresses IP ne restent pas en mémoire plus longtemps que nécessaire
      // (promis dans confidentialite.html)
      for (const [autreIP, autre] of compteurs) {
        if (maintenant - autre.debut >= duree) {
          compteurs.delete(autreIP);
        }
      }
      return 0;
    }

    // Encore dans la même période : on compte
    compteur.nombre++;
    if (compteur.nombre <= maximum) {
      return 0;
    }
    return Math.ceil((compteur.debut + duree - maintenant) / 1000);
  };
}

// Les deux compteurs du site, chacun avec ses propres règles
export const QUESTIONS_PAR_MINUTE = 10;
export const MESSAGES_PAR_10_MINUTES = 3;
export const attenteAssistant = creerCompteur(QUESTIONS_PAR_MINUTE, UNE_MINUTE);
export const attenteContact = creerCompteur(MESSAGES_PAR_10_MINUTES, 10 * UNE_MINUTE);
