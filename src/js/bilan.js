// Le bilan : ce que le jeune a répondu pendant la partie, mis en ordre. Aucune interprétation, aucun score d'orientation.
import { ETAGES } from '../data/etages.js';

// arbre : les étages déjà remplis par le compte Educ'Orizon ; sinon, les réponses données aux portes du jeu
export function construireBilan(p, arbre){
  const journal = p.journal || [], rep = p.reponses || {};
  const de = type => journal.filter(j => j.type === type);
  const metier = j => ({ qui:j.carte.identity, metier:j.carte.job.split('.')[0], univers:j.univers, note:j.note });
  return {
    etages: arbre || ETAGES.filter(e => rep[e.id]).map(e => ({ id:e.id, nom:e.nom, titre:e.titre, ...e.ligne(rep[e.id]) })),
    metiersOui: de('rencontre').filter(j => j.avis === 'oui').map(metier),
    metiersPeutEtre: de('rencontre').filter(j => j.avis === 'peut-etre').map(metier),
    notes: journal.filter(j => j.note).map(j => ({ sujet:sujet(j.carte), note:j.note, type:j.type })),
    retenir: de('quiz').filter(j => !j.good).map(j => ({ question:j.carte.body, reponse:j.carte.correction })),
    quiz: { bons:de('quiz').filter(j => j.good).length, total:de('quiz').length }
  };
}
// la question à laquelle le jeune a répondu, sans la partie « avance de 2 cases »
export function sujet(c){
  if (c.type === 'rencontre') return majuscule(c.question);
  if (c.type === 'piege') return c.quote;
  const q = c.consigne.replace(/, puis .*$/, ''); return /^Avance/.test(q) ? c.quote : q;
}
const majuscule = s => s ? s[0].toUpperCase() + s.slice(1) : '';
