# CodeBlocOut
** CodeBloc c'est finito ! **
**Maintenant c'est CodeBlocOut ! Vive les raloufs !**

Sorry Guigui, j'étais obligé 😂

**Grouik est un jeu et une blague** : 18 mini-jeux avec des cochons, des explosions et beaucoup trop de caca. Sur PC et téléphone, installable et jouable hors ligne. Ni pub, ni compte, ni dépendance.

![Grouik](partage.png)

**👉 Jouer : https://rekocorp.github.io/CodeBlocOut/**

À essayer : toucher la page d'accueil, tirer la chasse, taper « caca » au clavier.

En bonus, la Foire : un classement truqué, une boutique qui ne vend rien et des mentions illégales.

## Lancer

```sh
npm start        # http://localhost:8080
npm test         # logique des jeux
npm run release  # régénère sw.js, à faire avant chaque mise en ligne
```

## Mettre en ligne

Sur GitHub : Settings → Pages → Deploy from a branch → `main`, dossier `/ (root)`.

## Ajouter un jeu

1. Crée `js/games/mon-jeu.js` avec `id`, `name`, `group`, `tag`, `levels`, `rules`, `goals` (3 missions) et `mount(root, api)`.
2. Déclare-le dans `js/games/index.js` et dessine sa vignette dans `js/icons.js`.
3. Teste sa logique dans `tests/`, puis lance `npm run release`.

`api` fournit le hasard à graine, le chrono, les sons et `finish()`. Passe par `api.on`, `api.after` et `api.frame` : tout est nettoyé quand on quitte le jeu.

Pour les explosions : `boom()` et `shake()` dans `js/fx.js`. Les animations se coupent si l'appareil demande moins de mouvement.

## Données

La progression reste dans le navigateur (`localStorage`). Réglages permet de l'exporter et de l'importer.

Polices Chango et Bricolage Grotesque, licence SIL OFL (voir `fonts/`).
