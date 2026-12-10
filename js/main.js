// ==========================================
// NOVA DIGITAL : interactions du site
// ==========================================

// Message de vérification dans la console
console.log("Nova Digital : JavaScript chargé ✅");


// ==========================================
// MENU BURGER (mobile)
// ==========================================

// 1. On récupère les éléments de la page
const burger = document.querySelector(".burger");
const menu = document.querySelector(".menu");
const liensMenu = document.querySelectorAll(".menu a");

// 2. Fonction qui OUVRE le menu
function ouvrirMenu() {
  menu.classList.add("menu-ouvert");
  burger.classList.add("actif");
  burger.setAttribute("aria-expanded", "true");
  burger.setAttribute("aria-label", "Fermer le menu");
}

// 3. Fonction qui FERME le menu
function fermerMenu() {
  menu.classList.remove("menu-ouvert");
  burger.classList.remove("actif");
  burger.setAttribute("aria-expanded", "false");
  burger.setAttribute("aria-label", "Ouvrir le menu");
}

// 4. Clic sur le burger : ouvre ou ferme selon l'état actuel
burger.addEventListener("click", function () {
  if (menu.classList.contains("menu-ouvert")) {
    fermerMenu();
  } else {
    ouvrirMenu();
  }
});

// 5. Clic sur un lien du menu : on ferme le menu
liensMenu.forEach(function (lien) {
  lien.addEventListener("click", fermerMenu);
});

// 6. Touche Échap : on ferme le menu et on remet le focus sur le burger
document.addEventListener("keydown", function (evenement) {
  if (evenement.key === "Escape" && menu.classList.contains("menu-ouvert")) {
    fermerMenu();
    burger.focus();   // la personne au clavier retrouve sa position
  }
});

// 7. Clic en dehors de l'en-tête : on ferme le menu
document.addEventListener("click", function (evenement) {
  // closest() cherche si l'élément cliqué est à l'intérieur de l'en-tête
  const clicDansEnTete = evenement.target.closest(".header");

  if (menu.classList.contains("menu-ouvert") && !clicDansEnTete) {
    fermerMenu();
  }
});


// ==========================================
// FORMULAIRE DE CONTACT : vérification puis envoi au serveur
// ==========================================

const formulaire = document.querySelector(".formulaire");
const messageSucces = document.querySelector(".formulaire-succes");
const messageEchec = document.querySelector(".formulaire-echec");
const boutonFormulaire = formulaire.querySelector('button[type="submit"]');

// Affiche un message d'erreur sous un champ
function afficherErreur(champ, message) {
  const zoneErreur = champ.parentElement.querySelector(".champ-erreur");
  zoneErreur.textContent = message;
  champ.classList.add("champ-invalide");
  champ.setAttribute("aria-invalid", "true");
}

// Efface le message d'erreur d'un champ
function effacerErreur(champ) {
  const zoneErreur = champ.parentElement.querySelector(".champ-erreur");
  zoneErreur.textContent = "";
  champ.classList.remove("champ-invalide");
  champ.removeAttribute("aria-invalid");
}

// Vérifie qu'un email ressemble à un email, avec une « expression régulière » :
//   ^          début du texte
//   [^\s@]+    un ou plusieurs caractères qui ne sont ni un espace ni un @
//   @          puis un @
//   [^\s@]+    puis encore des caractères (le nom de domaine, ex. : gmail)
//   \.         puis un point
//   [^\s@]+    puis l'extension (ex. : com, fr)
//   $          fin du texte
function emailValide(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// Quand on clique sur "Envoyer"
formulaire.addEventListener("submit", async function (evenement) {
  evenement.preventDefault();   // empêche le rechargement de la page

  const nom = document.querySelector("#nom");
  const email = document.querySelector("#email");
  const message = document.querySelector("#message");
  let formulaireValide = true;

  // Vérification du nom
  if (nom.value.trim() === "") {
    afficherErreur(nom, "Merci d'indiquer votre nom.");
    formulaireValide = false;
  } else {
    effacerErreur(nom);
  }

  // Vérification de l'email
  if (!emailValide(email.value.trim())) {
    afficherErreur(email, "Merci d'indiquer un email valide.");
    formulaireValide = false;
  } else {
    effacerErreur(email);
  }

  // Vérification du message
  if (message.value.trim().length < 10) {
    afficherErreur(message, "Votre message doit contenir au moins 10 caractères.");
    formulaireValide = false;
  } else {
    effacerErreur(message);
  }

  // On cache les anciens messages de résultat
  messageSucces.hidden = true;
  messageEchec.hidden = true;

  // S'il y a une erreur, on s'arrête là : rien n'est envoyé
  if (!formulaireValide) {
    return;
  }

  // Tout est bon : on envoie au serveur (/api/contact)
  boutonFormulaire.disabled = true;               // évite les doubles clics
  boutonFormulaire.textContent = "Envoi…";

  try {
    const reponse = await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nom: nom.value,
        email: email.value,
        sujet: document.querySelector("#sujet").value,
        message: message.value,
        site_web: document.querySelector("#site-web").value   // le pot de miel 🍯
      })
    });
    const donnees = await reponse.json();

    if (reponse.ok) {
      messageSucces.textContent = donnees.message;   // le texte vient du serveur
      messageSucces.hidden = false;
      formulaire.reset();                            // on ne vide les champs QU'EN cas de succès
    } else {
      messageEchec.textContent = donnees.erreur || "Désolé, une erreur est survenue.";
      messageEchec.hidden = false;                   // les champs restent remplis
    }
  } catch {
    // Serveur injoignable, Internet coupé, ou réponse qui n'est pas du JSON
    messageEchec.textContent = "Désolé, le message n'a pas pu être envoyé. " +
      "Vérifiez votre connexion et réessayez, ou écrivez-nous directement par email.";
    messageEchec.hidden = false;
  }

  boutonFormulaire.disabled = false;
  boutonFormulaire.textContent = "Envoyer le message";
});


// ==========================================
// ANIMATIONS AU DÉFILEMENT
// ==========================================

// Les éléments à faire apparaître
const elementsAnimes = document.querySelectorAll(
  ".section-surtitre, section h2, .section-intro, .services-grille, " +
  ".a-propos-description, .a-propos-liste, .chiffres, .projets-grille, " +
  ".temoignages-grille, .contact-infos, .formulaire"
);

// Une "vigie" qui surveille quand un élément entre à l'écran
const observateur = new IntersectionObserver(function (entrees) {
  entrees.forEach(function (entree) {
    if (entree.isIntersecting) {
      entree.target.classList.add("visible");
      observateur.unobserve(entree.target);   // on n'anime qu'une seule fois
    }
  });
}, { threshold: 0.15 });   // déclenche quand 15 % de l'élément est visible

// On prépare chaque élément, puis on le confie à la vigie
elementsAnimes.forEach(function (element) {
  element.classList.add("apparition");
  observateur.observe(element);
});
