/** Réglages : son, vibrations, apparence, sauvegarde et installation. */
import { h, modal, toast } from '../ui/dom.js';
import { applyTheme } from '../ui/theme.js';
import { store, day } from '../core/store.js';
import { sfx, buzz } from '../core/sound.js';
import { install, isStandalone } from '../features/installer.js';

const MAX_IMPORT_BYTES = 200_000;

/** @param refresh redessine la page après un import ou une remise à zéro */
export function settingsPage(refresh) {
  const { settings } = store.data;

  const toggle = (key, label, demo) =>
    h(
      'label.row',
      h('span', label),
      h('input', {
        type: 'checkbox',
        role: 'switch',
        checked: settings[key],
        onchange: event => {
          settings[key] = event.target.checked;
          store.save();
          if (settings[key]) demo(); // on fait entendre ou sentir ce qui vient d'être activé
        },
      }),
    );

  const themes = { auto: 'Comme l’appareil', jour: 'Jour', nuit: 'Nuit' };

  return h(
    'div.wrap.narrow',
    h('h1', 'Réglages'),
    h(
      'label.row',
      h('span', 'Ton nom au classement'),
      h('input.name', {
        maxlength: 20,
        value: store.data.name,
        placeholder: 'Toi',
        autocomplete: 'off',
        onchange: event => {
          store.data.name = event.target.value.trim();
          store.save();
        },
      }),
    ),
    toggle('sound', 'Sons', () => sfx.oink()),
    toggle('vibrate', 'Vibrations', () => buzz(40)),
    h(
      'label.row',
      h('span', 'Apparence'),
      h(
        'select',
        {
          onchange: event => {
            settings.theme = event.target.value;
            store.save();
            applyTheme();
          },
        },
        Object.entries(themes).map(([value, label]) =>
          h('option', { value, selected: settings.theme === value }, label),
        ),
      ),
    ),
    backupSection(refresh),
    !isStandalone() && [
      h('h2', 'Application'),
      h('button.btn', { type: 'button', onclick: () => install() }, 'Installer l’app'),
    ],
  );
}

function backupSection(refresh) {
  const filePicker = h('input', {
    type: 'file',
    accept: 'application/json,.json',
    hidden: true,
    onchange: event => importSave(event.target.files[0], refresh),
  });
  return [
    h('h2', 'Sauvegarde'),
    h('p', 'Ta progression reste sur cet appareil. Exporte-la pour la passer du téléphone au PC.'),
    h(
      'div.tools',
      h('button.btn', { type: 'button', onclick: exportSave }, 'Exporter'),
      h('button.btn.soft', { type: 'button', onclick: () => filePicker.click() }, 'Importer'),
      filePicker,
      h(
        'button.btn.soft',
        { type: 'button', onclick: () => confirmReset(refresh) },
        'Tout effacer',
      ),
    ),
  ];
}

function exportSave() {
  const file = new Blob([JSON.stringify(store.data)], { type: 'application/json' });
  const link = h('a', { href: URL.createObjectURL(file), download: `grouik-${day()}.json` });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 2000);
}

async function importSave(file, refresh) {
  if (!file) return;
  try {
    if (file.size > MAX_IMPORT_BYTES) throw new Error('fichier trop gros');
    const data = JSON.parse(await file.text());
    if (data?.v !== 1) throw new Error('version inconnue');
    store.replace(data); // le contenu y est contrôlé champ par champ
    applyTheme();
    refresh();
    toast('Sauvegarde restaurée.');
  } catch {
    toast('Ce fichier n’est pas une sauvegarde Grouik.');
  }
}

function confirmReset(refresh) {
  const dialog = modal(
    'sheet',
    h('h2', 'Tout effacer ?'),
    h(
      'p',
      'Truffes, records, missions et cochons seront perdus. Exporte une sauvegarde avant, au cas où.',
    ),
    h(
      'div.tools',
      h('button.btn.soft', { type: 'button', onclick: () => dialog.close() }, 'Garder'),
      h(
        'button.btn.danger',
        {
          type: 'button',
          onclick: () => {
            dialog.close();
            store.reset();
            applyTheme();
            refresh();
            toast('Tout est effacé.');
          },
        },
        'Tout effacer',
      ),
    ),
  );
}
