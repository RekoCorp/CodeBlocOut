# CodeBlocOut
CodeBloc c'est finito ! >>
**Maintenant c'est CodeBlocOut ! Vive les raloufs !**

Sorry Guigui, j'étais obligé 😂

**Grouik est un jeu et une blague** : 18 mini-jeux avec des cochons, des explosions et beaucoup trop de caca. Sur PC et téléphone, installable et jouable hors ligne. Ni pub, ni compte, ni dépendance.

![Grouik](partage.png)

**👉 Jouer : https://rekocorp.github.io/CodeBlocOut/**

À essayer : toucher la page d'accueil, tirer la chasse, taper « caca » au clavier.

En bonus, la Foire : un classement truqué, une boutique qui ne vend rien et des mentions illégales.

## Lancer

Il faut Python 3 pour le serveur local et Node.js 20 ou plus pour les tests. Il n'y a rien à installer.

```sh
npm start        # ouvre http://localhost:8080
npm test         # vérifie le cœur du site et les règles des jeux
npm run release  # prépare la mise en ligne, à faire avant chaque envoi
```

## Comprendre le code

Tout est expliqué dans [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) : par où commencer, le rôle de chaque dossier, et comment ajouter un jeu.

```
index.html      la seule page du site
js/main.js      point d'entrée
js/core         sauvegarde, hasard, récompenses, sons
js/ui           éléments, commandes, effets
js/art          dessins des cochons
js/pages        accueil, carnet, troupeau, foire, réglages, écran de jeu
js/features     intro, bêtises, installation, mises à jour
js/games        un fichier par jeu
css             quatre feuilles numérotées
tests           tests automatiques
```

## Mettre en ligne

Lance `npm run release`, puis envoie sur `main`. GitHub Pages publie en quelques minutes.

Premier réglage : Settings → Pages → Deploy from a branch → `main`, dossier `/ (root)`.

## Données

La progression reste dans le navigateur du joueur. La page Réglages permet de l'exporter et de l'importer. Le site n'envoie rien et n'utilise pas de cookies.

Polices Chango et Bricolage Grotesque, sous licence SIL OFL (voir `fonts/`).
