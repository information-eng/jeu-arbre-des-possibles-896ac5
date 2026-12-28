import test from 'node:test';
import assert from 'node:assert/strict';
import { adresseApi, arbreDuCompte, creerSauvegarde, reponseDe, restaurer } from '../src/js/sauvegarde.js';
import { CARDS_DATA } from '../src/data/cartes.js';

const ici = u => { const x = new URL(u); return { search:x.search, hostname:x.hostname, protocol:x.protocol, pathname:x.pathname }; };
const ok = (corps = {}) => ({ ok:true, status:200, json:async () => corps });
const joueur = { pos:3, xp:10, seeds:2, skills:{ curio:0, lien:0, elan:0, rac:0 }, badges:new Set(['lien']), stats:{ quizGood:0, rencontre:1, elan:0, piege:0, notes:0 }, avatar:'a', colorId:'c', accessory:'x', pet:'p' };
const pause = () => new Promise(r => setTimeout(r, 5));

test('le compte n’est utilisé que dans l’application', () => {
  assert.equal(adresseApi(ici('https://educ.exemple.fr/jeu/')), '/api');
  assert.equal(adresseApi(ici('https://educ.exemple.fr/jeu')), '/api');
  assert.equal(adresseApi(ici('https://exemple.github.io/jeu-arbre-des-possibles/')), null);
  assert.equal(adresseApi(ici('file:///jeu/index.html')), null);
});
test('un lien piégé ne peut pas détourner les réponses', () => {
  assert.equal(adresseApi(ici('https://educ.exemple.fr/jeu/?api=https://voleur.fr')), '/api');
  assert.equal(adresseApi(ici('http://localhost:3000/?api=https://voleur.fr')), null);
  assert.equal(adresseApi(ici('http://localhost:3000/?api=http://localhost:4000@voleur.fr')), null);
  assert.equal(adresseApi(ici('http://localhost:3000/?api=http://localhost:4000')), 'http://localhost:4000');
});
test('une note est privée tant que la case n’est pas cochée, une note vide n’est pas envoyée', () => {
  const card = CARDS_DATA.rencontre[0];
  assert.equal(reponseDe('rencontre', { card, avis:'non', note:'Bof' }).partageParents, false);
  assert.equal(reponseDe('rencontre', { card, avis:'non', note:'Bof' }, true).partageParents, true);
  const vide = reponseDe('rencontre', { card, avis:'peut-etre', note:'' }, true);
  assert.equal(vide.choix, '1'); assert.equal('note' in vide, false); assert.equal('partageParents' in vide, false);
});
test('connexion perdue : la partie attend, puis part sans doublon', async () => {
  let panne = true; const recus = [], etats = [];
  const s = creerSauvegarde({ base:'/api', onEtat:e => etats.push(e), envoyer:async (u, o) => { if (panne) throw new TypeError('réseau'); recus.push([u, JSON.parse(o.body)]); return ok(); } });
  await s.progression(joueur); await s.progression({ ...joueur, pos:5 });
  assert.equal(s.enAttente, 1);
  panne = false; await s.synchroniser();
  assert.deepEqual(recus.map(r => r[1].position), [5]); assert.deepEqual(etats, ['attente', 'enregistre']);
});
test('un tour envoyé pendant un envoi n’est pas perdu', async () => {
  const recus = []; const s = creerSauvegarde({ base:'/api', envoyer:async (u, o) => { await pause(); recus.push(JSON.parse(o.body).position); return ok(); } });
  s.progression(joueur); s.progression({ ...joueur, pos:4 }); await s.progression({ ...joueur, pos:6 });
  assert.equal(recus.at(-1), 6); assert.equal(s.enAttente, 0);
});
test('un contenu refusé ne bloque pas la suite, une déconnexion garde tout', async () => {
  const s = creerSauvegarde({ base:'/api', envoyer:async u => u.includes('quiz') ? { ok:false, status:400 } : ok() });
  const card = { ...CARDS_DATA.quiz[0] }; s.reponse('quiz', { card, good:true, choix:'0' }); await s.progression(joueur); assert.equal(s.enAttente, 0);
  const d = creerSauvegarde({ base:'/api', envoyer:async () => ({ ok:false, status:401 }) }); await d.progression(joueur); assert.equal(d.enAttente, 1); assert.equal(d.etat, 'deconnecte');
});
test('la partie reprend où elle en était, jamais au-delà d’une porte fermée', () => {
  const portes = ['racines', 'tronc', 'branches-basses', 'branches-hautes', 'canopee', 'sommet'].map((etape, i) => ({ etape, ouverteLe:i < 2 ? '2026-12-27' : null }));
  const progression = { position:20, xp:50, graines:4, talents:{ curio:2, lien:1, elan:0, rac:0 }, badges:['lien'], compteurs:joueur.stats, personnage:{ avatar:'a', couleur:'c', accessoire:'x', compagnon:'p' } };
  const reponses = [{ carte:'rencontre', numero:CARDS_DATA.rencontre[0].num, choix:'0', juste:null, note:'Oui' }, { carte:'quiz', numero:499, choix:'0', juste:true, note:'' }];
  const r = restaurer({ progression, portes, reponses }, CARDS_DATA);
  assert.equal(r.etat.pos, 20); assert.equal(r.etat.spent, 3); assert.deepEqual([...r.portes], [0, 1]); assert.equal(r.journal.length, 1); assert.equal(r.journal[0].avis, 'oui'); assert.equal(r.personnage.pet, 'p');
  assert.equal(restaurer({ progression:{ ...progression, position:40 }, portes, reponses }, CARDS_DATA).etat.pos, 23);
  assert.equal(restaurer({ progression:null, portes, reponses:[] }, CARDS_DATA).etat, null);
  assert.equal(r.invitation, false); assert.equal(restaurer({ progression, portes, reponses, invitationArbreDeVie:true }, CARDS_DATA).invitation, true);
});
test('l’arbre du compte ne montre que ce qui est rempli', () => {
  const a = arbreDuCompte({ profil:{ classe:'3', matieresPreferees:['M'], pointsForts:[] }, referentiel:{ elements:[{ code:'3', libelle:'Troisième' }, { code:'M', libelle:'Maths' }] }, experiences:null, favoris:[{ libelle:'Boulanger', nomCourt:null, piste:true, note:'J’aime le pain' }], etudes:[], actions:[{ titre:'Stage', echeance:'2027-01-12', fait:false }] });
  assert.deepEqual(a.map(e => e.id), ['racines', 'branches-basses', 'canopee', 'sommet']);
  assert.equal(a[0].detail, 'Classe : Troisième'); assert.equal(a[2].citation, 'J’aime le pain'); assert.equal(a[3].detail, 'Première date : 12 janvier 2027');
});

test('réglage posé par la page : seulement un chemin du même site', () => {
  const loc = { protocol:'https:', pathname:'/demo', hostname:'exemple.fr', search:'' };
  assert.equal(adresseApi(loc, '/api'), '/api');
  for (const x of ['//ailleurs.fr', 'https://ailleurs.fr/api', '/\\ailleurs.fr', '/../x', '', undefined, {}]) assert.equal(adresseApi(loc, x), null);
});
