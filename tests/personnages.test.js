import test from 'node:test';
import assert from 'node:assert/strict';
import { AVATARS, estFeminin, animalDe, avatarDe } from '../src/js/pions.js';
import { CARDS_DATA } from '../src/data/cartes.js';

test('chaque animal a ses deux versions, et passer de l’une à l’autre garde l’animal', () => {
  for (const { id } of AVATARS){
    const f = avatarDe(id, true);
    assert.equal(estFeminin(id), false); assert.equal(estFeminin(f), true);
    assert.equal(animalDe(f), id); assert.equal(avatarDe(f, true), f); assert.equal(avatarDe(f, false), id);
  }
});

test('les 50 rencontres se partagent entre femmes et hommes', () => {
  const femmes = CARDS_DATA.rencontre.filter(c => c.femme);
  assert.equal(CARDS_DATA.rencontre.length, 50); assert.equal(femmes.length, 26);
  for (const c of CARDS_DATA.rencontre) if (/^(cheffe|chercheuse|infirmière|illustratrice|traductrice|ingénieure)\b/.test(c.job)) assert.ok(c.femme, c.identity);
});
