# CodeBlocOut
CodeBloc c'est finito ! >>
**Maintenant c'est CodeBlocOut ! Vive les raloufs !**

Sorry Guigui, j'étais obligé 😂

**Grouik est un jeu et une blague** : 18 mini-jeux avec des cochons, des explosions et beaucoup trop de caca. Sur PC et téléphone, installable et jouable hors ligne. Ni pub, ni compte, ni dépendance.

![Grouik](partage.png)

**👉 Jouer : https://rekocorp.github.io/CodeBlocOut/**

À essayer : toucher la page d'accueil, tirer la chasse, taper « caca » au clavier.

---

# Guide du développeur

Ce guide part de zéro. Si tu sais ce qu'est une fonction, tu peux comprendre ce projet et le modifier aujourd'hui.

**Sommaire**

1. [Lancer le projet en deux minutes](#1-lancer-le-projet-en-deux-minutes)
2. [L'idée générale](#2-lidée-générale)
3. [Où se trouve quoi](#3-où-se-trouve-quoi)
4. [Ta première modification](#4-ta-première-modification)
5. [Comment marche une partie](#5-comment-marche-une-partie)
6. [Les quatre outils à connaître](#6-les-quatre-outils-à-connaître)
7. [Créer ton propre jeu](#7-créer-ton-propre-jeu)
8. [Recettes rapides](#8-recettes-rapides)
9. [Tester](#9-tester)
10. [Mettre en ligne](#10-mettre-en-ligne)
11. [Ça ne marche pas ?](#11-ça-ne-marche-pas-)
12. [Les règles d'or](#12-les-règles-dor)
13. [Petit dictionnaire](#13-petit-dictionnaire)

## 1. Lancer le projet en deux minutes

**Il te faut** [Git](https://git-scm.com), [Python 3](https://www.python.org) pour le serveur local et [Node.js](https://nodejs.org) 22 pour les tests. Il n'y a **aucun `npm install`** à faire : le projet n'utilise aucune bibliothèque.

```sh
git clone https://github.com/RekoCorp/CodeBlocOut.git
cd CodeBlocOut
npm start
```

Ouvre ensuite **http://localhost:8080** dans ton navigateur. Pour arrêter le serveur : `Ctrl + C`.

Quand tu modifies un fichier, enregistre-le et recharge la page. C'est tout.

> **Pourquoi un serveur ?** Si tu ouvres `index.html` d'un double-clic, la page reste vide. Pour des raisons de sécurité, les navigateurs refusent de charger des modules JavaScript depuis un simple fichier.

> **Sous Windows**, si `python3` est introuvable, lance `python -m http.server 8080` à la place de `npm start`.

| Commande | À quoi elle sert | Quand la lancer |
| --- | --- | --- |
| `npm start` | Démarre le site sur ton ordinateur | Pour travailler |
| `npm test` | Vérifie le cœur du site et les règles des jeux | Après chaque changement |
| `npm run release` | Prépare la mise en ligne | Avant chaque envoi sur `main` |

## 2. L'idée générale

Le site est fait de JavaScript, HTML et CSS simples. **Le navigateur lit les fichiers exactement comme tu les vois ici.** Pas de React, pas de TypeScript, pas de compilation.

Il n'y a **qu'une seule page HTML**, presque vide. C'est le JavaScript qui la remplit, selon ce qui suit le `#` dans l'adresse :

| Adresse | Ce qui s'affiche | Fichier |
| --- | --- | --- |
| `#/` | L'accueil | `js/pages/home.js` |
| `#/jeu/quatre` | Un jeu | `js/pages/game.js` et `js/games/quatre.js` |
| `#/defi` | Le défi du jour | `js/pages/game.js` |
| `#/carnet` | Les missions | `js/pages/missions.js` |
| `#/troupeau` | Les cochons | `js/pages/herd.js` |
| `#/foire` | Les blagues | `js/pages/fair.js` |
| `#/reglages` | Les réglages | `js/pages/settings.js` |

Le chef d'orchestre est `js/main.js`. Il lit l'adresse et appelle la bonne page.

```mermaid
flowchart LR
  A[Adresse #/…] --> B[main.js]
  B --> C[Une page<br>js/pages]
  B --> D[Un jeu<br>js/games]
  D -->|résultat| E[progress.js<br>calcule les gains]
  E --> F[(Sauvegarde<br>store.js)]
  F --> C
```

**Il n'y a pas de serveur ni de base de données.** La progression reste dans le navigateur du joueur.

## 3. Où se trouve quoi

```
index.html          la seule page du site
manifest.webmanifest  nom et icônes de l'app installée
sw.js               mode hors ligne (fichier généré, ne pas toucher)

js/
  main.js           point d'entrée : adresse → page
  core/             le cerveau, sans affichage ou presque
    store.js          la sauvegarde
    progress.js       truffes, missions, cochons débloqués
    session.js        le déroulement d'une partie (l'objet « api »)
    daily.js          le défi du jour
    rng.js            le hasard contrôlé
    sound.js          les bruitages
  ui/               les outils d'affichage
    dom.js            créer des éléments, messages, fenêtres
    board.js          grilles de cases et commandes au doigt ou au clavier
    effects.js        explosions, averses, tremblements
    navigation.js     l'en-tête
    theme.js          jour ou nuit
  art/              les dessins
    pig.js            les cochons et leurs races
    icons.js          les vignettes des jeux
  pages/            un fichier par page
  features/         intro, bêtises, trophées, installation, mises à jour
  games/            un fichier par jeu
    index.js          la liste des jeux
    common.js         petits outils partagés

css/                1-base, 2-pages, 3-games, 4-effects (chargés dans cet ordre)
tests/              les tests automatiques
tools/release.mjs   prépare la mise en ligne
docs/ARCHITECTURE.md  la référence technique détaillée
```

**« Je veux changer… »**

| Je veux changer… | J'ouvre… |
| --- | --- |
| Les règles ou les textes d'un jeu | `js/games/<nom du jeu>.js` |
| Les couleurs du site | `css/1-base.css`, tout en haut |
| L'animation d'entrée ou le slogan | `js/features/intro.js` |
| Les phrases de fin de partie | `QUIPS` dans `js/pages/result.js` |
| Le flash info | `NEWS` dans `js/features/gags.js` |
| Les faux joueurs et la boutique | `js/pages/fair.js` |
| Les bulles de discussion | `CHAT_MESSAGES` dans `js/pages/home.js` |
| Les races de cochons | `BREEDS` dans `js/art/pig.js` |
| Un bruitage | `js/core/sound.js` |

**Dans quel ordre lire le code ?** `js/main.js`, puis `js/ui/dom.js`, puis `js/games/veillee.js`, qui est un jeu complet et court. Avec ces trois fichiers, tu as compris l'essentiel.

## 4. Ta première modification

Vérifions que tout marche chez toi.

1. Lance `npm start` et ouvre http://localhost:8080.
2. Ouvre `js/features/gags.js` et cherche `const NEWS`.
3. Ajoute une ligne au début de la liste :

```js
const NEWS = [
  'Un développeur a modifié ce site. Les cochons demandent une augmentation.',
```

4. Enregistre, recharge la page, et touche le bandeau « Flash info » jusqu'à voir ta phrase.

Bravo, tu as modifié le site. **Essaie ensuite** de changer `--bg` dans `css/1-base.css` : c'est la couleur de la peau du cochon, donc de toute la page.

## 5. Comment marche une partie

```mermaid
sequenceDiagram
  participant J as Joueur
  participant P as pages/game.js
  participant G as Le jeu
  participant R as core/progress.js
  J->>P: ouvre un jeu
  P->>G: mount(root, api)
  J->>G: joue
  G->>P: api.finish(résultat)
  P->>R: recordResult()
  R-->>P: truffes, missions, records
  P->>J: fenêtre de fin et explosions
```

L'idée importante : **un jeu ne connaît que son plateau.** Il ne sait rien des truffes, des missions ou de la sauvegarde. Il reçoit deux choses :

- `root` : la boîte vide où il dessine ;
- `api` : une télécommande pour tout le reste.

Quand la partie est finie, il annonce son résultat avec `api.finish()`, et le site s'occupe de la suite.

**Pourquoi c'est pratique ?** Tu peux créer un jeu sans comprendre le reste, et un bug dans un jeu a peu de chances de casser les autres.

## 6. Les quatre outils à connaître

### `h()` : créer un élément

C'est la fonction la plus utilisée du projet. Elle remplace `document.createElement`.

```js
import { h } from '../ui/dom.js';

h('p', 'Bonjour');                       // <p>Bonjour</p>
h('button.btn', { onclick: jouer }, 'Jouer'); // un bouton avec la classe « btn »
h('ul', noms.map(nom => h('li', nom)));  // une liste
fini && h('p', 'Terminé');               // affiché seulement si « fini » est vrai
```

À retenir : `h('balise.classe', { attributs }, enfants…)`. Les attributs sont facultatifs.

### `grid()` : créer un plateau

Elle fabrique une grille de cases qui marche à la souris, au doigt **et** au clavier.

```js
import { grid } from '../ui/board.js';

const board = grid(api, {
  rows: 3,
  cols: 3,
  label: 'Mon plateau',            // lu par les lecteurs d'écran
  onTap: index => console.log(index),
});
root.append(board.el);             // affiche le plateau
board.cells[4].textContent = '🐷'; // écrit dans la case du milieu
```

Les cases sont numérotées comme on lit un livre :

```
0 1 2
3 4 5
6 7 8
```

Pour passer du numéro à la position : `ligne = Math.floor(index / cols)` et `colonne = index % cols`.

### `api` : la télécommande du jeu

| Tu veux… | Tu écris… |
| --- | --- |
| Connaître le niveau choisi (0, 1, 2…) | `api.level` |
| Tirer un nombre de 0 à 5 | `api.rng.int(6)` |
| Mélanger une liste | `api.rng.shuffle(liste)` |
| Afficher un compteur | `api.stats({ Coups: 3 })` |
| Attendre une seconde | `api.after(1000, () => …)` |
| Écouter le clavier | `api.on(window, 'keydown', event => …)` |
| Démarrer ou arrêter le chrono | `api.clock.start()`, `api.clock.stop()` |
| Jouer un son | `api.sfx.tap()`, `api.sfx.oink()`, `api.sfx.fart()` |
| Afficher un petit message | `api.toast('Raté !')` |
| Terminer la partie | `api.finish({ win: true, text: 'Bien joué.' })` |

### `pig()` : dessiner un cochon

```js
import { pig } from '../art/pig.js';

h('div', { svg: pig('duroc') });                     // un Duroc
h('div', { svg: pig('ouest', { mood: 'triste' }) }); // calme, joie, triste ou dodo
h('div', { svg: pig('ouest', { mud: true }) });      // couvert de boue
h('div', { svg: pig('gascon+beret') });              // avec un béret
h('div', { svg: pig(api.pig) });                     // le cochon du joueur
```

## 7. Créer ton propre jeu

On va créer « Pile ou groin » en quatre étapes.

**Étape 1.** Crée le fichier `js/games/pile.js` :

```js
/** Pile ou groin : deviner le côté de la pièce. */
import { h } from '../ui/dom.js';

export default {
  id: 'pile', // identifiant unique, utilisé dans l'adresse et la sauvegarde
  name: 'Pile ou groin', // nom affiché
  group: 'vif', // rubrique : cogiter, duel ou vif
  tag: 'Une chance sur deux, comme d’habitude.',
  levels: ['Normal'],
  rules: ['Choisis un côté et croise les sabots.'],

  // Toujours trois missions : [texte affiché, condition de réussite]
  goals: [
    ['Gagne une fois', result => result.win],
    ['Gagne sur groin', result => result.win && result.side === 'groin'],
    ['Gagne sur pile', result => result.win && result.side === 'pile'],
  ],

  // Appelée au début de chaque partie
  mount(root, api) {
    let over = false;

    function guess(side) {
      if (over) return; // évite de jouer deux fois
      over = true;
      const landed = api.rng.pick(['pile', 'groin']);
      api.finish({ win: side === landed, side, text: `C’était ${landed}.` });
    }

    const button = side =>
      h('button.btn', { type: 'button', onclick: () => guess(side) }, side);
    root.append(h('div.tools', button('pile'), button('groin')));
  },
};
```

**Étape 2.** Déclare-le dans `js/games/index.js` : une ligne `import` en haut, et le nom dans la liste `GAMES`.

```js
import pile from './pile.js';
```

**Étape 3.** Dessine sa vignette dans `js/art/icons.js`. Ajoute une entrée dans `DRAWINGS`, avec le même nom que l'`id` :

```js
  pile: () => place(pig('or'), 15, 15, 70),
```

**Étape 4.** Ouvre http://localhost:8080/#/jeu/pile et joue. Dans `tests/coeur.test.js`, remplace aussi 18 par 19 dans le test du catalogue, puis lance `npm test`.

**Pour aller plus loin**, ajoute ces champs facultatifs :

| Champ | Effet |
| --- | --- |
| `score: 'coups'` | Garde un record. Choix : `temps`, `coups`, `points`, `cochons` |
| `endless: true` | Jeu sans victoire, où l'on marque des points jusqu'à perdre |
| `daily: 0` | Le jeu participe au défi du jour, au niveau indiqué |

Avec `score`, pense à donner un nombre dans `api.finish({ …, score: 12 })`.

> **Ton jeu a une grille ?** Copie `js/games/veillee.js` et transforme-le. **Un duel contre l'ordinateur ?** Regarde `js/games/barrieres.js`, le plus simple à suivre. **Un jeu d'action ?** Regarde `js/games/alerte.js`.

## 8. Recettes rapides

**Ajouter une race de cochon.** Dans `BREEDS` (`js/art/pig.js`), copie un bloc existant. Donne-lui un `id` nouveau, et place-le dans l'ordre croissant de `at`, le nombre de truffes à gagner. Tout le reste suit : troupeau, memory, silhouette mystère.

**Ajouter un article à la boutique.** Dans `SHOP` (`js/pages/fair.js`) :

```js
  {
    name: 'Le vent',
    pitch: 'Livré par la fenêtre.',
    use: () => sfx.fart(),
  },
```

**Déclencher une explosion.**

```js
import { boom, boomAt, rain, shake } from '../ui/effects.js';

boom();                              // au milieu de l'écran
boomAt(element, 30, ['ham', 'star']); // sur un élément, avec 30 morceaux
rain(50);                            // averse de caca
shake();                             // tremblement
```

Morceaux disponibles : `ham`, `chili`, `star`, `face`, `poop`, `gas`.

**Ajouter un trophée débile.** Complète `TROPHIES` dans `js/features/trophies.js`, puis appelle `award('identifiant')` au bon moment.

**Sauvegarder une nouvelle information.** Dans `js/core/store.js`, ajoute le champ dans `emptySave()` **et** dans `clean()`. Si tu oublies `clean()`, l'information disparaît au rechargement.

## 9. Tester

```sh
npm test
```

Tout va bien si la fin affiche `# fail 0`.

- `tests/coeur.test.js` vérifie la sauvegarde, les récompenses et le défi du jour.
- `tests/jeux.test.js` vérifie les règles : un sudoku n'a qu'une solution, l'ordinateur sait bloquer, etc.

Les tests ne voient pas l'écran. **Vérifie aussi à la main**, en réduisant la fenêtre à la taille d'un téléphone (`F12`, puis l'icône de téléphone).

Écrire un test est simple :

```js
test('le mélange garde tous les éléments', () => {
  assert.equal(rng(3).shuffle([1, 2, 3]).length, 3);
});
```

C'est pour pouvoir les tester que les règles de chaque jeu sont écrites en haut du fichier, séparées de l'affichage.

## 10. Mettre en ligne

```sh
npm test
npm run release
git add -A
git commit -m "Ce que j'ai changé"
git push
```

GitHub Pages publie en quelques minutes.

**Pourquoi `npm run release` est obligatoire ?** Pour marcher sans réseau, le site garde ses fichiers dans le navigateur du joueur. Cette commande écrit un nouveau numéro de version dans `sw.js`. Sans elle, les joueurs déjà venus continuent de voir **l'ancienne version**.

**Tu fais une copie du projet ?** Active la publication dans **Settings → Pages → Deploy from a branch → `main` → `/ (root)`**. Remplace aussi l'adresse du site dans les lignes `og:` d'`index.html`.

## 11. Ça ne marche pas ?

**Premier réflexe** : appuie sur `F12` et ouvre l'onglet **Console**. L'erreur y est écrite en rouge, avec le fichier et la ligne.

| Ce que tu vois | Cause probable | Solution |
| --- | --- | --- |
| Page vide | Fichier ouvert par double-clic | Lance `npm start` |
| Page vide avec une erreur rouge | Faute de frappe dans un fichier | Va à la ligne indiquée |
| `does not provide an export named…` | Mauvais nom dans un `import` | Compare avec le nom après `export` |
| `404` sur un fichier `.js` | Chemin faux | Garde l'extension `.js`, et vérifie `./` ou `../` |
| `DRAWINGS[id] is not a function` | Jeu sans vignette | Ajoute-la dans `js/art/icons.js` |
| `Address already in use` | Un serveur tourne déjà | Ferme l'autre terminal |
| En ligne, rien ne change | Cache du navigateur | As-tu lancé `npm run release` ? Attends quelques minutes, puis recharge deux fois |
| Pas de son | Le navigateur attend un geste | Touche la page une première fois |
| Pas d'explosions ni d'intro | Ton appareil demande moins d'animations | C'est voulu : regarde ses réglages d'accessibilité |
| Un script ajouté dans `index.html` est bloqué | Protection de sécurité | Mets ton code dans un fichier de `js/` |
| Conflit Git dans `sw.js` | Fichier généré des deux côtés | Règle les autres conflits, puis lance `npm run release` |

**Repartir de zéro** : dans le site, Réglages → Tout effacer.

**Obtenir des truffes pour tester** : ouvre la console, colle cette ligne, puis va sur `#/troupeau`.

```js
localStorage.setItem('grouik.v1', JSON.stringify({ v: 1, truffes: 900 })); location.reload();
```

Attention, elle remplace ta sauvegarde.

**Tester le mode hors ligne sur ton ordinateur** : ouvre http://localhost:8080/?horsligne. En local, le cache est coupé le reste du temps, pour que tu voies toujours tes modifications.

## 12. Les règles d'or

1. **Dans un jeu, jamais de `setTimeout` ni d'écouteur sur `window`.** Utilise `api.after` et `api.on`. Sinon, le jeu continue de tourner après le départ du joueur.
2. **Dans un jeu, jamais de `Math.random()`.** Utilise `api.rng`. Sinon, le défi du jour n'est plus le même pour tout le monde.
3. **Ne change jamais l'`id` d'un jeu ou d'une race.** Les joueurs perdraient leurs records.
4. **Ne mets jamais un texte tapé par le joueur dans `svg`.** C'est le seul endroit de `h()` qui accepte du HTML, donc le seul risque de piratage.
5. **Ne modifie pas `sw.js` à la main.** Il est écrasé à chaque `npm run release`.
6. **Pense au clavier et au téléphone.** `grid()` et `steer()` gèrent les deux.

**Le style du code** : noms de variables en anglais, textes et commentaires en français. Un commentaire explique surtout **pourquoi**, car le code dit déjà quoi. La mise en forme suit [Prettier](https://prettier.io), avec le fichier `.prettierrc.json` du projet.

**Proposer un changement** : crée une branche, modifie, lance `npm test` et `npm run release`, puis ouvre une pull request qui dit ce qui change et comment le vérifier.

## 13. Petit dictionnaire

| Mot | En clair |
| --- | --- |
| **Module** | Un fichier JavaScript qui partage des fonctions avec `export`, récupérées ailleurs avec `import` |
| **DOM** | La page vue par JavaScript : un arbre d'éléments que l'on peut modifier |
| **SVG** | Un dessin décrit par du texte. Il reste net à toutes les tailles |
| **`localStorage`** | Un petit carnet que le navigateur garde pour chaque site |
| **Service worker** (`sw.js`) | Un assistant du navigateur qui garde les fichiers et les sert sans réseau |
| **PWA** | Un site que l'on peut installer comme une application |
| **Hasard à graine** | Un hasard qui redonne la même suite si on part du même nombre |
| **Négamax** | La méthode de l'ordinateur dans deux des duels : imaginer les coups à venir et choisir le meilleur |
| **Popover** | Un calque que le navigateur place au-dessus de tout le reste |

## Pour aller plus loin

- La référence technique complète : [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
- Un bon exercice : ajoute un quatrième niveau à `js/games/veillee.js`. Il suffit de compléter trois listes.
- Pour réviser les bases du web : [MDN, en français](https://developer.mozilla.org/fr/docs/Learn_web_development).

## Données et licences

Le site n'envoie rien et n'utilise pas de cookies. La progression reste dans le navigateur, et la page Réglages permet de l'exporter ou de l'importer.

Polices Chango et Bricolage Grotesque, sous licence SIL OFL (voir `fonts/`).
