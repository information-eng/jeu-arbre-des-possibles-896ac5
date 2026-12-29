# L'arbre des possibles

Le jeu d'orientation d'Arbre de Vie : un plateau en 3D, du pied de l'arbre au sommet. Seul (six portes, six questions, un bilan) ou de 2 à 6 joueurs sur le même écran.

`index.html` est le jeu complet, en un seul fichier : il s'ouvre d'un double-clic, même sans connexion. **Ne pas le modifier à la main** : il est fabriqué à partir du dossier `src/`.

## Changer un texte

| Quoi | Où |
| ---- | -- |
| Les 200 cartes | `src/data/cartes.js` |
| Les questions des six portes, les invitations, les prestations, l'adresse de contact | `src/data/etages.js` |
| Les écrans de l'application où mènent les portes | `src/data/application.js` |

Puis, dans un terminal (Node 22 ou plus récent) :

```bash
npm install     # la première fois
npm run build   # refabrique index.html
npm test        # vérifie les règles, les cartes, le bilan et la sauvegarde
```

## Règles du mode seul

- Chaque étage finit par une porte (cases 8, 16, 24, 32, 40 et 48). Le pion s'y arrête toujours, et une porte ouverte le reste.
- Les Quiz n’ont pas de compte à rebours (il reste à plusieurs).
- Un Piège fait reculer, mais jamais à l'étage du dessous.
- Le bilan reprend les réponses du jeune. Il ne donne ni score ni conseil d'orientation.

## Deux façons de jouer seul

- **Hors de l'application** : la porte pose une question. Rien n'est enregistré ni envoyé ; le bilan se garde en PDF.
- **Dans Educ'Orizon**, quand le jeu est servi à l'adresse `/jeu` : la porte s'ouvre quand la mission est faite dans l'application, et la partie est enregistrée dans le compte du jeune. Le format est décrit dans `docs/EDUC-ORIZON.md` § 16 du dépôt `arbre-de-vie`. Une note n'est montrée aux parents que si le jeune coche la case.

Dans l'application, l'invitation à contacter Arbre de Vie n'apparaît que si le compte rend `invitationArbreDeVie: true`. Hors de l'application, elle apparaît toujours.

Pour embarquer le jeu dans une autre page, poser avant son script `window.JEU_API = "/api"` (un chemin du même site) et, pour Duorizon, `window.JEU_APP = "duorizon"` : les missions des portes se jouent alors dans le jeu (`MISSIONS_JOUEES`, `src/data/application.js`). La page hôte répond à `GET` et `PUT /educ-orizon/jeu/missions/:etape`.

Seul, le jeu ne montre ni talents, ni niveaux, ni badges ; à plusieurs, ils restent. Les cartes gardent l'orange et l'encre : ne pas changer leurs couleurs.

Les parties à plusieurs ne sont jamais enregistrées.

Pour essayer avec une API locale : `http://localhost:…/?api=http://localhost:4000`. Cette option est ignorée partout ailleurs que sur `localhost`, pour qu'un lien piégé ne puisse pas envoyer les réponses d'un jeune sur un autre site.
