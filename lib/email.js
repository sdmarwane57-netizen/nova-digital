// ==========================================
// MODE EMAIL : l'envoi réel des messages du formulaire (service Resend)
// Ce code ne s'exécute QUE si les variables d'environnement suivantes existent :
//   RESEND_API_KEY       la clé du service d'email (à mettre dans Vercel, JAMAIS dans le code)
//   CONTACT_DESTINATAIRE la boîte mail qui reçoit les messages (celle de l'agence)
//   CONTACT_EXPEDITEUR   (facultatif) l'adresse d'envoi, par défaut celle de test de Resend
// Sur ce site de démo, elles n'existent pas : ce fichier reste « endormi ».
// ==========================================

import { Resend } from "resend";

// Le mode email est-il activé ?
export function envoiActive() {
  return Boolean(process.env.RESEND_API_KEY && process.env.CONTACT_DESTINATAIRE);
}

// Envoie le message du formulaire à la boîte mail de l'agence.
// contact : { nom, email, sujet, message } (déjà vérifiés par api/contact.js)
export async function envoyerEmail(contact) {
  const resend = new Resend(process.env.RESEND_API_KEY);

  const { error } = await resend.emails.send({
    from: process.env.CONTACT_EXPEDITEUR || "Site Nova Digital <onboarding@resend.dev>",
    to: process.env.CONTACT_DESTINATAIRE,
    // « Répondre à » : le bouton Répondre de la messagerie écrira directement au visiteur
    replyTo: contact.email,
    subject: "Nouveau message de " + contact.nom + (contact.sujet ? " : " + contact.sujet : ""),
    // SÉCURITÉ : du texte simple, jamais du HTML. Si un visiteur écrit du code,
    // il s'affichera comme du texte dans la messagerie (même principe que textContent).
    text: [
      "Nouveau message reçu depuis le formulaire de contact du site.",
      "",
      "Nom : " + contact.nom,
      "Email : " + contact.email,
      "Sujet : " + (contact.sujet || "(non précisé)"),
      "",
      "Message :",
      contact.message
    ].join("\n")
  });

  // Le kit de Resend ne « plante » pas en cas de problème : il renvoie une erreur à vérifier
  if (error) {
    throw new Error("Resend : " + error.name + " (" + error.message + ")");
  }
}
