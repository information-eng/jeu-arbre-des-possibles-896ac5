// Règles de déplacement et textes propres au jeu en solo (sans 3D ni page web, donc testables seuls)
export const CASES = 48, PAR_ETAGE = 8;
export const etageDe = pos => Math.floor(pos / PAR_ETAGE);
export const estPorte = pos => pos % PAR_ETAGE === PAR_ETAGE - 1;

// Jusqu'où le pion peut aller : jamais au-delà d'une porte fermée, jamais à l'étage du dessous.
export function borner(pos, cible, portes){
  const etage = etageDe(pos);
  let haut = etage; while (haut < CASES / PAR_ETAGE - 1 && portes.has(haut)) haut++;
  return Math.max(etage * PAR_ETAGE, Math.min(haut * PAR_ETAGE + PAR_ETAGE - 1, cible));
}

// Seul, il n'y a ni groupe ni fiche papier : la consigne renvoie à la note de l'écran.
export function consigne(carte, solo){
  if (!solo) return carte.consigne;
  const texte = carte.consigneSolo || carte.consigne.replace(/, puis complète une ligne de ta fiche( Arbre de Vie)?\./i, ', puis note-le ici.');
  // le bouton annonce déjà le mouvement du pion : il ne reste que la question
  const question = texte.replace(/^Recule d(?:'1 case|e \d cases) et /, '').replace(/, puis (?:avance|note|rejoue)[^.]*\.$/, '.');
  return question[0].toUpperCase() + question.slice(1);
}
