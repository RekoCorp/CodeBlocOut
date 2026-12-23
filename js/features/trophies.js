/** Trophées débiles : ils ne rapportent rien. Affichés dans la Foire. */
import { toast } from '../ui/dom.js';
import { rain, shake } from '../ui/effects.js';
import { sfx } from '../core/sound.js';
import { store } from '../core/store.js';

/** identifiant : [titre, indice pour le trouver] */
export const TROPHIES = {
  caca: ['Première offrande', 'Touche un endroit vide de l’accueil.'],
  chasse: ['Citoyen modèle', 'Salis assez la page pour devoir la nettoyer.'],
  oeil: ['Doigt dans l’œil', 'Le cochon de l’accueil a deux yeux. Tu as un doigt.'],
  passant: ['Excès de vitesse', 'Attrape un cochon qui traverse.'],
  sieste: ['Berceuse', 'Ne fais rien du tout sur l’accueil. Longtemps.'],
  rien: ['Collectionneur de vide', 'Achète Rien, trois fois.'],
  rouge: ['On t’avait prévenu', 'Un certain bouton de la boutique.'],
  averse: ['Météorologue', 'Déclenche la Grosse Commission.'],
};

/** Donne un trophée. Sans effet s'il est déjà gagné. */
export function award(id) {
  const { gags } = store.data;
  if (gags[id]) return;
  gags[id] = 1;
  store.save();
  sfx.good();

  const all = Object.keys(TROPHIES);
  const owned = all.filter(key => gags[key]).length;
  toast(`Trophée débile : ${TROPHIES[id][0]} (${owned}/${all.length})`);
  if (owned === all.length) {
    setTimeout(() => {
      bigCommission();
      toast('Tous les trophées débiles. Ta famille est au courant ?');
    }, 900);
  }
}

/** La Grosse Commission : averse générale. */
export function bigCommission() {
  sfx.fart(1.6);
  rain(90);
  shake();
  setTimeout(() => sfx.fart(0.7), 500);
}
