// Lien avec le compte Educ'Orizon (docs/EDUC-ORIZON.md § 16 du dépôt arbre-de-vie). Hors de l'application, rien n'est envoyé.
import { ETAGES } from '../data/etages.js';
import { QUALITES } from '../data/application.js';
import { CASES, PAR_ETAGE } from './regles.js';
import { sujet } from './bilan.js';

const LOCAL = /^(localhost|127\.0\.0\.1)$/;
const AVIS = ['oui', 'peut-etre', 'non'];

// Le jeu n'utilise le compte que servi à l'adresse /jeu de l'application. « ?api= » sert aux essais sur un ordinateur de
// développement, et seulement là : sinon un lien piégé pourrait envoyer les notes d'un jeune ailleurs.
// reglage : window.JEU_API, posé par la page qui embarque le jeu. Un chemin du même site, jamais une adresse complète, pour la même raison.
export function adresseApi(loc, reglage){
  if (typeof reglage === 'string' && /^\/[\w-]+(\/[\w-]+)*$/.test(reglage)) return reglage;
  const demande = new URLSearchParams(loc.search).get('api');
  if (demande && LOCAL.test(loc.hostname)){ try { const u = new URL(demande); if (LOCAL.test(u.hostname)) return u.origin; } catch { /* adresse illisible : ignorée */ } }
  return /^https?:$/.test(loc.protocol) && /^\/jeu(\/|$)/.test(loc.pathname) ? '/api' : null;
}

export class ErreurApi extends Error { constructor(statut){ super('API ' + statut); this.statut = statut; } }

// envoyer : fetch du navigateur, remplacé dans les tests. onEtat reçoit 'enregistre', 'attente' ou 'deconnecte'.
export function creerSauvegarde({ base, envoyer = (...a) => fetch(...a), onEtat = () => {} }){
  let file = [], enCours = null, etat = 'enregistre';
  const dire = e => { if (e !== etat){ etat = e; onEtat(e); } };
  async function appel(chemin, methode = 'GET', corps){
    const r = await envoyer(base + chemin, { method:methode, credentials:'include', cache:'no-store', keepalive:methode !== 'GET',
      headers:{ accept:'application/json', ...(corps ? { 'content-type':'application/json' } : {}) }, body:corps ? JSON.stringify(corps) : undefined });
    if (!r.ok) throw new ErreurApi(r.status);
    return r.json();
  }
  // les envois partent un par un ; un envoi plus récent remplace le même, encore en attente
  async function vider(){
    while (file.length){
      const x = file[0];
      try { await appel(x.chemin, 'PUT', x.corps); }
      catch (e){
        const deconnecte = e.statut === 401 || e.statut === 403;
        if (deconnecte || !e.statut || e.statut >= 500 || e.statut === 429){ dire(deconnecte ? 'deconnecte' : 'attente'); return false; }
        console.warn('envoi refusé', x.chemin, e.statut); // le contenu ne passera jamais : ne pas bloquer la suite
      }
      file = file.filter(y => y !== x);
    }
    dire('enregistre'); return true;
  }
  const synchroniser = () => enCours ||= vider().finally(() => { enCours = null; });
  const poser = (chemin, corps) => { file = file.filter((x, i) => x.chemin !== chemin || (i === 0 && enCours)); file.push({ chemin, corps }); return synchroniser(); };
  return {
    synchroniser, get etat(){ return etat; }, get enAttente(){ return file.length; },
    lire:chemin => appel(chemin),
    charger:() => appel('/educ-orizon/jeu'),
    progression:p => poser('/educ-orizon/jeu/progression', etatDe(p)),
    reponse:(type, r, partage) => poser(`/educ-orizon/jeu/reponses/${type}/${r.card.num}`, reponseDe(type, r, partage)),
    // Duorizon : la mission de la porte, à jouer dans le jeu. null : rien à jouer, la porte dit elle-même ce qui manque.
    mission:id => appel('/educ-orizon/jeu/missions/' + id).then(m => m?.groupes ? m : null),
    accomplir:(id, rep) => appel('/educ-orizon/jeu/missions/' + id, 'PUT', rep),
    async porte(id){ await synchroniser(); return appel('/educ-orizon/jeu/portes/' + id, 'POST'); }
  };
}

export function etatDe(p){
  return { position:p.pos, xp:p.xp, graines:p.seeds, talents:{ ...p.skills }, badges:[...p.badges], compteurs:{ ...p.stats },
    personnage:{ avatar:p.avatar, couleur:p.colorId, accessoire:p.accessory, compagnon:p.pet } };
}

// Une note vide n'est pas envoyée : l'API garde alors celle déjà écrite. Le partage suit toujours la case cochée à l'écran.
export function reponseDe(type, r, partage = false){
  const choix = type === 'rencontre' ? (AVIS.includes(r.avis) ? String(AVIS.indexOf(r.avis)) : null) : type === 'quiz' ? r.choix ?? null : null;
  return { question:(type === 'quiz' ? r.card.body : sujet({ ...r.card, type })).slice(0, 300), choix, juste:type === 'quiz' ? !!r.good : null, ...(r.note ? { note:r.note, partageParents:!!partage } : {}) };
}

// L'inverse : ce que l'API rend, remis dans la forme du jeu. Le pion ne repart jamais au-delà d'une porte fermée.
export function restaurer(donnees, cartes, univers = () => null){
  const g = donnees.progression, portes = new Set(donnees.portes.filter(x => x.ouverteLe).map(x => ETAGES.findIndex(e => e.id === x.etape)));
  let ferme = 0; while (portes.has(ferme)) ferme++;
  const journal = donnees.reponses.flatMap(r => {
    const c = cartes[r.carte]?.find(x => x.num === r.numero); if (!c) return [];
    return [{ type:r.carte, carte:{ ...c, type:r.carte }, good:!!r.juste, note:r.note, avis:r.carte === 'rencontre' && r.choix ? AVIS[+r.choix] : null, univers:r.carte === 'rencontre' ? univers(c.num) : null }];
  });
  return { portes, journal, invitation:donnees.invitationArbreDeVie === true, notes:journal.filter(j => j.note).map(j => ({ type:j.type, note:j.note })),
    etat:g && { pos:Math.min(g.position, ferme * PAR_ETAGE + PAR_ETAGE - 1, CASES - 1), xp:g.xp, seeds:g.graines, skills:{ ...g.talents }, spent:Object.values(g.talents).reduce((a, b) => a + b, 0), badges:new Set(g.badges), stats:{ ...g.compteurs } },
    personnage:g?.personnage && { avatar:g.personnage.avatar, colorId:g.personnage.couleur, accessory:g.personnage.accessoire, pet:g.personnage.compagnon } };
}

// Dans l'application, l'arbre du bilan se remplit avec ce que le jeune y a vraiment fait.
export async function lireArbre(s){
  const chemins = { profil:'/educ-orizon/profil', referentiel:'/educ-orizon/referentiel', experiences:'/educ-orizon/experiences', favoris:'/orizon/favoris', etudes:'/educ-orizon/etudes-gardees', actions:'/orizon/actions' };
  const lus = await Promise.all(Object.entries(chemins).map(async ([k, c]) => [k, await s.lire(c).catch(() => null)]));
  return arbreDuCompte(Object.fromEntries(lus));
}

const JOUR = new Intl.DateTimeFormat('fr-FR', { day:'numeric', month:'long', year:'numeric', timeZone:'UTC' });
const suite = (l, n) => l.length > n ? `et ${l.length - n} de plus` : '';
export function arbreDuCompte({ profil, referentiel, experiences, favoris, etudes, actions }){
  const nom = code => { const e = referentiel?.elements.find(x => x.code === code); return e ? e.libelle : null; };
  const noms = l => (l || []).map(nom).filter(Boolean), metier = f => f.nomCourt || f.libelle;
  const prouvees = (experiences || []).filter(x => x.qualites.length), qualites = [...new Set(prouvees.flatMap(x => x.qualites))].map(q => QUALITES[q]).filter(Boolean);
  const matieres = noms(profil?.matieresPreferees), classe = profil?.classe && nom(profil.classe), forts = noms(profil?.pointsForts), choisies = noms(etudes);
  const piste = favoris?.find(f => f.piste), pas = (actions || []).filter(a => !a.fait), date = pas.map(a => a.echeance).filter(Boolean).sort()[0];
  const contenu = {
    racines:{ fort:matieres, detail:classe ? 'Classe : ' + classe : '' },
    tronc:{ fort:qualites.length ? qualites.slice(0, 3) : forts, detail:qualites.length ? 'Prouvé par : ' + prouvees.map(x => x.titre).slice(0, 3).join(', ') : '' },
    'branches-basses':{ fort:(favoris || []).slice(0, 3).map(metier), detail:suite(favoris || [], 3) },
    'branches-hautes':{ fort:choisies.slice(0, 3), detail:suite(choisies, 3) },
    canopee:{ fort:piste ? [metier(piste)] : [], citation:piste?.note || '' },
    sommet:{ fort:pas.slice(0, 2).map(a => a.titre), detail:date ? 'Première date : ' + JOUR.format(new Date(date)) : '' }
  };
  return ETAGES.filter(e => contenu[e.id].fort.length).map(e => ({ id:e.id, nom:e.nom, titre:e.titre, ...contenu[e.id] }));
}
