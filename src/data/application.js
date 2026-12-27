// Ce que le jeu partage avec l'application Educ'Orizon (dépôt arbre-de-vie). À tenir à jour si l'application change.

// L'écran où se fait la mission de chaque porte
export const ECRANS = {
  racines:{ href:'/me-connaitre', nom:'Mieux me connaître' },
  tronc:{ href:'/me-connaitre', nom:'Mieux me connaître' },
  'branches-basses':{ href:'/metiers', nom:'Les métiers' },
  'branches-hautes':{ href:'/apres-le-bac', nom:'Après le bac' },
  canopee:{ href:'/mes-metiers', nom:'Mes pistes' },
  sommet:{ href:'/mon-calendrier', nom:'Mon plan' }
};
export const ACCUEIL = '/';

// packages/core/src/domain/educ-experiences.ts
export const QUALITES = {
  equipe:'Esprit d’équipe', perseverance:'Persévérance', autonomie:'Autonomie', responsabilites:'Sens des responsabilités', rigueur:'Rigueur', organisation:'Organisation',
  ecoute:'Écoute', creativite:'Créativité', curiosite:'Curiosité', adaptation:'Capacité d’adaptation', initiative:'Prise d’initiative', entrainer:'Entraîner les autres',
  stress:'Garder son calme sous pression', contact:'Aisance avec les gens', assiduite:'Assiduité, ponctualité', engagement:'Sens de l’engagement'
};
