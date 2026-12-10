# Nova Digital

Site vitrine d'une agence digitale **fictive**, basée à Freyming.
Projet d'apprentissage réalisé pas à pas en HTML, CSS et JavaScript, sans framework,
avec un assistant virtuel et un formulaire de contact reliés à un petit serveur.

🌐 **Site en ligne : [nova-digital-zeta.vercel.app](https://nova-digital-zeta.vercel.app)**

## Aperçu

Un site d'une seule page au design sombre « tech », avec des accents violet et cyan :

- **Accueil** plein écran avec titre en dégradé et deux boutons d'action
- **Services** : 6 cartes en grille
- **À propos** : présentation de l'agence et chiffres clés
- **Réalisations** : 3 projets avec visuels en dégradé
- **Témoignages** : 3 avis clients
- **Contact** : coordonnées et formulaire
- **Pied de page** avec liens rapides
- **Assistant virtuel** : une bulle de discussion en bas à droite

> Les projets, clients, avis et coordonnées sont inventés pour la démonstration.

## Fonctionnalités

- Responsive : ordinateur, tablette et mobile (dès 320 px de large)
- Menu « burger » sur mobile, qui se ferme au clic sur un lien ou avec la touche Échap
- En-tête collé en haut de l'écran pendant le défilement
- Formulaire de contact vérifié dans le navigateur **et** par le serveur (`/api/contact`),
  avec un piège anti-robots (« pot de miel »). Sur la démo, aucun email n'est envoyé.
- Assistant virtuel (`/api/chat`) : réponses affichées mot à mot (streaming),
  mémoire des derniers messages, protégé contre le XSS. Sur la démo, les réponses
  sont préparées à l'avance (mode simulation, gratuit).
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
│   ├── main.js       → interactions (menu, formulaire, animations)
│   └── assistant.js  → la bulle de l'assistant (côté navigateur)
├── api/              → le SERVEUR : chaque fichier devient une adresse
│   ├── chat.js       → /api/chat : répond aux questions de l'assistant
│   └── contact.js    → /api/contact : reçoit le formulaire de contact
├── lib/              → outils internes du serveur (pas des adresses)
│   ├── agence.js     → la fiche de l'agence (services, tarifs, délais…)
│   ├── simulation.js → réponses préparées (mode gratuit)
│   ├── claude.js     → réponses de l'IA Claude (si une clé existe)
│   ├── email.js      → envoi des emails avec Resend (si une clé existe)
│   └── limites.js    → protections : origine, taille, nombre de demandes
├── vercel.json       → réglages Vercel : serveur à Paris, en-têtes de sécurité
├── package.json      → la liste des outils (npm) du projet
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
- **Fonctions serveur Vercel** (Node.js), exécutées à Paris
- Kits officiels **Anthropic** (IA Claude Haiku 5.5) et **Resend** (emails), inactifs sans clé

## Les « interrupteurs » (variables d'environnement)

Sans aucune clé, le site fonctionne entièrement en mode démo, gratuitement.
Pour un vrai client, on ajoute ces variables dans Vercel
(projet → Settings → Environment Variables), **jamais dans le code** :

| Variable | Effet |
|---|---|
| `ANTHROPIC_API_KEY` | l'assistant répond avec la vraie IA Claude au lieu des réponses préparées |
| `RESEND_API_KEY` + `CONTACT_DESTINATAIRE` | le formulaire envoie vraiment les messages par email |
| `CONTACT_EXPEDITEUR` | (facultatif) l'adresse d'envoi des emails |

⚠️ En activant l'IA ou les emails, il faut aussi mettre à jour le texte d'accueil de
l'assistant (obligation de l'AI Act) et la politique de confidentialité (modèles prévus).

## Sécurité

- Les messages sont toujours affichés avec `textContent` (protection contre le XSS)
- Politique de sécurité du contenu (CSP) et autres en-têtes de sécurité (`vercel.json`)
- Le serveur n'accepte que les demandes venant du site, refuse les envois trop gros
  et limite le nombre de demandes : 10 questions par minute, 3 messages par 10 minutes
- Aucune clé ni aucun secret dans le code

## Crédits

- Icônes : [Lucide](https://lucide.dev), licence ISC,
  © Lucide Icons and Contributors
- Polices : Inter et Space Grotesk, licence SIL Open Font License (OFL)
- Kits : [@anthropic-ai/sdk](https://github.com/anthropics/anthropic-sdk-typescript) (Apache 2.0),
  [resend](https://github.com/resend/resend-node) (MIT)

## Lancer le site

**Seulement les pages** (sans l'assistant ni l'envoi du formulaire) : depuis le Terminal,
dans le dossier du projet :

```bash
open -a "Google Chrome" index.html
```

**Le site complet, avec le serveur** : installer les outils une fois, puis lancer
l'outil Vercel (il demande de se connecter à son compte Vercel la première fois) :

```bash
npm install
npm run dev
```

Le site est alors disponible sur `http://localhost:3000`.
