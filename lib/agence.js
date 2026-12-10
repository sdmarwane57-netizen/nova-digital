// ==========================================
// FICHE DE L'AGENCE : tout ce que l'assistant a le droit de dire
// Écrite UNE fois, utilisée par les deux modes (simulation et Claude).
// Pour un vrai client : c'est ce fichier qu'on remplit avec SES informations.
// ⚠️ Nova Digital est fictive : ces informations sont inventées pour la démo.
// ==========================================

export const AGENCE = {
  nom: "Nova Digital",
  ville: "Freyming-Merlebach (Moselle)",
  zone: "en Moselle, dans toute la Lorraine, et à distance partout en France",
  email: "contact@nova-digital.example",

  services: [
    "Création de sites web (sites vitrines et boutiques en ligne)",
    "Design UI/UX (maquettes et interfaces faciles à utiliser)",
    "Marketing digital (campagnes et réseaux sociaux)",
    "Référencement SEO (être bien placé sur Google)",
    "Applications mobiles (iPhone et Android)",
    "Maintenance et support (mises à jour, sécurité, sauvegardes)"
  ],

  tarifs: [
    { offre: "Site vitrine", prix: "à partir de 1 500 €" },
    { offre: "Boutique en ligne (e-commerce)", prix: "à partir de 4 000 €" },
    { offre: "Application mobile", prix: "à partir de 8 000 €" },
    { offre: "Maintenance", prix: "à partir de 59 € par mois" }
  ],

  delais: [
    { offre:
    "Site vitrine", duree: "3 à 4 semaines" },
    { offre: "Boutique en ligne", duree: "6 à 8 semaines" }
  ],

  methode: [
    "Un appel découverte gratuit pour comprendre le projet",
    "Un devis détaillé et gratuit",
    "Une maquette à valider",
    "Le développement",
    "La mise en ligne",
    "Le suivi après la mise en ligne"
  ]
};

// Transforme la fiche en texte lisible, pour les instructions de Claude
export function ficheEnTexte() {
  return [
    "Nom : " + AGENCE.nom,
    "Basée à : " + AGENCE.ville,
    "Intervient : " + AGENCE.zone,
    "Contact : le formulaire de contact en bas de la page, ou " + AGENCE.email,
    "",
    "Services :",
    ...AGENCE.services.map(s => "- " + s),
    "",
    "Tarifs indicatifs (le prix exact est donné par un devis gratuit) :",
    ...AGENCE.tarifs.map(t => "- " + t.offre + " : " + t.prix),
    "",
    "Délais habituels :",
    ...AGENCE.delais.map(d => "- " + d.offre + " : " + d.duree),
    "",
    "Méthode de travail, étape par étape :",
    ...AGENCE.methode.map((etape, i) => (i + 1) + ". " + etape)
  ].join("\n");
}
