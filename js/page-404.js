// ==========================================
// PAGE 404 : le bouton « Page précédente »
// Dans le HTML, ce bouton est un simple lien vers l'accueil.
// Ici, on l'« améliore » : s'il existe une page précédente SUR NOTRE SITE, on y retourne.
// ==========================================

const boutonPrecedent = document.querySelector("#bouton-precedent");

// Le visiteur arrive-t-il d'une page de notre site ?
// document.referrer = l'adresse de la page d'où vient le visiteur ("" si inconnue :
// adresse tapée à la main, favori, lien ouvert dans un nouvel onglet…)
function vientDeNotreSite() {
  if (document.referrer === "") {
    return false;
  }
  try {
    return new URL(document.referrer).origin === window.location.origin;
  } catch {
    return false;   // le referrer n'était pas une adresse valide
  }
}

boutonPrecedent.addEventListener("click", function (evenement) {
  // On ne revient en arrière que si la page précédente est sur notre site.
  // Sinon (arrivée depuis Google, un autre site…), revenir en arrière ferait
  // QUITTER le site : on laisse alors le lien faire son travail (aller à l'accueil).
  if (vientDeNotreSite() && window.history.length > 1) {
    evenement.preventDefault();   // on annule le lien vers l'accueil…
    window.history.back();        // …et on revient à la page précédente
  }
});
