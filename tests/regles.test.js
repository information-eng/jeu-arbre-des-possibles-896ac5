import test from 'node:test';
import assert from 'node:assert/strict';
import { borner, estPorte, etageDe, consigne } from '../src/js/regles.js';
import { construireBilan } from '../src/js/bilan.js';
import { CARDS_DATA } from '../src/data/cartes.js';
import { ETAGES, UNIVERS } from '../src/data/etages.js';
import { ECRANS } from '../src/data/application.js';

test('une porte fermée arrête le pion, une porte ouverte le laisse passer', () => {
  assert.equal(borner(5, 11, new Set()), 7);
  assert.equal(borner(7, 11, new Set([0])), 11);
  assert.equal(borner(12, 18, new Set([0])), 15);
  assert.equal(borner(45, 51, new Set([0, 1, 2, 3, 4])), 47);
  assert.equal(borner(45, 51, new Set([0, 1, 2, 3, 4, 5])), 47);
});
test('un Piège ne fait jamais redescendre d’un étage', () => {
  assert.equal(borner(9, 6, new Set([0])), 8);
  assert.equal(borner(2, -1, new Set()), 0);
});
test('la porte est la dernière case de chacun des six étages', () => {
  assert.deepEqual([...Array(48).keys()].filter(estPorte), [7, 15, 23, 31, 39, 47]);
  assert.equal(etageDe(47), 5);
});
test('200 cartes, 50 par famille, chaque question a sa réponse', () => {
  for (const type of ['quiz', 'rencontre', 'elan', 'piege']){
    assert.equal(CARDS_DATA[type].length, 50); assert.equal(new Set(CARDS_DATA[type].map(c => c.num)).size, 50);
  }
  for (const c of CARDS_DATA.quiz) assert.ok(c.correction && (c.qcm ? c.qcm[c.answerIdx] : ['vrai', 'faux'].includes(c.answer)), 'quiz ' + c.num);
});
test('aucune carte ne nomme la plateforme', () => assert.doesNotMatch(JSON.stringify(CARDS_DATA), /parcoursup/i));
test('en solo, aucune consigne ne renvoie au groupe ni à la fiche papier', () => {
  for (const c of [...CARDS_DATA.elan, ...CARDS_DATA.piege]) assert.doesNotMatch(consigne(c, true), /au groupe|le groupe|du groupe|ta fiche|autres joueurs/i, c.type + ' ' + c.num);
});
test('le bilan reprend les réponses, étage par étage', () => {
  const reponses = {}; // la première réponse possible à chaque porte
  for (const e of ETAGES){ reponses[e.id] = {}; for (const g of e.groupes) reponses[e.id][g.id] = g.texte ? 'Parce que ça me plaît.' : (typeof g.options === 'function' ? g.options(reponses) : g.options).slice(0, Math.max(1, g.min)).map(o => o.id); }
  const [r1, r2] = CARDS_DATA.rencontre, q = CARDS_DATA.quiz[0];
  const b = construireBilan({ reponses, journal:[{ type:'rencontre', carte:r1, avis:'oui', note:'Pourquoi pas', univers:null }, { type:'rencontre', carte:r2, avis:'non' }, { type:'quiz', carte:q, good:false }] });
  assert.deepEqual(b.etages.map(e => e.id), ETAGES.map(e => e.id));
  assert.deepEqual(b.etages[4].fort, [Object.values(UNIVERS)[0]]);
  assert.equal(b.metiersOui.length, 1); assert.equal(b.notes[0].note, 'Pourquoi pas'); assert.deepEqual(b.quiz, { bons:0, total:1 }); assert.equal(b.retenir[0].reponse, q.correction);
});
test('chaque étage a son écran dans l’application', () => assert.deepEqual(Object.keys(ECRANS), ETAGES.map(e => e.id)));
test('en solo, la carte ne garde que la question : le bouton annonce le mouvement', () => {
  for (const c of [...CARDS_DATA.elan, ...CARDS_DATA.piege]){ const q = consigne(c, true); assert.doesNotMatch(q, /^Recule|puis (avance|note|rejoue)/, c.type + ' ' + c.num); assert.match(q, /^\p{Lu}.*\.$/u, c.type + ' ' + c.num); }
});