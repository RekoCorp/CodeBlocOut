/** Troupeau : choisir son cochon et sa tenue. */
import { h, plural } from '../ui/dom.js';
import { pig, BREEDS, OUTFITS } from '../art/pig.js';
import { store } from '../core/store.js';
import { sfx } from '../core/sound.js';
import {
  currentBreedId,
  currentPig,
  isUnlocked,
  nextBreed,
  unlockedBreeds,
} from '../core/progress.js';

/** @param refresh redessine la page après un changement */
export function herdPage(refresh) {
  const next = nextBreed();

  function choose(change) {
    Object.assign(store.data, change);
    store.save();
    sfx.oink();
    refresh();
  }

  const outfitButton = ([id, label]) =>
    h(
      'button',
      {
        type: 'button',
        'aria-pressed': String(store.data.outfit === id),
        onclick: () => choose({ outfit: id }),
      },
      label,
    );

  const pigCard = pigBreed => {
    if (!isUnlocked(pigBreed)) {
      return h(
        'div.pigcard.locked',
        h('span.shade', { svg: pig(pigBreed) }),
        h('strong', 'Mystère'),
        h('small', `À ${pigBreed.at} truffes`),
      );
    }
    const chosen = pigBreed.id === currentBreedId();
    const drawing = chosen ? pig(currentPig(), { mood: 'joie' }) : pig(pigBreed);
    return h(
      'button.pigcard' + (chosen ? '.on' : ''),
      {
        type: 'button',
        'aria-pressed': String(chosen),
        onclick: () => choose({ pig: pigBreed.id }),
      },
      h('span', { svg: drawing }),
      h('strong', pigBreed.name),
      h('small', pigBreed.fact),
    );
  };

  return h(
    'div.wrap',
    h('h1', 'Ton troupeau'),
    h(
      'p.lead',
      next
        ? `${plural(unlockedBreeds().length, 'cochon')} sur ${BREEDS.length}. Le prochain arrive à ${next.at} truffes.`
        : 'Le troupeau est au complet. Chapeau.',
    ),
    h('p', 'Le cochon choisi t’accompagne dans les jeux.'),
    h(
      'div.levels',
      { role: 'group', 'aria-label': 'Tenue' },
      Object.entries(OUTFITS).map(outfitButton),
    ),
    h('div.herd', BREEDS.map(pigCard)),
  );
}
