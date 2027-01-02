// Page « Entraînement » : un stand libre contre des IA, sans gains ni statistiques.
import { el } from './kit';
import { maps, MAP_NAMES, mapOpen } from './maps';
import { settings, commit } from './settings';
import type { Config } from './modes';

export function createTraining(page: HTMLElement, start: (cfg: Config) => void) {
  let bots = 3, safe = true;
  const select = (label: string, values: [number, string][], value: number, set: (n: number) => void) => {
    const l = el('label'), s = el('select'); for (const [n, text] of values) s.add(new Option(text, String(n), false, n === value));
    s.onchange = () => set(+s.value); l.append(el('span', '', label), s); return l;
  };
  const box = el('div', 'training'); page.append(box);
  function render() {
    const fields = el('div', 'fields'), go = el('button', 'go', 'Commencer l’entraînement'); go.type = 'button'; go.dataset.launch = 'training';
    fields.append(
      select('Map', [[-1, 'Au hasard'], ...MAP_NAMES.flatMap((n, i): [number, string][] => mapOpen(i) ? [[i, n]] : [])], mapOpen(maps.choice) ? maps.choice : -1, n => maps.choice = n),
      select('Adversaires', [1, 3, 5, 7].map(n => [n, `${n}`]), bots, n => bots = n),
      select('Difficulté', [[1, 'Facile'], [2, 'Normale'], [3, 'Difficile']], Math.round(settings.diff), n => commit('diff', n)),
      select('Dégâts reçus', [[1, 'Aucun'], [0, 'Normaux']], safe ? 1 : 0, n => safe = !!n));
    go.onclick = () => start({ mode: 'ffa', duration: 3600, target: 999, bots, difficulty: Math.round(settings.diff), training: true, safe });
    box.replaceChildren(el('div', 'pic'), el('p', 'desc', 'Essayez vos armes, la propulsion et les grenades à votre rythme. Les IA réapparaissent. Rien n’est enregistré : ni crédits, ni expérience, ni titres.'), fields, go);
  }
  page.addEventListener('open', render);
}
