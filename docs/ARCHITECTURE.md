# Comprendre Grouik en dix minutes

Grouik est écrit en JavaScript, HTML et CSS simples. Il n'y a ni framework, ni étape de compilation : le navigateur lit les fichiers tels qu'ils sont dans ce dépôt.

Les noms de variables sont en anglais. Les textes du site et les commentaires sont en français.

## Par où commencer

Lis ces fichiers dans l'ordre :

1. `js/main.js` : quelle adresse affiche quelle page.
2. `js/ui/dom.js` : la fonction `h()`, qui crée tous les éléments du site.
3. `js/games/veillee.js` : un jeu complet et court.
4. `js/pages/game.js` et `js/core/session.js` : ce qui entoure chaque jeu.

## Les dossiers

| Dossier | Rôle |
| --- | --- |
| `js/core` | Sauvegarde, hasard, défi du jour, récompenses, sons, déroulement d'une partie |
| `js/ui` | Création d'éléments, grilles, commandes, effets, en-tête, thème |
| `js/art` | Dessins SVG : cochons, objets, vignettes |
| `js/pages` | Un fichier par page, plus la fenêtre de fin de partie |
| `js/features` | Intro, bêtises, trophées, installation, mises à jour |
| `js/games` | Un fichier par jeu, plus `index.js` (catalogue) et `common.js` (outils partagés) |
| `css` | Quatre feuilles, chargées dans l'ordre de leur numéro |
| `tests` | `coeur.test.js` pour le site, `jeux.test.js` pour les règles |
| `tools` | `release.mjs`, qui prépare la mise en ligne |

`sw.js` est généré : ne le modifie jamais à la main.

## Ce qui se passe quand on joue

1. L'adresse devient `#/jeu/quatre`. `main.js` appelle `openGame()`.
2. `pages/game.js` dessine le titre, les niveaux, les règles et les missions.
3. `createSession()` prépare l'objet `api` et le jeu démarre avec `game.mount(zone, api)`.
4. Le jeu appelle `api.finish({ win, score, text })`.
5. `recordResult()` met à jour la sauvegarde et calcule les truffes gagnées.
6. `showResult()` affiche la fenêtre de fin.
7. Quand on quitte ou recommence, `session.stop()` coupe les minuteries et les écouteurs.

## L'objet `api`

C'est la seule porte d'un jeu vers le reste du site.

| Élément | Usage |
| --- | --- |
| `api.level` | Numéro du niveau choisi, à partir de 0 |
| `api.pig` | Cochon du joueur, à donner à `pig()` |
| `api.rng` | Hasard à graine : `api.rng()`, `.int(n)`, `.pick(liste)`, `.shuffle(liste)` |
| `api.stats({ Coups: 3 })` | Met à jour les compteurs |
| `api.clock` | `start()`, `stop()`, `add(secondes)`, `value` |
| `api.on(cible, type, fonction)` | Écouteur retiré automatiquement |
| `api.after(ms, fonction)` | Minuterie annulée automatiquement |
| `api.frame(fonction)` | Boucle d'animation |
| `api.finish(résultat, délai)` | Termine la partie |
| `api.sfx`, `api.buzz`, `api.toast` | Sons, vibration, message |

Deux règles à respecter :

- **Pas de `setTimeout` ni d'écouteur sur `window` ou `document` dans un jeu.** Passe par `api`, sinon la partie continue après le départ du joueur.
- **Pas de `Math.random()` dans un jeu.** Passe par `api.rng`, sinon le défi du jour n'est plus le même pour tous.

### Le résultat donné à `api.finish()`

| Champ | Sens |
| --- | --- |
| `win` | `true`, `false`, ou `null` pour une égalité ou un jeu sans fin |
| `score` | Nombre, dans l'unité du champ `score` du jeu |
| `text` | Phrase affichée |
| `title` | Titre qui remplace « Gagné ! » ou « Raté » (facultatif) |
| `duo` | Vrai pour une partie à deux : rien n'est enregistré |

Tu peux ajouter d'autres champs : les missions du jeu les reçoivent.

## Ajouter un jeu

1. Crée `js/games/pile.js` :

```js
/** Pile ou groin : deviner le côté de la pièce. */
import { h } from '../ui/dom.js';

export default {
  id: 'pile',
  name: 'Pile ou groin',
  group: 'vif',
  tag: 'Une chance sur deux, comme d’habitude.',
  levels: ['Normal'],
  rules: ['Choisis un côté.'],
  goals: [
    ['Gagne une fois', result => result.win],
    ['Gagne sur groin', result => result.win && result.side === 'groin'],
    ['Gagne sur pile', result => result.win && result.side === 'pile'],
  ],
  mount(root, api) {
    const guess = side => {
      const landed = api.rng.pick(['pile', 'groin']);
      api.finish({ win: side === landed, side, text: `C’était ${landed}.` });
    };
    const button = side => h('button.btn', { type: 'button', onclick: () => guess(side) }, side);
    root.append(h('div.tools', button('pile'), button('groin')));
  },
};
```

2. Ajoute-le à `GAMES` dans `js/games/index.js`.
3. Dessine sa vignette dans `js/art/icons.js`, sous la même clé `pile`.
4. Teste ses règles dans `tests/jeux.test.js`, et corrige le nombre de jeux dans `tests/coeur.test.js`.
5. Lance `npm test`, puis `npm run release`.

## La sauvegarde

Tout est dans `localStorage`, sous la clé `grouik.v1`. La forme exacte est décrite par `emptySave()` dans `js/core/store.js`.

Pour ajouter un champ, complète `emptySave()` **et** `clean()`. Sinon, il disparaît à la relecture. Ne change jamais l'`id` d'un jeu ou d'une race : les joueurs perdraient leur progression.

## Sécurité

- `h()` insère les textes comme du texte. Seul l'attribut `svg` accepte du HTML : n'y mets que des dessins du projet.
- `clean()` contrôle toute sauvegarde relue ou importée, champ par champ.
- La balise `Content-Security-Policy` d'`index.html` interdit tout script venu d'ailleurs. Aucun code ne peut donc être écrit directement dans la page HTML.

## Hors ligne et mises à jour

`npm run release` liste les fichiers et calcule un numéro de version dans `sw.js`. Le navigateur garde tout en cache. À la visite suivante, il télécharge la nouvelle version et recharge l'accueil. Pendant une partie, il propose seulement la mise à jour.

**Si tu oublies `npm run release`, tes changements n'arrivent pas chez les joueurs déjà venus.**

## Accessibilité

- Tous les jeux se jouent au clavier. Les chiffres passent par `digitKey()`, qui gère l'AZERTY.
- `prefersCalm()` coupe intro, explosions et tremblements si l'appareil demande moins d'animations.
- Une couleur n'est jamais le seul repère : il y a toujours un symbole, un trait ou un dessin.
