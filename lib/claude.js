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

// La fonction utilisée par api/chat.js : une fonction GÉNÉRATRICE (voir lib/simulation.js)
// qui donne le texte de Claude morceau par morceau, dès qu'il est écrit.
// historique : [{ role: "user" | "assistant", contenu: "..." }, ...]
export async function* repondreAvecClaude(historique, question) {
  // Le client lit tout seul la clé dans la variable d'environnement ANTHROPIC_API_KEY
  const client = new Anthropic();

  // On traduit notre historique au format attendu par l'API
  const messages = historique.map(m => ({ role: m.role, content: m.contenu }));
  messages.push({ role: "user", content: question });

  // .stream() au lieu de .create() : Claude envoie sa réponse au fur et à mesure
  const flux = client.messages.stream({
    model: MODELE,
    max_tokens: LONGUEUR_MAX_REPONSE,
    output_config: { effort: "low" }, // effort bas : peu de « réflexion », réponses rapides et moins chères
    system: INSTRUCTIONS,
    messages: messages
  });

  // Le flux contient des « événements » de plusieurs sortes (début, réflexion, texte, fin…).
  // On ne transmet que les morceaux de TEXTE.
  let texteRecu = false;
  for await (const evenement of flux) {
    if (evenement.type === "content_block_delta" && evenement.delta.type === "text_delta") {
      texteRecu = true;
      yield evenement.delta.text;
    }
  }

  // Une fois le flux terminé, on regarde pourquoi Claude s'est arrêté
  const message = await flux.finalMessage();

  // Claude peut refuser de répondre (sécurité) : on renvoie un message poli
  if (message.stop_reason === "refusal") {
    if (!texteRecu) {
      yield "Je ne peux pas répondre à cette demande. Puis-je vous renseigner sur nos services ?";
    }
    return;
  }

  // Si la limite de longueur a tout pris pour la réflexion, il n'y a aucun texte
  if (!texteRecu) {
    throw new Error("Réponse vide (raison d'arrêt : " + message.stop_reason + ")");
  }
}
