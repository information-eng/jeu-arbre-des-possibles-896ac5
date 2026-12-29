// Ce que le jeu partage avec l'application qui l'embarque : Educ'Orizon (dépôt arbre-de-vie) ou Duorizon. À tenir à jour si elle change.

// L'écran où se fait la mission de chaque porte
const EDUC_ORIZON = {
  racines:{ href:'/me-connaitre', nom:'Mieux me connaître' },
  tronc:{ href:'/me-connaitre', nom:'Mieux me connaître' },
  'branches-basses':{ href:'/metiers', nom:'Les métiers' },
  'branches-hautes':{ href:'/apres-le-bac', nom:'Après le bac' },
  canopee:{ href:'/mes-metiers', nom:'Mes pistes' },
  sommet:{ href:'/mon-calendrier', nom:'Mon plan' }
};
// Proposition du 28/12/2026, à valider par Pierre. La page qui embarque le jeu intercepte ces liens et pose window.JEU_APP = 'duorizon'.
const DUORIZON = {
  racines:{ href:'/duorizon/quiz', nom:'Le quiz', invitation:'Ton portrait prend forme. Envie de voir plus loin ? Le test ApySkills est fait pour ça.' },
  tronc:{ href:'/duorizon/competences', nom:'Mes compétences', invitation:'Tu connais mieux tes forces. Le test ApySkills peut t’aider à les nommer.' },
  'branches-basses':{ href:'/duorizon/metiers', nom:'Métiers', invitation:'Tu as trouvé des pistes. Envol t’aide à les creuser, à ton rythme.' },
  'branches-hautes':{ href:'/duorizon/etudes', nom:'Études', invitation:'Plusieurs chemins mènent au même métier. Envol t’aide à les comparer, à ton rythme.' },
  canopee:{ href:'/duorizon/favoris', nom:'Mes favoris', invitation:'Tu hésites ? Avec Envol, parles-en avec une consultante dont c’est le métier.' },
  sommet:{ href:'/duorizon/annee', nom:'Ton année' }
};
export const ECRANS = globalThis.JEU_APP === 'duorizon' ? DUORIZON : EDUC_ORIZON;
// Duorizon confie les missions des portes au jeu ; Educ'Orizon les garde dans ses écrans.
export const MISSIONS_JOUEES = globalThis.JEU_APP === 'duorizon';
export const ACCUEIL = '/';

// packages/core/src/domain/educ-experiences.ts
export const QUALITES = {
  equipe:'Esprit d’équipe', perseverance:'Persévérance', autonomie:'Autonomie', responsabilites:'Sens des responsabilités', rigueur:'Rigueur', organisation:'Organisation',
  ecoute:'Écoute', creativite:'Créativité', curiosite:'Curiosité', adaptation:'Capacité d’adaptation', initiative:'Prise d’initiative', entrainer:'Entraîner les autres',
  stress:'Garder son calme sous pression', contact:'Aisance avec les gens', assiduite:'Assiduité, ponctualité', engagement:'Sens de l’engagement'
};
