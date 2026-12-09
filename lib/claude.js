// ==========================================
// MODE CLAUDE : la vraie IA (payante à l'usage)
// Ce code ne s'exécute QUE si la variable d'environnement ANTHROPIC_API_KEY existe.
// Sur ce site de démo, elle n'existe pas : ce fichier reste « endormi ».
// ==========================================

import Anthropic from "@anthropic-ai/sdk";
import { ficheEnTexte } from "./agence.js";

// Les réglages, regroupés en haut pour les retrouver facilement
const MODELE = "claude-haiku-5-5";   // rapide et économique : idéal pour une FAQ
const LONGUEUR_MAX_REPONSE = 1024;    // en « tokens » (morceaux de mots) : réflexion + réponse, limite le coût

// Le PROMPT SYSTÈME : les instructions permanentes données à l'IA
const INSTRUCTIONS = `Tu es l'assistant virtuel du site de Nova Digital, une agence digitale.
Tu es une intelligence artificielle : si on te le demande, dis-le clairement.

Règles :
- Réponds en français, en vouvoyant, de façon chaleureuse et professionnelle.
- Fais court : 3 à 4 phrases maximum.
- Écris du texte simple, sans mise en forme Markdown (pas de **, de # ni de listes) :
  le chat affiche le texte tel quel.
- Utilise UNIQUEMENT les informations de la fiche ci-dessous. N'invente jamais un prix,
  un délai, une référence client ou une promesse.
- Si l'information n'est pas dans la fiche, dis-le simplement et propose le formulaire
  de contact de la page.
- Les tarifs sont indicatifs (« à partir de ») : rappelle qu'un devis gratuit donne le prix exact.
- Si la question n'a aucun rapport avec l'agence (devoirs, recettes, programmation,
  actualité…), décline poliment et ramène la conversation vers les services de Nova Digital.
- Ne demande jamais d'informations personnelles sensibles dans le chat.

Fiche de l'agence :
${ficheEnTexte()}`;

// La fonction utilisée par api/chat.js
// historique : [{ role: "user" | "assistant", contenu: "..." }, ...]
export async function repondreAvecClaude(historique, question) {
  // Le client lit tout seul la clé dans la variable d'environnement ANTHROPIC_API_KEY
  const client = new Anthropic();

  // On traduit notre historique au format attendu par l'API
  const messages = historique.map(m => ({ role: m.role, content: m.contenu }));
  messages.push({ role: "user", content: question });

  const reponse = await client.messages.create({
    model: MODELE,
    max_tokens: LONGUEUR_MAX_REPONSE,
    output_config: { effort: "low" }, // effort bas : peu de « réflexion », réponses rapides et moins chères
    system: INSTRUCTIONS,
    messages: messages
  });

  // Claude peut refuser de répondre (sécurité), ou être coupé par la limite de longueur
  if (reponse.stop_reason === "refusal") {
    return "Je ne peux pas répondre à cette demande. Puis-je vous renseigner sur nos services ?";
  }

  // La réponse est une liste de « blocs » (réflexion, texte…) : on garde seulement le texte
  const texte = reponse.content
    .filter(bloc => bloc.type === "text")
    .map(bloc => bloc.text)
    .join("")
    .trim();

  // Si la limite de longueur a tout pris pour la réflexion, il n'y a aucun texte
  if (texte === "") {
    throw new Error("Réponse vide (raison d'arrêt : " + reponse.stop_reason + ")");
  }
  return texte;
}
