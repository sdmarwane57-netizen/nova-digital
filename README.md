# Nova Digital

Site vitrine d'une agence digitale **fictive**, basée à Freyming.
Projet d'apprentissage réalisé pas à pas en HTML, CSS et JavaScript, sans framework.

## Aperçu

Un site d'une seule page au design sombre « tech », avec des accents violet et cyan :

- **Accueil** plein écran avec titre en dégradé et deux boutons d'action
- **Services** : 6 cartes en grille
- **À propos** : présentation de l'agence et chiffres clés
- **Réalisations** : 3 projets avec visuels en dégradé
- **Témoignages** : 3 avis clients
- **Contact** : coordonnées et formulaire
- **Pied de page** avec liens rapides

> Les projets, clients, avis et coordonnées sont inventés pour la démonstration.

## Fonctionnalités

- Responsive : ordinateur, tablette et mobile (dès 320 px de large)
- Menu « burger » sur mobile, qui se ferme au clic sur un lien ou avec la touche Échap
- En-tête collé en haut de l'écran pendant le défilement
- Vérification du formulaire en JavaScript, avec messages d'erreur et de confirmation
  (aucun message n'est réellement envoyé : il n'y a pas de serveur)
- Apparition en douceur des sections au défilement
- Accessibilité : balises sémantiques, labels reliés aux champs, attributs ARIA,
  repère visible au clavier, contrastes conformes, animations désactivées si
  l'utilisateur demande à réduire les mouvements

## Structure

```
nova-digital/
├── index.html        → contenu et structure de la page
├── mentions-legales.html  → mentions légales (modèle à compléter)
├── confidentialite.html   → politique de confidentialité (modèle à compléter)
├── css/
│   └── style.css     → apparence (variables, mise en page, responsive)
├── js/
│   └── main.js       → interactions (menu, formulaire, animations)
├── images/
│   ├── favicon.svg   → icône de l'onglet
│   └── apercu.jpg    → image affichée quand on partage le lien
├── fonts/            → polices Inter et Space Grotesk (format woff2)
└── README.md
```

## Technologies

- **HTML5** sémantique
- **CSS3** : variables, Flexbox, Grid, media queries, `clamp()`
- **JavaScript** sans bibliothèque : événements, `classList`, `IntersectionObserver`
- Polices **Space Grotesk** et **Inter** (licence libre OFL), hébergées dans le projet :
  aucune donnée de visiteur n'est envoyée à Google
- Icônes SVG intégrées directement dans le HTML

## Crédits

- Icônes : [Lucide](https://lucide.dev), licence ISC,
  © Lucide Icons and Contributors
- Polices : Inter et Space Grotesk, licence SIL Open Font License (OFL)

## Lancer le site

Aucune installation n'est nécessaire. Depuis le Terminal, dans le dossier du projet :

```bash
open -a "Google Chrome" index.html
```
