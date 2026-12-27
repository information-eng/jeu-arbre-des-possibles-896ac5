// Les six étages du jeu en solo : la question de chaque porte, la ligne laissée dans le bilan, la prestation proposée.
// Tous les textes à relire par Pierre sont ici. Les identifiants sont ceux de l'API d'Educ'Orizon.

export const UNIVERS = {
  numerique:'Le numérique', sante:'Le soin', vivant:'La nature et le vivant', sciences:'Les sciences', batir:'Construire, fabriquer',
  arts:'La création', transmettre:'Transmettre', gout:'Les métiers du goût', voyage:'Voyager, transporter', societe:'Servir la société'
};

const liste = labels => labels.map(label => ({ id:label, label }));

// groupe : { id, titre, options, min, max } pour un choix, ou { id, titre, texte:true, min } pour une phrase à écrire
export const ETAGES = [
  { id:'racines', nom:'Les Racines', titre:'Mieux me connaître', question:'Qu’est-ce que tu aimes ?', couleur:'#8081BD',
    groupes:[
      { id:'classe', titre:'Ta classe', min:1, max:1, options:liste(['4e', '3e', '2de', '1re', 'Terminale', 'Après le bac']) },
      { id:'aime', titre:'Ce que tu aimes, 3 choix au plus', min:1, max:3, options:liste(['Le français', 'Les langues', 'Les maths', 'Les sciences', 'L’histoire et la géo', 'Les arts et la musique', 'Le sport', 'Le numérique', 'Le travail manuel', 'Je cherche encore']) }
    ],
    ligne:r => ({ fort:r.aime, detail:'Classe : ' + r.classe[0] }),
    invitation:'Tu commences à te dessiner. Un test personnalisé peut préciser ton portrait.' },

  { id:'tronc', nom:'Le Tronc', titre:'Mes points forts', question:'Quelle expérience t’a fait grandir ?', couleur:'#F38F30',
    groupes:[
      { id:'experience', titre:'Ton expérience', min:1, max:1, options:liste(['Un stage', 'Un sport', 'Un engagement', 'Un loisir', 'Un coup de main à la maison', 'Un petit boulot']) },
      { id:'qualites', titre:'Ce qu’elle prouve, 2 choix au plus', min:1, max:2, options:liste(['Persévérance', 'Esprit d’équipe', 'Curiosité', 'Créativité', 'Organisation', 'Écoute', 'Autonomie', 'Aisance avec les gens']) },
      { id:'recit', titre:'Raconte en une phrase, si tu veux', texte:true, min:0 }
    ],
    ligne:r => ({ fort:r.qualites, detail:'Prouvé par : ' + r.experience[0].toLowerCase(), citation:r.recit }),
    invitation:'Tu as déjà des points forts. Un test personnalisé peut t’aider à les nommer.' },

  { id:'branches-basses', nom:'Branches basses', titre:'Les métiers', question:'Quels métiers t’attirent ?', couleur:'#5C9BC2',
    groupes:[
      { id:'univers', titre:'Tes univers, 3 choix au plus', min:1, max:3, options:Object.entries(UNIVERS).map(([id, label]) => ({ id, label })) }
    ],
    ligne:r => ({ fort:r.univers.map(id => UNIVERS[id]) }),
    invitation:'Envie d’aller plus loin, à ton rythme ? Un parcours en ligne t’aide à relier métiers et études.' },

  { id:'branches-hautes', nom:'Branches hautes', titre:'Les études', question:'Quelles études voudrais-tu regarder de plus près ?', couleur:'#5FA8D8',
    groupes:[
      { id:'etudes', titre:'Tes choix, 2 au plus', min:1, max:2, options:liste(['La voie générale', 'La voie technologique', 'La voie professionnelle', 'L’alternance', 'Des études courtes après le bac', 'Des études longues après le bac', 'Je ne sais pas encore']) }
    ],
    ligne:r => ({ fort:r.etudes }),
    invitation:'Plusieurs chemins mènent au même métier. Un parcours en ligne t’aide à les comparer.' },

  { id:'canopee', nom:'La Canopée', titre:'Ma première piste', question:'Quelle piste passe en premier ?', couleur:'#4DB08A',
    groupes:[
      // les pistes proposées sont les univers gardés deux étages plus bas
      { id:'piste', titre:'Une seule, tu pourras changer d’avis', min:1, max:1, options:reponses => (reponses['branches-basses']?.univers || Object.keys(UNIVERS)).map(id => ({ id, label:UNIVERS[id] })) },
      { id:'pourquoi', titre:'Pourquoi celle-ci ?', texte:true, min:3 }
    ],
    ligne:r => ({ fort:r.piste.map(id => UNIVERS[id]), citation:r.pourquoi }),
    invitation:'Tu hésites encore ? Parles-en avec quelqu’un dont c’est le métier.' },

  { id:'sommet', nom:'Le Sommet', titre:'Mon plan', question:'Quels sont tes deux prochains pas ?', couleur:'#D9A21B',
    groupes:[
      { id:'pas', titre:'Choisis-en deux', min:2, max:2, options:liste(['Rencontrer un professionnel', 'Trouver un stage', 'Aller à des portes ouvertes', 'En parler avec ma famille', 'Prendre rendez-vous au CIO', 'Comparer deux formations']) },
      { id:'quand', titre:'Le premier, tu le fais quand ?', min:1, max:1, options:liste(['Cette semaine', 'Ce mois-ci', 'Avant les prochaines vacances', 'Avant la fin de l’année scolaire']) }
    ],
    ligne:r => ({ fort:r.pas, detail:'Premier pas : ' + r.quand[0].toLowerCase() }),
    invitation:null } // le bilan, juste après, porte l'invitation
];

// Ce qu'Arbre de Vie propose, présenté aux parents à la fin du bilan
export const PRESTATIONS = [
  { nom:'Tests personnalisés', pour:'Pour préciser ses goûts et ses points forts.' },
  { nom:'Parcours en ligne à distance', pour:'Pour relier métiers et études, à son rythme.' },
  { nom:'Parcours accompagné', pour:'Pour choisir entre plusieurs pistes avec un consultant.' },
  { nom:'Bilan d’orientation complet', pour:'Pour vérifier ce plan et le consolider.' }
];

export const CONTACT = {
  mail:'contact@arbredevie.pro',
  objet:'Accompagnement en orientation',
  message:'Bonjour,\n\nMon enfant a terminé le jeu L’arbre des possibles. Je voudrais en savoir plus sur vos accompagnements en orientation.\n\nMerci de me recontacter.'
};
